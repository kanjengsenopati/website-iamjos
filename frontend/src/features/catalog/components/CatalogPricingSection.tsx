import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  HardDrive,
  Palette,
  Plug,
  Server,
  ShieldCheck,
  Star,
} from 'lucide-react'
import type { AppLang } from '@/i18n'
import {
  catalogService,
  formatRupiah,
  getCheckoutUrl,
  isPlanFeatured,
  type ServicePlan,
} from '@/features/catalog/services/catalogService'

const FEATURE_LABELS: Record<string, { id: string; en: string }> = {
  core: {
    id: 'Inti Platform Jurnal IAMJOS LTS',
    en: 'IAMJOS LTS Core Journal Platform',
  },
  oai_pmh: {
    id: 'Integrasi OAI-PMH 2.0 (Harvesting)',
    en: 'OAI-PMH 2.0 Metadata Harvesting',
  },
  crossref_doi: {
    id: 'Registrasi Crossref DOI Otomatis',
    en: 'Automated Crossref DOI Registration',
  },
  garuda_sync: {
    id: 'Sinkronisasi Indeksasi Garuda',
    en: 'Garuda Indexing Synchronization',
  },
  jats_xml: {
    id: 'Ekspor Naskah JATS XML & Scopus',
    en: 'JATS XML & Scopus Export Pipeline',
  },
  plagiarism_hook: {
    id: 'Integrasi Cek Plagiarisme Otomatis',
    en: 'Automated Plagiarism Check Hook',
  },
}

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

function getCategoryStyle(category: string): {
  iconBg: string
  iconText: string
  badgeBg: string
  badgeText: string
  topBarColor: string
} {
  switch (category) {
    case 'managed_vps':
    case 'hosting':
      return {
        iconBg: 'bg-blue-600/10',
        iconText: 'text-blue-600',
        badgeBg: 'bg-blue-600/10',
        badgeText: 'text-blue-700',
        topBarColor: '#3C7892',
      }
    case 'onboarding_support':
      return {
        iconBg: 'bg-[#3C7892]/15',
        iconText: 'text-[#3C7892]',
        badgeBg: 'bg-[#3C7892]/15',
        badgeText: 'text-[#28566A]',
        topBarColor: '#3C7892',
      }
    case 'addon_theme':
    case 'addon_plugin':
      return {
        iconBg: 'bg-[#B49A68]/15',
        iconText: 'text-[#8B713F]',
        badgeBg: 'bg-[#B49A68]/15',
        badgeText: 'text-[#7A6132]',
        topBarColor: '#B49A68',
      }
    case 'iamjos_license':
    default:
      return {
        iconBg: 'bg-emerald-600/10',
        iconText: 'text-emerald-600',
        badgeBg: 'bg-emerald-600/10',
        badgeText: 'text-emerald-700',
        topBarColor: '#10B981',
      }
  }
}

function CategoryIcon({ category, className }: { category: string; className: string }) {
  switch (category) {
    case 'managed_vps':
      return <Server size={18} strokeWidth={2} className={className} />
    case 'hosting':
      return <HardDrive size={18} strokeWidth={2} className={className} />
    case 'onboarding_support':
      return <GraduationCap size={18} strokeWidth={2} className={className} />
    case 'addon_theme':
      return <Palette size={18} strokeWidth={2} className={className} />
    case 'addon_plugin':
      return <Plug size={18} strokeWidth={2} className={className} />
    case 'iamjos_license':
    default:
      return <ShieldCheck size={18} strokeWidth={2} className={className} />
  }
}

function formatFeatureLabel(raw: string, lang: AppLang): string {
  const key = raw.trim().toLowerCase()
  const mapped = FEATURE_LABELS[key]
  if (mapped) return lang === 'en' ? mapped.en : mapped.id
  // Keep full sentences as-is; prettify raw snake_case tokens
  if (!raw.includes(' ') && raw.includes('_')) {
    return raw
      .split('_')
      .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
      .join(' ')
  }
  return raw
}

