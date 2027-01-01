import axios from 'axios'
import { apiClient, publicApiClient } from '@/api/client'
import { ENDPOINTS } from '@/api/endpoints'
import type { DemoRequestItem, DemoRequestStatus, PaginatedMeta } from '@/shared/types'

const DEFAULT_CONTROL_PLANE_PUBLIC_API_URL = 'https://api.iamjos.id/v1/public'

export interface PublicDemoRequestPayload {
  name: string
  institution: string
  role?: string
  email: string
  phone?: string
  notes?: string
}

export function resolveControlPlanePublicApiUrl(): string | null {
  const raw = import.meta.env.VITE_CONTROL_PLANE_PUBLIC_API_URL
  if (raw === undefined) {
    return DEFAULT_CONTROL_PLANE_PUBLIC_API_URL
  }
  const trimmed = String(raw).trim()
  if (!trimmed || trimmed.toLowerCase() === 'false' || trimmed.toLowerCase() === 'disabled') {
    return null
  }
  return trimmed.replace(/\/+$/, '')
}

export interface DemoRequestListData {
  data: DemoRequestItem[]
  counts: {
    all: number
    new: number
    contacted: number
    scheduled: number
    archived: number
  }
  meta: PaginatedMeta
}

export const demoRequestService = {
  submitPublic: async (payload: PublicDemoRequestPayload) => {
    const body = {
      name: payload.name.trim(),
      institution: payload.institution.trim(),
      role: payload.role?.trim() || undefined,
      email: payload.email.trim(),
      phone: payload.phone?.trim() || undefined,
      notes: payload.notes?.trim() || undefined,
    }

    const controlPlaneUrl = resolveControlPlanePublicApiUrl()
    if (controlPlaneUrl) {
      const response = await axios.post(`${controlPlaneUrl}/demo-requests`, body, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        timeout: 10000,
      })
      return response.data
    }

    const response = await publicApiClient.post(ENDPOINTS.PUBLIC.DEMO_REQUESTS, body)
    return response.data
  },

  list: (params: { page?: number; status?: string; search?: string }) =>
    apiClient
      .get<{ success: boolean; data: DemoRequestListData }>(ENDPOINTS.DEMO_REQUESTS, { params })
      .then((r) => r.data.data),

  update: (id: number, payload: { status?: DemoRequestStatus; admin_notes?: string | null }) =>
    apiClient
      .patch<{ success: boolean; data: DemoRequestItem }>(ENDPOINTS.DEMO_REQUEST(id), payload)
      .then((r) => r.data.data),

  delete: (id: number) =>
    apiClient
      .delete<{ success: boolean; message: string }>(ENDPOINTS.DEMO_REQUEST(id))
      .then((r) => r.data),
}
