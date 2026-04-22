import React, { useState } from 'react';
import { MessageTypeComponentProps } from './types';

const TableMessage: React.FC<MessageTypeComponentProps> = ({ message }) => {
  const tableData = message.structuredResponse;
  const [showAllProducts, setShowAllProducts] = useState(false);
  
  if (!tableData?.rows || !Array.isArray(tableData.rows) || tableData.rows.length === 0) {
    return (
      <div className="flex items-center gap-2 p-2 bg-white/50 dark:bg-gray-800/50 rounded-lg border">
        <span className="text-sm text-gray-600 dark:text-gray-400">No table data available</span>
      </div>
    );
  }

  const products = tableData.rows;
  const has_more = tableData.has_more || false;
  
  const displayProducts = showAllProducts ? products : products.slice(0, 3);

  const handleLoadMoreProducts = () => {
    setShowAllProducts(true);
  };

  const getStatusColor = (color: string) => {
    switch (color) {
      case 'green': return 'text-green-600';
      case 'red': return 'text-red-600';
      case 'yellow': return 'text-yellow-600';
      case 'blue': return 'text-blue-600';
      default: return 'text-gray-600';
    }
  };
  

  return (
    <div className="table-message max-w-full overflow-x-auto">
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-50 dark:bg-gray-700">
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                Product
              </th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                Name
              </th>
              <th className="text-right py-3 px-4 text-xs font-medium text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                Price
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-600">
            {displayProducts.map((product: Record<string, any>, index: number) => {
              const productUrl = product.product_url || '';
              
              return (
                <tr 
                  key={index} 
                  className="group hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors duration-200 cursor-pointer"
                  onClick={() => {
                    if (productUrl) {
                      window.open(productUrl, '_blank', 'noopener,noreferrer');
                    }
                  }}
                >
                  <td className="py-3 px-4">
                    <img
                      src={product.image_url || ''}
                      alt={product.name || 'Product image'}
                      className="w-12 h-12 object-cover rounded-md shadow-sm group-hover:shadow-md transition-shadow duration-200"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-0.5">
                      <div className="font-medium text-gray-900 dark:text-gray-100 text-sm group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200">
                        {product.name || '-'}
                      </div>
                      {product.short_description && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                          {product.short_description}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="space-y-0.5">
                      <div className="font-medium text-gray-900 dark:text-gray-100 text-sm group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors duration-200">
                        {product.price || '-'}
                      </div>
                      {product.status && (
                        <div className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(product.status.color)} ${product.status.style || ''}`}>
                          <div className={`w-1 h-1 rounded-full mr-1 ${getStatusColor(product.status.color).replace('text-', 'bg-')}`}></div>
                          {product.status.text}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {(has_more || products.length > 3) && !showAllProducts && (
        <div className="text-center mt-4">
          <button 
            onClick={handleLoadMoreProducts} 
            className="inline-flex items-center px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-md hover:bg-gray-800 transition-colors duration-200"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
            View More
          </button>
        </div>
      )}
    </div>
  );
};

export default TableMessage;