function resolvePlanFeatures(plan: ServicePlan, lang: AppLang): string[] {
  const specs = plan.specs_json
  if (Array.isArray(specs?.features) && specs.features.length > 0) {
    return specs.features
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => formatFeatureLabel(item, lang))
  }

  // Dynamically derive human-readable feature items from structured specs_json fields
  const derived: string[] = []
  if (specs) {
    if (typeof specs.vcpu === 'number' && typeof specs.ram_gb === 'number') {
      derived.push(
        lang === 'en'
          ? `${specs.vcpu} Dedicated vCPU & ${specs.ram_gb} GB RAM`
          : `${specs.vcpu} vCPU Dedicated & ${specs.ram_gb} GB RAM`,
      )
    } else {
      if (typeof specs.vcpu === 'number') {
        derived.push(`${specs.vcpu} vCPU Dedicated`)
      }
      if (typeof specs.ram_gb === 'number') {
        derived.push(`${specs.ram_gb} GB RAM`)
      }
    }

    if (typeof specs.nvme_gb === 'number') {
      derived.push(
        lang === 'en' ? `${specs.nvme_gb} GB NVMe SSD Storage` : `Penyimpanan ${specs.nvme_gb} GB NVMe SSD`,
      )
    }
    if (typeof specs.storage_gb === 'number') {
      derived.push(
        lang === 'en' ? `${specs.storage_gb} GB Optimized Storage` : `Penyimpanan ${specs.storage_gb} GB Teroptimasi`,
      )
    }
    if (typeof specs.bandwidth === 'string' && specs.bandwidth.trim()) {
      derived.push(`Bandwidth ${specs.bandwidth}`)
    }
    if (typeof specs.ssl === 'string' && specs.ssl.trim()) {
      derived.push(`SSL ${specs.ssl}`)
    }
    if (typeof specs.region === 'string' && specs.region.trim()) {
      derived.push(lang === 'en' ? `Server Region: ${specs.region}` : `Region Server: ${specs.region}`)
    }
    if (specs.migration_included === true) {
      derived.push(
        lang === 'en'
          ? 'Full database, PDF archive & DOI migration'
          : 'Migrasi penuh database, arsip PDF & DOI',
      )
    }
    if (typeof specs.training_sessions === 'number' && specs.training_sessions > 0) {
      derived.push(
        lang === 'en'
          ? `${specs.training_sessions} editorial team training sessions`
          : `${specs.training_sessions} sesi pelatihan tim editorial`,
      )
    }
    if (specs.responsive === true) {
      derived.push(
        lang === 'en'
          ? 'Responsive layout across desktop & mobile'
          : 'Antarmuka responsif desktop & mobile',
      )
    }
    if (specs.google_scholar_meta === true) {
      derived.push(
        lang === 'en'
          ? 'Google Scholar SEO & citation metadata ready'
          : 'Optimasi SEO & metadata Google Scholar',
      )
    }
    if (Array.isArray(specs.providers) && specs.providers.length > 0) {
      derived.push(
        lang === 'en'
          ? `Supported providers: ${specs.providers.join(', ')}`
          : `Dukungan penyedia: ${specs.providers.join(', ')}`,
      )
    }
  }

  // Category-level fallback if API returned managed_vps without features or specs
  if (derived.length === 0 && plan.category === 'managed_vps') {
    return lang === 'en'
      ? [
          'Isolated & secure Private Docker Image',
          'Auto-SSL & institutional domain setup',
          'Automated daily database & manuscript backup',
          '24/7 uptime monitoring & telemetry',
        ]
      : [
          'Private Docker Image terisolasi & aman',
          'Auto-SSL & konfigurasi domain institusi',
          'Backup database & naskah otomatis harian',
          'Monitoring performa & telemetri 24/7',
        ]
  }

  return derived
}

