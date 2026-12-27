import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CheckCircle2, Server, ShieldCheck } from 'lucide-react'
import type { AppLang } from '@/i18n'
import {
  catalogService,
  formatRupiah,
  getCheckoutUrl,
  type ServicePlan,
} from '@/features/catalog/services/catalogService'

function formatBillingCycle(cycle: string, lang: AppLang): string {
  switch (cycle) {
    case 'monthly':
      return lang === 'en' ? '/ month' : '/ bulan'
    case 'yearly':
      return lang === 'en' ? '/ year' : '/ tahun'
    case 'one_time':
      return lang === 'en' ? 'one-time' : 'sekali bayar'
    default:
      return cycle ? `/ ${cycle}` : ''
  }
}

function getCategoryLabel(category: string, lang: AppLang): string {
  const labels: Record<string, { id: string; en: string }> = {
    iamjos_license: { id: 'Lisensi IamJOS', en: 'IamJOS License' },
    managed_vps: { id: 'Managed VPS', en: 'Managed VPS' },
    hosting: { id: 'Hosting Jurnal', en: 'Journal Hosting' },
    onboarding_support: { id: 'Pendampingan', en: 'Onboarding Support' },
    addon_theme: { id: 'Tema Add-on', en: 'Theme Add-on' },
    addon_plugin: { id: 'Plugin Add-on', en: 'Plugin Add-on' },
  }
  const match = labels[category]
  if (match) return lang === 'en' ? match.en : match.id
  return category.replace(/_/g, ' ')
}

function PlanCard({ plan, lang }: { plan: ServicePlan; lang: AppLang }) {
  const isHighlighted = Boolean(plan.specs_json?.highlight)
  const features = Array.isArray(plan.specs_json?.features) ? plan.specs_json.features : []
  const badge = plan.specs_json?.badge || getCategoryLabel(plan.category, lang)
  const checkoutHref = getCheckoutUrl(plan.slug)

  return (
    <div
      className={`flex flex-col justify-between rounded-[24px] p-6 transition-all duration-200 ${
        isHighlighted
          ? 'bg-[#101D35] text-[#F6F7F5] shadow-[0_14px_34px_-12px_rgba(16,29,53,0.35)] ring-1 ring-[#B49A68]/60'
          : 'bg-white text-[#101D35] shadow-[0_8px_30px_rgb(0,0,0,0.04)]'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 min-w-0 mb-3">
          <h3
            className={`text-[16px] font-semibold tracking-[-0.025em] whitespace-nowrap truncate min-w-0 flex-1 ${
              isHighlighted ? 'text-[#F6F7F5]' : 'text-slate-800'
            }`}
            title={plan.name}
          >
            {plan.name}
          </h3>
          <span
            className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[-0.015em] ${
              isHighlighted
                ? 'bg-[#B49A68] text-[#101D35]'
                : 'bg-emerald-600/10 text-emerald-700'
            }`}
          >
            {badge}
          </span>
        </div>

        {plan.description && (
          <p
            className={`text-[14px] font-medium leading-relaxed tracking-[-0.015em] mb-5 ${
              isHighlighted ? 'text-slate-200' : 'text-slate-700'
            }`}
          >
            {plan.description}
          </p>
        )}

        <div className="mb-5 flex items-baseline gap-1.5">
          <span
            className={`text-[22px] font-bold tracking-[-0.03em] tabular-nums whitespace-nowrap ${
              isHighlighted ? 'text-emerald-400' : 'text-emerald-600'
            }`}
          >
            {formatRupiah(plan.price_idr)}
          </span>
          <span
            className={`text-[12px] font-medium not-italic tracking-[-0.015em] ${
              isHighlighted ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {formatBillingCycle(plan.billing_cycle, lang)}
          </span>
        </div>

        {features.length > 0 && (
          <ul className="space-y-2.5 mb-6">
            {features.map((feat, idx) => (
              <li
                key={idx}
                className={`flex items-start gap-2.5 text-[13px] font-medium leading-snug tracking-[-0.015em] ${
                  isHighlighted ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                <CheckCircle2
                  size={16}
                  className={`shrink-0 mt-0.5 ${
                    isHighlighted ? 'text-emerald-400' : 'text-emerald-600'
                  }`}
                />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="pt-2">
        <a
          href={checkoutHref}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold uppercase tracking-[-0.015em] transition-colors whitespace-nowrap ${
            isHighlighted
              ? 'bg-[#B49A68] text-[#101D35] hover:bg-[#F6F7F5]'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          <span>{lang === 'en' ? 'Order / Checkout' : 'Pesan / Checkout'}</span>
          <ArrowRight size={15} />
        </a>
      </div>
    </div>
  )
}

export function CatalogPricingSection({ lang }: { lang: AppLang }) {
  const { data, isLoading } = useQuery({
    queryKey: ['public-catalog'],
    queryFn: catalogService.getPublicCatalog,
    staleTime: 1000 * 60 * 5,
    retry: false,
  })

  const plans = data?.plans ?? []

  return (
    <section id="pricing" className="border-b border-[#A7B5C4]/40 bg-[#F6F7F5] py-20">
      <div className="mx-auto max-w-7xl px-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[-0.015em] text-[#3C7892] mb-2">
              {lang === 'en' ? 'LICENSING & MANAGED PLANS' : 'KATALOG PAKET & LISENSI'}
            </p>
            <h2 className="font-serif text-3xl font-medium leading-tight tracking-[-0.02em] text-[#101D35]">
              {lang === 'en'
                ? 'Choose the Right Deployment for Your Institution'
                : 'Pilih Paket Implementasi untuk Institusi Anda'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed tracking-[-0.015em] text-slate-700">
              {lang === 'en'
                ? 'Available as Managed VPS or Self-Hosted Ed25519 license. Checkout and billing are securely handled via the IAMJOS Customer Portal.'
                : 'Tersedia dalam mode Managed VPS maupun lisensi Self-Hosted Ed25519. Proses pemesanan, faktur, dan lisensi dikelola aman melalui Portal Pelanggan IAMJOS.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <ShieldCheck size={15} className="text-emerald-600" />
              <span>Ed25519 Signed License</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <Server size={15} className="text-blue-600" />
              <span>Managed VPS / Self-Hosted</span>
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-96 animate-pulse rounded-[24px] bg-white/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {plans.map((plan) => (
              <PlanCard key={plan.slug} plan={plan} lang={lang} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
