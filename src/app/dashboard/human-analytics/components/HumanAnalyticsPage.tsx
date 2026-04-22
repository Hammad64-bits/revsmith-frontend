'use client'
import TitleBar from '../../components/TitleBar'
import AnalyticsTabs from './AnalyticsTabs'
import { HumanAnalyticsProvider } from '@/contexts/HumanAnalyticsContext'
import { useHumanAnalytics } from '@/hooks/use-human-analytics'

function HumanAnalyticsPage() {
  const humanAnalytics = useHumanAnalytics();
  return (
    <HumanAnalyticsProvider value={humanAnalytics}>
    <div className="container-dashboard max-w-7xl mx-auto" style={{gap: '16px !important'}}>
      <TitleBar
        title="Human Agents"
        description="Here are today's performance stats for the team."
        button={false}
        />
        <AnalyticsTabs/>
    </div>
    </HumanAnalyticsProvider>
  )
}

export default HumanAnalyticsPage