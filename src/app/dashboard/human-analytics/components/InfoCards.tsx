import InfoCardContent from './InfoCardContent'
import InfoCardContentAnalytics from './InfoCardContentAnalytics'

function InfoCards({ tabValue }: { tabValue: string }) {
  return (
    tabValue === 'live' ? (
      <InfoCardContent />
    ) : (
      <InfoCardContentAnalytics />
    )
  )
}

export default InfoCards