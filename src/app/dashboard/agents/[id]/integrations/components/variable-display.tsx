import { Hash } from "lucide-react";
import { VariableChip } from "./variable-chip";
import { extractVariablesFromPairs } from "./variable-utils";
import type { KeyValuePair } from "./key-value-input";

interface VariableDisplayProps {
  pairs: KeyValuePair[];
  sectionName: string;
}

export const VariableDisplay = ({ pairs, sectionName }: VariableDisplayProps) => {
  const variables = extractVariablesFromPairs(pairs);

  if (variables.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
      <div className="flex items-center gap-2 mb-3">
        <Hash className="h-4 w-4 text-gray-600" />
        <span className="text-sm font-medium text-gray-700">
          Variables in {sectionName}
        </span>
        <span className="text-xs text-gray-500 bg-gray-200 px-2 py-1 rounded-full">
          {variables.length} {variables.length === 1 ? 'variable' : 'variables'}
        </span>
      </div>
      
      <div className="flex flex-wrap gap-2">
        {variables.map((variable, index) => (
          <VariableChip
            key={`${variable.name}-${index}`}
            variableName={variable.name}
            fullValue={variable.fullValue}
          />
        ))}
      </div>
    </div>
  );
}; 