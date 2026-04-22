import { Button } from "@/components/ui/button";
import { FormDescription, FormLabel } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Plus, X } from "lucide-react";

export interface KeyValuePair {
  key: string;
  value: string;
  description?: string;
  isStatic?: boolean;
}

interface SimpleKeyValuePairInputProps {
  pairs: KeyValuePair[];
  onChange: (index: number, field: 'key' | 'value' | 'description' | 'isStatic', value: string | boolean) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  label: string;
  description?: string;
  showDescription?: boolean;
}

export function SimpleKeyValuePairInput({ 
  pairs = [],
  onChange, 
  onAdd, 
  onRemove, 
  label, 
  description,
  showDescription = false
}: SimpleKeyValuePairInputProps) {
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
        {safePairs.map((pair, index) => (
          <div key={index} className="flex gap-4 items-start">
            <div className="flex-1">
              <Input
                placeholder="Parameter name"
                value={pair?.key || ''}
                onChange={(e) => onChange(index, 'key', e.target.value)}
                className="w-full"
              />
            </div>
            <div className="flex-1">
              {pair?.isStatic !== false ? (
                <Input
                  placeholder="Value"
                  value={pair?.value || ''}
                  onChange={(e) => onChange(index, 'value', e.target.value)}
                  className="w-full"
                />
              ) : (
                <Input
                  placeholder="Description for AI agents"
                  value={pair?.description || ''}
                  onChange={(e) => onChange(index, 'description', e.target.value)}
                  className="w-full"
                />
              )}
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                <input
                  type="checkbox"
                  className="h-4 w-4 text-black focus:ring-black focus:ring-2 focus:ring-offset-2 border-gray-300 rounded checked:bg-black checked:border-black"
                  style={{ accentColor: 'black' }}
                  checked={pair?.isStatic !== false}
                  onChange={(e) => onChange(index, 'isStatic', e.target.checked)}
                />
                <span className="text-gray-700">Static</span>
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onRemove(index)}
                className="h-8 w-8 p-0 hover:bg-red-50 hover:text-red-500"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
        {safePairs.length === 0 && (
          <div className="text-sm text-gray-500 text-center py-3 border border-dashed border-gray-200 rounded-lg">
            No {label.toLowerCase()} added yet
          </div>
        )}
      </div>
    </div>
  );
} 