function resolveSecondaryBadge(plan: ServicePlan, lang: AppLang): string | null {
  const specs = plan.specs_json
  if (typeof specs?.badge === 'string' && specs.badge.trim()) {
    return specs.badge.trim()
  }
  if (specs?.max_journals !== undefined && specs.max_journals !== null && String(specs.max_journals).trim()) {
    const val = String(specs.max_journals).trim()
    return lang === 'en' ? `Up to ${val} Journals` : `Hingga ${val} Jurnal`
  }
  if (specs?.delivery_mode === 'self_hosted') {
    return 'Self-Hosted'
  }
  if (specs?.delivery_mode === 'managed_vps') {
    return lang === 'en' ? 'Managed 24/7' : 'Terkelola 24/7'
  }
  if (typeof specs?.region === 'string' && specs.region.trim()) {
    return specs.region.trim()
  }
  if (plan.billing_cycle === 'one_time') {
    return lang === 'en' ? 'One-Time' : 'Sekali Bayar'
  }
  return null
}

function resolvePriceMicroNote(plan: ServicePlan, lang: AppLang): string {
  const specs = plan.specs_json
  if (typeof specs?.tagline === 'string' && specs.tagline.trim()) {
    return specs.tagline.trim()
  }
  if (typeof specs?.support_sla === 'string' && specs.support_sla.trim()) {
    return lang === 'en' ? `Support: ${specs.support_sla}` : `Dukungan: ${specs.support_sla}`
  }
  if (plan.category === 'managed_vps') {
    return lang === 'en'
      ? 'Turnkey hosting • Private Docker & daily backup'
      : 'Terima beres • Private Docker & backup harian'
  }
  if (plan.category === 'iamjos_license') {
    return lang === 'en'
      ? 'Instant Ed25519 signed license activation'
      : 'Aktivasi lisensi Ed25519 instan'
  }
  return lang === 'en'
    ? 'Managed securely via IAMJOS Customer Portal'
    : 'Dikelola aman melalui Portal Pelanggan IAMJOS'
}

