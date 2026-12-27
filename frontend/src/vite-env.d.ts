/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_PUBLIC_API_URL?: string
  readonly VITE_CONTROL_PLANE_PUBLIC_API_URL?: string
  readonly VITE_CUSTOMER_PORTAL_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
