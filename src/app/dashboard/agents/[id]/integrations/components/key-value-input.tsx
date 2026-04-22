import { Button } from "@/components/ui/button";
import { FormDescription, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Plus, X, AlertCircle } from "lucide-react";
import { hasVariables, getVariableValidationError } from "./variable-utils";

export interface KeyValuePair {
  key: string;
  value: string;
  description?: string;
}

interface KeyValuePairInputProps {
  pairs: KeyValuePair[];
  onChange: (index: number, field: 'key' | 'value' | 'description', value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  label: string;
  description?: string;
  showDescription?: boolean;
}

export function KeyValuePairInput({ 
  pairs = [],
  onChange, 
  onAdd, 
  onRemove, 
  label, 
  description,
  showDescription = false
}: KeyValuePairInputProps) {
  const safePairs = Array.isArray(pairs) ? pairs : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <FormLabel>{label}</FormLabel>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAdd}
          className="h-8"
        >
          <Plus className="h-4 w-4 mr-1" />
          Add {label}
        </Button>
      </div>
      {description && (
        <FormDescription>{description}</FormDescription>
      )}
      <div className="space-y-3">
        {safePairs.map((pair, index) => {
          const hasVariableInValue = hasVariables(pair.value);
          const validationError = getVariableValidationError(pair.value);
          
          return (
            <div key={index} className="space-y-2">
              <div className="flex gap-3 items-start">
                <Input
                  placeholder="Key"
                  value={pair?.key || ''}
                  onChange={(e) => onChange(index, 'key', e.target.value)}
                  className="flex-1"
                />
                <div className="flex-1 relative">
                                  <Input
                  placeholder="Value (use {VARIABLE_NAME} for dynamic values)"
                  value={pair?.value || ''}
                  onChange={(e) => onChange(index, 'value', e.target.value)}
                  className={`flex-1 ${hasVariableInValue ? 'border-cyan-300 bg-cyan-50' : ''} ${validationError ? 'border-red-300 bg-red-50' : ''}`}
                />
                  {hasVariableInValue && !validationError && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <div className="w-2 h-2 bg-cyan-500 rounded-full"></div>
                    </div>
                  )}
                  {validationError && (
                    <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    </div>
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemove(index)}
                  className="h-10 w-10 p-0 hover:bg-red-50 hover:text-red-500"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              {validationError && (
                <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 p-2 rounded-md">
                  <AlertCircle className="h-3 w-3" />
                  <span>{validationError}</span>
                </div>
              )}
              {showDescription && (
                <Input
                  placeholder="Description (optional)"
                  value={pair?.description || ''}
                  onChange={(e) => onChange(index, 'description', e.target.value)}
                  className="w-full"
                />
              )}
            </div>
          );
        })}
        {safePairs.length === 0 && (
          <div className="text-sm text-gray-500 text-center py-3 border border-dashed border-gray-200 rounded-lg">
            No {label.toLowerCase()} added yet
          </div>
        )}
      </div>
    </div>
  );
} 