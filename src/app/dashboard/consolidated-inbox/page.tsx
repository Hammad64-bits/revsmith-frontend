import React, { Suspense } from 'react'
import AgentActivity from '../agents/[id]/activity/components/AgentActivity'

function Page() {
  return (
    <div className='flex flex-col h-full'>
      <Suspense fallback={<div className="flex items-center justify-center h-full">Loading...</div>}>
        <AgentActivity 
          params={{ id: '67201337-0582-4e86-9a3c-c635b9f694a7' }} 
          consolidatedMode={true}
        />
      </Suspense>
    </div>
  )
}

export default Page