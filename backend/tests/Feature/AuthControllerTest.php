<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AuthControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\RolesAndPermissionsSeeder::class);
    }

    #[Test]
    public function it_closes_public_registration_endpoint()
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'John Doe',
            'email' => 'john@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $this->assertContains($response->status(), [404, 405]);
        $this->assertDatabaseMissing('users', ['email' => 'john@example.com']);
    }

    #[Test]
    public function it_rate_limits_login_requests()
    {
        for ($i = 0; $i < 10; $i++) {
            $response = $this->postJson('/api/auth/login', [
                'email' => 'nobody@example.com',
                'password' => 'wrongpassword',
            ]);
            $response->assertStatus(401);
        }

        $throttled = $this->postJson('/api/auth/login', [
            'email' => 'nobody@example.com',
            'password' => 'wrongpassword',
        ]);
        $throttled->assertStatus(429);
    }

    #[Test]
    public function it_rate_limits_public_demo_requests()
    {
        $payload = [
            'name' => 'Dr. Siti Rahma',
            'institution' => 'Universitas Contoh',
            'role' => 'Editor in Chief',
            'email' => 'siti@contoh.ac.id',
            'notes' => 'Permintaan demo IamJOS',
        ];

        for ($i = 0; $i < 5; $i++) {
            $response = $this->postJson('/api/public/demo-requests', $payload);
            $response->assertStatus(201);
        }

        $throttled = $this->postJson('/api/public/demo-requests', $payload);
        $throttled->assertStatus(429);
    }

    #[Test]
    public function it_can_login_with_valid_credentials()
    {
        $user = User::factory()->create([
            'email' => 'john@example.com',
            'password' => Hash::make('password123'),
        ]);
        $user->assignRole('viewer');

        $response = $this->postJson('/api/auth/login', [
            'email' => 'john@example.com',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'user' => [
                        'id',
                        'name',
                        'email',
                        'is_active',
                        'roles',
                        'created_at',
                    ],
                    'token',
                    'expires_in',
                ],
            ]);

        $this->assertEquals($user->id, $response->json('data.user.id'));
        $this->assertTrue($response->json('success'));
    }

    #[Test]
    public function it_rejects_invalid_credentials()
    {
        $user = User::factory()->create([
            'email' => 'john@example.com',
            'password' => Hash::make('password123'),
        ]);

        // Wrong password
        $response = $this->postJson('/api/auth/login', [
            'email' => 'john@example.com',
            'password' => 'wrongpassword',
        ]);
        $response->assertStatus(401);

        // Wrong email
        $response = $this->postJson('/api/auth/login', [
            'email' => 'wrong@example.com',
            'password' => 'password123',
        ]);
        $response->assertStatus(401);

        // Both wrong
        $response = $this->postJson('/api/auth/login', [
            'email' => 'wrong@example.com',
            'password' => 'wrongpassword',
        ]);
        $response->assertStatus(401);
    }

    #[Test]
    public function it_can_logout_authenticated_user()
    {
        $user = User::factory()->create();
        $token = auth('api')->login($user);

        $response = $this->postJson('/api/auth/logout', [], [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Logged out successfully.',
                'data' => null,
            ]);
    }

    #[Test]
    public function it_requires_authentication_for_logout()
    {
        $response = $this->postJson('/api/auth/logout');
        $response->assertStatus(401);
    }

    #[Test]
    public function it_can_get_authenticated_user_profile()
    {
        $user = User::factory()->create([
            'name' => 'John Doe',
            'email' => 'john@example.com',
        ]);
        $user->assignRole('editor');
        
        $token = auth('api')->login($user);

        $response = $this->getJson('/api/auth/me', [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'user' => [
                        'id',
                        'name',
                        'email',
                        'is_active',
                        'roles',
                        'created_at',
                    ],
                ],
            ])
            ->assertJson([
                'success' => true,
                'data' => [
                    'user' => [
                        'id' => $user->id,
                        'name' => 'John Doe',
                        'email' => 'john@example.com',
                        'roles' => ['editor'],
                    ],
                ],
            ]);
    }

    #[Test]
    public function it_requires_authentication_for_user_profile()
    {
        $response = $this->getJson('/api/auth/me');
        $response->assertStatus(401);
    }

    #[Test]
    public function it_can_refresh_jwt_token()
    {
        $user = User::factory()->create();
        $token = auth('api')->login($user);

        $response = $this->postJson('/api/auth/refresh', [], [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'token',
                ],
            ]);

        // New token should be different from the original
        $newToken = $response->json('data.token');
        $this->assertNotEquals($token, $newToken);
    }

    #[Test]
    public function unauthenticated_requests_to_protected_endpoints_return_401()
    {
        // Test endpoints that require authentication
        $protectedEndpoints = [
            ['method' => 'POST', 'url' => '/api/auth/logout'],
            ['method' => 'GET', 'url' => '/api/auth/me'],
            ['method' => 'POST', 'url' => '/api/auth/refresh'],
            ['method' => 'GET', 'url' => '/api/users'],
            ['method' => 'GET', 'url' => '/api/pages'],
            ['method' => 'GET', 'url' => '/api/posts'],
        ];

        foreach ($protectedEndpoints as $endpoint) {
            $response = $this->json($endpoint['method'], $endpoint['url']);
            $response->assertStatus(401);
        }
    }
}