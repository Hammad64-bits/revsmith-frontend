import React, { useState } from 'react';
import { KeyValuePairInput } from './key-value-input';
import { VariableDisplay } from './variable-display';
import type { KeyValuePair } from './key-value-input';

export const VariableTest = () => {
  const [pairs, setPairs] = useState<KeyValuePair[]>([
    { key: 'api_key', value: '{API_KEY}' },
    { key: 'Authorization', value: 'Bearer {ACCESS_TOKEN}' },
    { key: 'Content-Type', value: 'application/json' },
    { key: 'user_id', value: '{USER_ID}' }
  ]);

  const handlePairChange = (index: number, field: 'key' | 'value' | 'description', value: string) => {
    const newPairs = [...pairs];
    newPairs[index] = { ...newPairs[index], [field]: value };
    setPairs(newPairs);
  };

  const handleAddPair = () => {
    setPairs([...pairs, { key: '', value: '' }]);
  };

  const handleRemovePair = (index: number) => {
    setPairs(pairs.filter((_, i) => i !== index));
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Variable Support Test</h2>
      <p className="text-gray-600 mb-6">
        Test the variable functionality by adding values with curly braces like {'{VARIABLE_NAME}'}
      </p>
      
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-3">Query Parameters</h3>
          <KeyValuePairInput
            pairs={pairs}
            onChange={handlePairChange}
            onAdd={handleAddPair}
            onRemove={handleRemovePair}
            label="Query Parameters"
            description="Add URL query parameters with variables using {VARIABLE_NAME} syntax"
          />
          <VariableDisplay 
            pairs={pairs}
            sectionName="Query Parameters"
          />
        </div>
      </div>
    </div>
  );
}; 