import axios from 'axios'

export const CONTROL_PLANE_PUBLIC_API_URL = (
  import.meta.env.VITE_CONTROL_PLANE_PUBLIC_API_URL || 'https://api.iamjos.id/v1/public'
).replace(/\/+$/, '')

export const CUSTOMER_PORTAL_URL = (
  import.meta.env.VITE_CUSTOMER_PORTAL_URL || 'https://pelanggan.iamjos.id'
).replace(/\/+$/, '')

export interface ServicePlanSpecs {
  tagline?: string
  delivery_mode?: 'managed_vps' | 'self_hosted' | string
  highlight?: boolean
  featured?: boolean
  is_featured?: boolean
  recommended?: boolean
  is_recommended?: boolean
  featured_label?: string
  badge?: string
  features?: string[]
  max_journals?: string | number
  support_sla?: string
  vcpu?: number
  ram_gb?: number
  nvme_gb?: number
  storage_gb?: number
  region?: string
  bandwidth?: string
  ssl?: string
  migration_included?: boolean
  training_sessions?: number
  responsive?: boolean
  google_scholar_meta?: boolean
  providers?: string[]
  [key: string]: unknown
}

export interface ServicePlan {
  id?: string | number
  slug: string
  category:
    | 'iamjos_license'
    | 'managed_vps'
    | 'hosting'
    | 'onboarding_support'
    | 'addon_theme'
    | 'addon_plugin'
    | string
  name: string
  billing_cycle: 'monthly' | 'yearly' | 'one_time' | string
  price_idr: number
  description?: string
  specs_json?: ServicePlanSpecs
  is_active?: boolean
  is_featured?: boolean
  is_recommended?: boolean
  featured?: boolean
  sort_order?: number
}

export function isPlanFeatured(plan: ServicePlan): boolean {
  return Boolean(
    plan.is_featured ||
      plan.is_recommended ||
      plan.featured ||
      plan.specs_json?.highlight ||
      plan.specs_json?.featured ||
      plan.specs_json?.is_featured ||
      plan.specs_json?.recommended ||
      plan.specs_json?.is_recommended,
  )
}

export interface PublicCatalogResult {
  plans: ServicePlan[]
  isFallback: boolean
}

export const FALLBACK_CATALOG_PLANS: ServicePlan[] = [
  {
    slug: 'iamjos-self-hosted',
    category: 'iamjos_license',
    name: 'Lisensi Self-Hosted',
    billing_cycle: 'yearly',
    price_idr: 3500000,
    description:
      'Lisensi resmi IamJOS v1.1 LTS untuk instalasi mandiri di server kampus dengan verifikasi Ed25519 dan pembaruan keamanan berkala.',
    specs_json: {
      delivery_mode: 'self_hosted',
      badge: 'Self-Hosted',
      features: [
        'Lisensi resmi Ed25519 untuk 1 domain institusi',
        'Dukungan multi-jurnal hingga 5 jurnal aktif',
        'Akses paket rilis & patch keamanan LTS 12 bulan',
        'Panduan instalasi & aktivasi via Install Token',
      ],
    },
    is_active: true,
  },
  {
    slug: 'iamjos-managed-vps',
    category: 'managed_vps',
    name: 'Managed VPS Institusional',
    billing_cycle: 'yearly',
    price_idr: 7500000,
    description:
      'Solusi terima beres di VPS terkelola dengan monitoring 24/7, backup otomatis harian, dan pembaruan versi tanpa downtime.',
    specs_json: {
      delivery_mode: 'managed_vps',
      highlight: true,
      badge: 'Paling Populer',
      features: [
        'Private Docker Managed VPS + SSL & backup harian',
        'Dukungan multi-jurnal hingga 25 jurnal aktif',
        'Monitoring kesehatan & telemetri real-time 24/7',
        'Pendampingan migrasi OJS SQL & onboarding tim editorial',
      ],
    },
    is_active: true,
  },
  {
    slug: 'iamjos-enterprise-campus',
    category: 'managed_vps',
    name: 'Enterprise Multi-Jurnal',
    billing_cycle: 'yearly',
    price_idr: 15000000,
    description:
      'Infrastruktur khusus skala universitas dan penerbit riset dengan kapasitas jurnal tak terbatas serta SLA pendampingan prioritas.',
    specs_json: {
      delivery_mode: 'managed_vps',
      badge: 'Enterprise',
      features: [
        'Dedicated Managed VPS cluster & custom domain penuh',
        'Kapasitas jurnal tidak terbatas (unlimited journals)',
        'Integrasi Crossref DOI, ORCID, OAI-PMH & SINTA ready',
        'Prioritas tiket teknis & dukungan SLA institusional',
      ],
    },
    is_active: true,
  },
]

export function getCheckoutUrl(planSlug: string): string {
  return `${CUSTOMER_PORTAL_URL}/checkout?plan=${encodeURIComponent(planSlug)}`
}

export function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount || 0))}`
}

function normalizePlansPayload(payload: unknown): ServicePlan[] {
  if (Array.isArray(payload)) {
    return payload as ServicePlan[]
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>
    if (Array.isArray(obj.data)) {
      return obj.data as ServicePlan[]
    }
    if (obj.data && typeof obj.data === 'object') {
      const nested = obj.data as Record<string, unknown>
      if (Array.isArray(nested.plans)) {
        return nested.plans as ServicePlan[]
      }
      if (Array.isArray(nested.data)) {
        return nested.data as ServicePlan[]
      }
    }
    if (Array.isArray(obj.plans)) {
      return obj.plans as ServicePlan[]
    }
  }
  return []
}

export const catalogService = {
  async getPublicCatalog(): Promise<PublicCatalogResult> {
    try {
      const response = await axios.get(`${CONTROL_PLANE_PUBLIC_API_URL}/catalog`, {
        headers: { Accept: 'application/json' },
        timeout: 5000,
      })

      const plans = normalizePlansPayload(response.data).filter(
        (plan) => plan && typeof plan.slug === 'string' && plan.is_active !== false,
      )

      if (plans.length > 0) {
        return { plans, isFallback: false }
      }
    } catch {
      // Graceful fallback to static catalog when control plane API is unreachable
    }

    return { plans: FALLBACK_CATALOG_PLANS, isFallback: true }
  },
}