function PlanCard({ plan, lang }: { plan: ServicePlan; lang: AppLang }) {
  const isFeatured = isPlanFeatured(plan)
  const features = resolvePlanFeatures(plan, lang)
  const categoryLabel = getCategoryLabel(plan.category, lang)
  const secondaryBadge = resolveSecondaryBadge(plan, lang)
  const microNote = resolvePriceMicroNote(plan, lang)
  const catStyle = getCategoryStyle(plan.category)
  const checkoutHref = getCheckoutUrl(plan.slug)
  const featuredTooltip =
    (typeof plan.specs_json?.featured_label === 'string' && plan.specs_json.featured_label.trim()) ||
    (lang === 'en' ? 'Recommended Plan' : 'Paket Rekomendasi Institusi')

  return (
    <div
      className={`relative overflow-hidden flex flex-col justify-between rounded-[24px] transition-all duration-300 ${
        isFeatured
          ? 'md:-translate-y-2.5'
          : 'bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_18px_42px_rgba(16,29,53,0.08)] hover:-translate-y-1'
      }`}
      style={
        isFeatured
          ? {
              background:
                'radial-gradient(circle at 85% 10%, rgba(60,120,146,0.34) 0%, rgba(180,154,104,0.16) 42%, transparent 70%), linear-gradient(165deg, #0D2230 0%, #101D35 62%, #0B1628 100%)',
              boxShadow:
                '0 28px 60px -15px rgba(13, 34, 48, 0.48), 0 0 0 1px rgba(197, 170, 118, 0.4)',
            }
          : undefined
      }
    >
      {/* Top Accent Bar */}
      {isFeatured ? (
        <>
          <div
            className="h-1.5 w-full"
            style={{
              background: 'linear-gradient(90deg, #3C7892 0%, #C5AA76 55%, #F5D08A 100%)',
            }}
          />
          {/* Corner Bookmark Ribbon (Dynamic via API Featured/Recommended flag) */}
          <div
            className="group/ribbon absolute top-0 right-5 z-10 flex flex-col items-center"
            title={featuredTooltip}
            aria-label={featuredTooltip}
          >
            <div
              className="flex h-11 w-9 items-start justify-center pt-2.5 transition-transform duration-200 group-hover/ribbon:scale-105"
              style={{
                background: 'linear-gradient(180deg, #E8C986 0%, #B49A68 100%)',
                clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)',
                boxShadow: '0 10px 22px -4px rgba(180, 154, 104, 0.5)',
              }}
            >
              <Star size={15} className="text-[#0D2230]" fill="currentColor" strokeWidth={1.8} />
            </div>
          </div>
        </>
      ) : (
        <div
          className="h-1 w-full opacity-85"
          style={{ backgroundColor: catStyle.topBarColor }}
        />
      )}

      <div className="flex flex-1 flex-col justify-between p-6 pt-7">
        <div>
          {/* Header Row: Category Icon + Full-Width Single-Line Title (Never Covered by Badge) */}
          <div className={`flex items-center gap-2.5 min-w-0 mb-2.5 ${isFeatured ? 'pr-10' : ''}`}>
            <span
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                isFeatured ? 'bg-white/10' : catStyle.iconBg
              }`}
            >
              <CategoryIcon
                category={plan.category}
                className={isFeatured ? 'text-[#F5D08A]' : catStyle.iconText}
              />
            </span>
            <h3
              className={`text-[16px] font-semibold tracking-[-0.025em] whitespace-nowrap truncate min-w-0 flex-1 ${
                isFeatured ? 'text-[#F8FAFC]' : 'text-slate-800'
              }`}
              title={plan.name}
            >
              {plan.name}
            </h3>
          </div>

          {/* Badges Row Cleanly Below Title */}
          <div className="flex flex-wrap items-center gap-1.5 mb-3.5">
            <span
              className={`shrink-0 whitespace-nowrap inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[-0.015em] ${
                isFeatured
                  ? 'bg-emerald-400/15 text-emerald-300'
                  : `${catStyle.badgeBg} ${catStyle.badgeText}`
              }`}
            >
              {categoryLabel}
            </span>
            {secondaryBadge && (
              <span
                className={`shrink-0 whitespace-nowrap inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[-0.015em] ${
                  isFeatured
                    ? 'bg-[#B49A68]/25 text-[#F5D08A]'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {secondaryBadge}
              </span>
            )}
          </div>

          {/* Aligned Description */}
          {plan.description && (
            <p
              className={`text-[14px] font-medium leading-relaxed tracking-[-0.015em] mb-5 md:min-h-[68px] ${
                isFeatured ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {plan.description}
            </p>
          )}

          {/* Modern Palette Pricing Surface (Obsidian Teal & Champagne) */}
          <div
            className="rounded-[18px] px-4 py-4 mb-5"
            style={
              isFeatured
                ? {
                    background:
                      'linear-gradient(135deg, rgba(60,120,146,0.22) 0%, rgba(180,154,104,0.14) 100%)',
                    border: '1px solid rgba(197, 170, 118, 0.26)',
                  }
                : {
                    background: 'linear-gradient(135deg, #F9F8F5 0%, #F0F7F9 100%)',
                    borderLeft: '3px solid #3C7892',
                  }
            }
          >
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span
                className={`text-[22px] sm:text-[24px] font-bold tracking-[-0.03em] tabular-nums whitespace-nowrap ${
                  isFeatured ? 'text-emerald-400' : 'text-emerald-600'
                }`}
              >
                {formatRupiah(plan.price_idr)}
              </span>
              <span
                className={`text-[12px] font-medium not-italic tracking-[-0.015em] ${
                  isFeatured ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {formatBillingCycle(plan.billing_cycle, lang)}
              </span>
            </div>
            <p
              className={`mt-1.5 text-[12px] font-medium not-italic tracking-[-0.015em] truncate ${
                isFeatured ? 'text-slate-300' : 'text-slate-600'
              }`}
              title={microNote}
            >
              {microNote}
            </p>
          </div>

          {/* Human-Readable Feature List */}
          {features.length > 0 && (
            <div className="mb-6">
              <p
                className={`text-[11px] font-bold uppercase tracking-[-0.015em] mb-3 whitespace-nowrap truncate ${
                  isFeatured ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {lang === 'en' ? 'Included in this plan' : 'Sudah termasuk dalam paket'}
              </p>
              <ul className="space-y-2.5">
                {features.map((feat, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2.5 text-[13px] font-medium leading-snug tracking-[-0.015em] ${
                      isFeatured ? 'text-slate-100' : 'text-slate-700'
                    }`}
                  >
                    <CheckCircle2
                      size={16}
                      strokeWidth={2}
                      className={`shrink-0 mt-0.5 ${
                        isFeatured ? 'text-emerald-400' : 'text-emerald-600'
                      }`}
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Action CTA */}
        <div className="pt-1">
          <a
            href={checkoutHref}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-[14px] px-5 text-[13px] font-bold tracking-[-0.015em] transition-all duration-200 whitespace-nowrap ${
              isFeatured
                ? 'py-3.5 text-[#0F172A] hover:brightness-110'
                : 'py-3 bg-blue-600/10 text-blue-700 hover:bg-blue-600 hover:text-white'
            }`}
            style={
              isFeatured
                ? {
                    background: 'linear-gradient(90deg, #C5AA76 0%, #E0C58E 100%)',
                    boxShadow: '0 12px 28px -8px rgba(197, 170, 118, 0.55)',
                  }
                : undefined
            }
          >
            <span>
              {isFeatured
                ? lang === 'en'
                  ? 'Choose Recommended Plan'
                  : 'Pilih Paket Rekomendasi'
                : lang === 'en'
                  ? 'Order / Checkout'
                  : 'Pesan / Checkout'}
            </span>
            <ArrowRight size={15} strokeWidth={2} />
          </a>
        </div>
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

  const plans = [...(data?.plans ?? [])].sort((a, b) => {
    const orderA = typeof a.sort_order === 'number' ? a.sort_order : Number.MAX_SAFE_INTEGER
    const orderB = typeof b.sort_order === 'number' ? b.sort_order : Number.MAX_SAFE_INTEGER
    return orderA - orderB
  })

  return (
    <section id="pricing" className="border-b border-[#A7B5C4]/40 bg-[#F6F7F5] py-20">
      <div className="mx-auto max-w-7xl px-5">
        {/* Section Header: Single-Line Full-Width Title on Desktop */}
        <div className="mb-12">
          <p className="text-[11px] font-bold uppercase tracking-[-0.015em] text-[#3C7892] mb-2">
            {lang === 'en' ? 'LICENSING & MANAGED PLANS' : 'KATALOG PAKET & LISENSI'}
          </p>
          <h2 className="font-serif text-2xl sm:text-[28px] lg:text-[32px] font-medium leading-tight tracking-[-0.025em] text-[#101D35] lg:whitespace-nowrap">
            {lang === 'en'
              ? 'Choose the Right Deployment for Your Institution'
              : 'Pilih Paket Implementasi untuk Institusi Anda'}
          </h2>
          <div className="mt-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <p className="max-w-2xl text-sm leading-relaxed tracking-[-0.015em] text-slate-700">
              {lang === 'en'
                ? 'Available as Managed VPS or Self-Hosted Ed25519 license. Checkout and billing are securely handled via the IAMJOS Customer Portal.'
                : 'Tersedia dalam mode Managed VPS maupun lisensi Self-Hosted Ed25519. Proses pemesanan, faktur, dan lisensi dikelola aman melalui Portal Pelanggan IAMJOS.'}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <ShieldCheck size={15} className="text-emerald-600" />
                <span>Ed25519 Signed License</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <Server size={15} className="text-blue-600" />
                <span>Managed VPS / Self-Hosted</span>
              </span>
            </div>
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
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 items-stretch">
            {plans.map((plan) => (
              <PlanCard key={plan.slug} plan={plan} lang={lang} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
