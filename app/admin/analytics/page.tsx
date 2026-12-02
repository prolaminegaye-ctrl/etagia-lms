import PageHero from '@/components/PageHero'
import { LearningMetrics } from '@/components/admin/LearningMetrics'

export default function AnalyticsPage() {
  return <>
    <PageHero title="Suivi des apprentissages" subtitle="Analysez les ouvertures enregistrées et les fins de formation déclarées dans le catalogue ETAGIA." />
    <LearningMetrics />
  </>
}
