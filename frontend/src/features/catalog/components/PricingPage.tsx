import { useTranslation } from 'react-i18next'
import { getCurrentLang } from '@/i18n'
import { CatalogPricingSection } from '@/features/catalog/components/CatalogPricingSection'

export default function PricingPage() {
  const { i18n } = useTranslation()
  const lang = getCurrentLang(i18n.language)

  return (
    <div className="bg-[#F6F7F5] text-[#101D35]">
      <CatalogPricingSection lang={lang} />
    </div>
  )
}
