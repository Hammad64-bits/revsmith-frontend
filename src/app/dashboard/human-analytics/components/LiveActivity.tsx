import InfoCards from './InfoCards'
import LiveTableCards from "./LiveTableCards"

function LiveActivity() {
  return (
    <div className='w-full h-full'>
        <div className='w-full h-full bg-white rounded-lg py-8 flex flex-col gap-8'>
            <InfoCards tabValue='live' />
            <LiveTableCards/>
        </div>
    </div>
  )
}

export default LiveActivity