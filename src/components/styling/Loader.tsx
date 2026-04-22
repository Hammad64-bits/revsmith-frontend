import React from 'react'

function Loader({ title, subtitle}: { title?: string, subtitle?: string}) {
  return (
    <div className="flex-1 overflow-auto h-screen w-full">
        <div className="max-w-5xl h-[80vh] mx-auto p-6 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
            <div className="text-center">
                {title && <h3 className="text-lg font-medium text-gray-900">{title}</h3>}
                {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
            </div>
          </div>
        </div>
      </div>
    );
  
}

export default Loader