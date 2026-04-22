import { useCallback, useEffect, useMemo, useState, useRef, memo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Zap } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

interface ResponseProcessingProps {
  sampleResponse?: any;
  onExpectedOutputChange?: (schema: any | null) => void;
  isEditMode?: boolean;
  hasExistingExpectedOutput?: boolean;
  existingExpectedOutput?: any;
  hasNewTestResponse?: boolean;
}

export const ResponseProcessing = memo(function ResponseProcessing({ 
  sampleResponse, 
  onExpectedOutputChange,
  isEditMode = false,
  hasExistingExpectedOutput = false,
  existingExpectedOutput,
  hasNewTestResponse = false
}: ResponseProcessingProps) {
  const { toast } = useToast();
  const [showPreview, setShowPreview] = useState(true);

  // Expected Output Schema building state
  type JsonSchemaProperty = {
    type: string;
    description?: string;
    enum?: string[];
    properties?: Record<string, JsonSchemaProperty>;
    items?: JsonSchemaProperty;
    required?: string[];
    example?: string;
  };

  type ExpectedOutputSchema = {
    type: 'object';
    properties: Record<string, JsonSchemaProperty>;
    required: string[];
  };

  const [requiredPaths, setRequiredPaths] = useState<Set<string>>(new Set());
  const [expectedOutputSchema, setExpectedOutputSchema] = useState<ExpectedOutputSchema | null>(null);



  // Normalize sampleResponse to an object (parse if string)
  const sampleObject: any = useMemo(() => {
    if (!sampleResponse) return null;
    if (typeof sampleResponse === 'string') {
      try {
        return JSON.parse(sampleResponse);
      } catch {
        return null;
      }
    }
    return sampleResponse;
  }, [sampleResponse]);

  // Utilities to traverse and build schema
  const inferType = (value: any): string => {
    if (value === null) return 'string'; // Treat null values as string type by default
    if (Array.isArray(value)) return 'array';
    return typeof value;
  };

  const pathJoin = (parent: string, key: string) => (parent ? `${parent}.${key}` : key);

  // Initialize required paths - consolidated into single effect to prevent loops
  useEffect(() => {
    if (isEditMode && hasExistingExpectedOutput && existingExpectedOutput) {
      // In edit mode with existing expected output, extract paths from schema
      const extractedPaths = extractRequiredPathsFromSchema(existingExpectedOutput);
      setRequiredPaths(extractedPaths);
    } else if (!isEditMode || !hasExistingExpectedOutput) {
      // For new tools or when no existing expected output, clear required paths
      setRequiredPaths(new Set());
    }
    // Note: When hasNewTestResponse is true, we keep the existing required paths
  }, [isEditMode, hasExistingExpectedOutput]); // Removed existingExpectedOutput to prevent loops

  // Restore required paths when a new test response is received in edit mode
  useEffect(() => {
    if (isEditMode && hasNewTestResponse && hasExistingExpectedOutput && existingExpectedOutput && sampleObject) {
      // Extract the required paths from the existing expected output
      const extractedPaths = extractRequiredPathsFromSchema(existingExpectedOutput);
      setRequiredPaths(extractedPaths);
    }
  }, [isEditMode, hasNewTestResponse, hasExistingExpectedOutput, sampleObject]); // Removed existingExpectedOutput to prevent loops

  // Helper function to get all parent paths that should be included when child paths are required
  const ensureParentPathsInState = useCallback((updatedPaths: Set<string>): Set<string> => {
    const finalPaths = new Set(updatedPaths);
    
    // For each required path, ensure all parent paths are also included
    Array.from(updatedPaths).forEach(requiredPath => {
      const pathParts = requiredPath.split('.');
      let currentPath = '';
      
      // Add each parent path (but not the field itself)
      for (let i = 0; i < pathParts.length - 1; i++) {
        currentPath = currentPath ? `${currentPath}.${pathParts[i]}` : pathParts[i];
        finalPaths.add(currentPath);
      }
    });
    
    return finalPaths;
  }, []);

  // Helper function to get all child paths that should be marked as required when a parent is marked
  const getAllChildPaths = useCallback((parentPath: string, sampleData: any): string[] => {
    const childPaths: string[] = [];
    
    const traverseAndCollectPaths = (data: any, currentPath: string) => {
      if (!data || typeof data !== 'object') {
        return;
      }
      
      if (Array.isArray(data)) {
        // For arrays, add the array path itself and traverse the first item
        const arrayPath = currentPath;
        childPaths.push(arrayPath);
        
        if (data.length > 0) {
          const arrayItemPath = `${currentPath}[]`;
          childPaths.push(arrayItemPath);
          traverseAndCollectPaths(data[0], arrayItemPath);
        }
      } else {
        // For objects, traverse all properties
        Object.entries(data).forEach(([key, value]) => {
          const fieldPath = currentPath ? `${currentPath}.${key}` : key;
          childPaths.push(fieldPath);
          traverseAndCollectPaths(value, fieldPath);
        });
      }
    };
    
    // Find the data at the parent path
    const getDataAtPath = (data: any, path: string): any => {
      if (!path) return data;
      
      const pathParts = path.split('.');
      let current = data;
      
      for (const part of pathParts) {
        if (part.endsWith('[]')) {
          // Handle array access
          const arrayKey = part.slice(0, -2);
          current = current?.[arrayKey];
          if (Array.isArray(current) && current.length > 0) {
            current = current[0]; // Use first item as template
          } else {
            return null;
          }
        } else {
          current = current?.[part];
        }
        
        if (current === undefined || current === null) {
          return null;
        }
      }
      
      return current;
    };
    
    const dataAtPath = getDataAtPath(sampleData, parentPath);
    if (dataAtPath) {
      traverseAndCollectPaths(dataAtPath, parentPath);
    }
    
    return childPaths.filter(path => path !== parentPath); // Exclude the parent path itself
  }, []);

  // Helper function to extract required paths from an existing expected output schema
  const extractRequiredPathsFromSchema = (schema: any, basePath: string = ''): Set<string> => {
    const paths = new Set<string>();
    
    if (!schema || typeof schema !== 'object') {
      return paths;
    }
    
    // If this is a schema with properties
    if (schema.properties) {
      // Process required fields
      if (schema.required && Array.isArray(schema.required)) {
        schema.required.forEach((fieldName: string) => {
          const fieldPath = basePath ? `${basePath}.${fieldName}` : fieldName;
          paths.add(fieldPath);
        });
      }
      
      // Process all properties (not just required ones) to check for nested structures
      Object.entries(schema.properties).forEach(([fieldName, fieldSchema]: [string, any]) => {
        const fieldPath = basePath ? `${basePath}.${fieldName}` : fieldName;
        
        // Recursively check nested objects
        if (fieldSchema && fieldSchema.properties) {
          const nestedPaths = extractRequiredPathsFromSchema(fieldSchema, fieldPath);
          nestedPaths.forEach(path => paths.add(path));
        }
        
        // Handle arrays within the properties
        if (fieldSchema && fieldSchema.type === 'array' && fieldSchema.items) {
          const arrayBasePath = fieldPath;
          const itemPaths = extractRequiredPathsFromSchema(fieldSchema.items, `${arrayBasePath}[]`);
          itemPaths.forEach(path => paths.add(path));
        }
      });
    }
    
    // Handle array items (for when this function is called directly on an array schema)
    if (schema.type === 'array' && schema.items) {
      const itemPaths = extractRequiredPathsFromSchema(schema.items, basePath ? `${basePath}[]` : '[]');
      itemPaths.forEach(path => paths.add(path));
    }
    
    return paths;
  };

  const buildSchemaFromSample = (node: any, path: string, isRoot: boolean = false): JsonSchemaProperty => {
    const t = inferType(node);
    if (t === 'array') {
      const first = (node as any[])[0];
      if (first === undefined) {
        return {
          type: 'array',
          description: `Array: ${path}`,
          items: { type: 'string', description: 'Item' },
        };
      }
      const itemsSchema = buildSchemaFromSample(first, `${path}[]`, false);
      return { type: 'array', description: `Array: ${path}`, items: itemsSchema };
    }
    if (t === 'object' && node) {
      const properties: Record<string, JsonSchemaProperty> = {};
      const required: string[] = [];
      Object.entries(node).forEach(([k, v]) => {
        const fieldPath = pathJoin(path, k);
        properties[k] = buildSchemaFromSample(v, fieldPath, false);
        if (requiredPaths.has(fieldPath)) {
          required.push(k);
        }
      });
      return { type: 'object', description: `Object: ${path || 'root'}`, properties, required };
    }
    // primitive
    return { type: t, description: `Field: ${path}`, example: String(node) };
  };

  // New function to build schema with only required fields
  const buildRequiredOnlySchema = (node: any, path: string, isRoot: boolean = false, implicitlyRequired?: Set<string>): JsonSchemaProperty | null => {
    const t = inferType(node);
    
    if (t === 'array') {
      // Check if this array path is required or has required children
      const arrayPath = path;
      const arrayItemPath = `${path}[]`;
      
      if (!requiredPaths.has(arrayPath) && !hasRequiredPath(arrayItemPath, implicitlyRequired)) {
        return null;
      }
      
      const first = (node as any[])[0];
      if (first === undefined) {
        return {
          type: 'array',
          description: `Array: ${path}`,
          items: { type: 'string', description: 'Item' },
        };
      }
      
      const itemsSchema = buildRequiredOnlySchema(first, arrayItemPath, false, implicitlyRequired);
      return { 
        type: 'array', 
        description: `Array: ${path}`, 
        items: itemsSchema || { type: 'string', description: 'Item' }
      };
    }
    
    if (t === 'object' && node) {
      const properties: Record<string, JsonSchemaProperty> = {};
      const required: string[] = [];
      
      Object.entries(node).forEach(([k, v]) => {
        const fieldPath = pathJoin(path, k);
        
        // Only include this property if it or any of its nested children are required
        if (hasRequiredPath(fieldPath, implicitlyRequired)) {
          const childSchema = buildRequiredOnlySchema(v, fieldPath, false, implicitlyRequired);
          if (childSchema) {
            properties[k] = childSchema;
            
            // Check if this field should be marked as required in the current object
            let shouldBeRequired = false;
            
            if (requiredPaths.has(fieldPath)) {
              // Direct required path
              shouldBeRequired = true;
            } else if (path.endsWith('[]')) {
              // For array items, check if any required path matches this field at this array level
              const arrayItemPrefix = path + '.';
              shouldBeRequired = Array.from(requiredPaths).some(reqPath => {
                if (reqPath.startsWith(arrayItemPrefix)) {
                  // Extract the field name after the array path
                  const remainingPath = reqPath.substring(arrayItemPrefix.length);
                  const firstField = remainingPath.split('.')[0].split('[')[0]; // Handle nested arrays
                  return firstField === k;
                }
                return false;
              });
            }
            
            if (shouldBeRequired) {
              required.push(k);
            }
          }
        } else {
        }
      });
      
      // Only return object if it has properties or is itself required
      if (Object.keys(properties).length > 0 || requiredPaths.has(path)) {
        return { type: 'object', description: `Object: ${path || 'root'}`, properties, required };
      }
      return null;
    }
    
    // For primitives, only include if this path is required
    if (requiredPaths.has(path)) {
      return { type: t, description: `Field: ${path}`, example: String(node) };
    }
    
    return null;
  };

  // Helper function to check if a path or any of its children are required
  const hasRequiredPath = (basePath: string, implicitlyRequired?: Set<string>): boolean => {
    // Check if this path is explicitly required or has required children
    const hasExplicitOrChildRequired = Array.from(requiredPaths).some(requiredPath => {
      if (requiredPath === basePath) {
        return true;
      }
      
      // Check for direct children: basePath.childField
      if (requiredPath.startsWith(basePath + '.')) {
        return true;
      }
      
      // Check for array children: basePath[].childField or basePath[]
      if (requiredPath.startsWith(basePath + '[')) {
        return true;
      }
      
      return false;
    });
    
    // Check if this path is implicitly required (parent of a required field)
    const isImplicitlyRequired = implicitlyRequired?.has(basePath) || false;
    
    const result = hasExplicitOrChildRequired || isImplicitlyRequired;
    return result;
  };

  // Helper function to get all parent paths that should be implicitly required
  const getImplicitlyRequiredPaths = (): Set<string> => {
    const implicitPaths = new Set<string>();
    
    // For each required path, add all its parent paths as implicitly required
    Array.from(requiredPaths).forEach(requiredPath => {
      const pathParts = requiredPath.split('.');
      let currentPath = '';
      
      // Add each parent path (but not the field itself)
      for (let i = 0; i < pathParts.length - 1; i++) {
        currentPath = currentPath ? `${currentPath}.${pathParts[i]}` : pathParts[i];
        implicitPaths.add(currentPath);
      }
    });
    
    return implicitPaths;
  };



  // Use useMemo with stable dependency handling to prevent unnecessary re-renders
  const computedExpectedSchema = useMemo(() => {
    if (!sampleObject) {
      return null;
    }
    
    // If no fields are marked as required, return null/empty schema
    if (requiredPaths.size === 0) {
      return null;
    }
    
    // Get paths that should be implicitly included because their children are required
    const implicitlyRequired = getImplicitlyRequiredPaths();
    
    // Root must be an object for expected_output; if array, wrap as { items: array }
    if (inferType(sampleObject) === 'object') {
      const properties: Record<string, JsonSchemaProperty> = {};
      const required: string[] = [];
      
      Object.entries(sampleObject).forEach(([k, v]) => {
        const fieldPath = k;
        // Only include properties that are required or have required children
        if (hasRequiredPath(fieldPath, implicitlyRequired)) {
          const childSchema = buildRequiredOnlySchema(v, fieldPath, false, implicitlyRequired);
          if (childSchema) {
            properties[k] = childSchema;
            if (requiredPaths.has(fieldPath)) {
              required.push(k);
            }
          }
        }
      });
      
      // Only create schema if we have properties
      if (Object.keys(properties).length > 0) {
        return { 
          type: 'object' as const, 
          properties, 
          required
        };
      } else {
        return null;
      }
    } else if (inferType(sampleObject) === 'array') {
      // Check if 'items' path is required
      if (requiredPaths.has('items')) {
        const arrSchema = buildRequiredOnlySchema(sampleObject, 'items', true, getImplicitlyRequiredPaths());
        if (arrSchema) {
          return {
            type: 'object' as const,
            properties: { items: arrSchema },
            required: ['items']
          };
        } else {
          return null;
        }
      } else {
        return null;
      }
    } else {
      // primitive root -> only include if 'value' is required
      if (requiredPaths.has('value')) {
        const valueSchema = buildRequiredOnlySchema(sampleObject, 'value', false, getImplicitlyRequiredPaths());
        if (valueSchema) {
          return {
            type: 'object' as const,
            properties: { value: valueSchema },
            required: ['value']
          };
        } else {
          return null;
        }
      } else {
        return null;
      }
    }
  }, [requiredPaths, sampleObject]);

  // Update the state only when computed schema actually changes - with deep comparison
  const previousSchemaRef = useRef(computedExpectedSchema);
  
  useEffect(() => {
    // Only update if the schema has actually changed (deep comparison)
    if (JSON.stringify(previousSchemaRef.current) !== JSON.stringify(computedExpectedSchema)) {
      setExpectedOutputSchema(computedExpectedSchema);
      previousSchemaRef.current = computedExpectedSchema;
    }
  }, [computedExpectedSchema]);

  // Use useRef to track the last value sent to prevent unnecessary calls
  const lastExpectedOutputRef = useRef(expectedOutputSchema);
  
  useEffect(() => {
    if (lastExpectedOutputRef.current !== expectedOutputSchema) {
      onExpectedOutputChange?.(expectedOutputSchema);
      lastExpectedOutputRef.current = expectedOutputSchema;
    }
  }, [expectedOutputSchema]);

  // Removed transforms and preview features, focusing on Expected Output only

  // UI helpers for rendering selectable tree (memoized to prevent unnecessary re-renders)
  const FieldNode = useCallback(({ name, value, path }: { name: string; value: any; path: string }) => {
    const valueType = inferType(value);
    const isObject = valueType === 'object' && value !== null;
    const isArray = valueType === 'array';
    const isRequired = requiredPaths.has(path);
    
    // Check if this path is auto-required because of children
    const isAutoRequired = (() => {
      if (!isRequired) return false;
      // Check if any child paths are required
      return Array.from(requiredPaths).some(reqPath => 
        reqPath.startsWith(path + '.') && reqPath !== path
      );
    })();

    return (
      <div className={`border border-gray-200 rounded-lg ${path.includes('.') ? 'ml-1 sm:ml-2 md:ml-4' : ''}`}>
        <div className="p-3 space-y-3">
          {/* Header with field name, type, and checkbox */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
              <div className="font-medium text-gray-900 break-words">{name}</div>
              <div className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full flex-shrink-0">
                {valueType}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                <input
                  type="checkbox"
                  className="h-4 w-4 text-black focus:ring-black focus:ring-2 focus:ring-offset-2 border-gray-300 rounded checked:bg-black checked:border-black"
                  style={{ accentColor: 'black' }}
                  checked={isRequired}
                  onChange={(e) => {
                    setRequiredPaths(prev => {
                      const next = new Set(prev);
                      if (e.target.checked) {
                        next.add(path);
                        
                        if (isObject || isArray) {
                          const childPaths = getAllChildPaths(path, sampleObject);
                          childPaths.forEach(childPath => {
                            next.add(childPath);
                          });
                        } else {
                          const pathParts = path.split('.');
                          let currentPath = '';
                          
                          // Add each parent path
                          for (let i = 0; i < pathParts.length - 1; i++) {
                            currentPath = currentPath ? `${currentPath}.${pathParts[i]}` : pathParts[i];
                            next.add(currentPath);
                          }
                        }
                      } else {
                        // When unchecking any field, remove it
                        next.delete(path);
                        
                        // If this field has children (object/array), also remove all children
                        if (isObject || isArray) {
                          const childPaths = getAllChildPaths(path, sampleObject);
                          childPaths.forEach(childPath => {
                            next.delete(childPath);
                          });
                        }
                        
                        // Note: When unchecking individual primitive children, we don't automatically 
                        // uncheck parents because other children might still require the parent
                      }
                      // Ensure all parent paths are included for any remaining required paths
                      return ensureParentPathsInState(next);
                    });
                  }}
                />
                <span className={`${isAutoRequired ? 'text-blue-600' : 'text-gray-700'}`}>
                  Required
                  {isAutoRequired && (
                    <span className="text-xs text-blue-500 ml-1">(includes children)</span>
                  )}
                </span>
              </label>
            </div>
          </div>
          
          {/* Content section - moved outside the flex container */}
          <div className="space-y-3">
            {(!isObject && !isArray) && (
              <div>
                <Label className="text-sm font-medium text-gray-700">Example Value</Label>
                <div className="mt-1 px-2 py-1 bg-gray-50 border border-gray-200 rounded-md text-sm font-mono text-gray-600 break-all">
                  {String(value)}
                </div>
              </div>
            )}
            
            {isArray && (
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Array Items</Label>
                <div className="p-3 bg-gray-50 rounded border">
                  {value.length > 0 ? (
                    <FieldNode name={'items'} value={value[0]} path={`${path}[]`} />
                  ) : (
                    <div className="text-sm text-gray-500">Empty array</div>
                  )}
                </div>
              </div>
            )}
            
            {isObject && (
              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Properties</Label>
                <div className="space-y-3">
                  {Object.entries(value as Record<string, any>).map(([childKey, childVal]) => (
                    <FieldNode key={childKey} name={childKey} value={childVal} path={pathJoin(path, childKey)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }, [requiredPaths, sampleObject, getAllChildPaths, ensureParentPathsInState]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Expected Output Schema
          </CardTitle>
          <CardDescription>
            Select fields from the latest tested response to define the expected output schema. Smart selection: (1) Selecting a parent marks all children, (2) You can manually remove individual children, (3) Unselecting any parent removes all its children, (4) Selecting a child marks necessary parents but not siblings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {sampleObject ? (
            <div className="space-y-6">
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                <Label className="text-sm font-medium text-gray-700">
                  Response Data
                  <span className="ml-2 text-xs text-gray-500">
                    ({isEditMode && hasNewTestResponse ? 'from latest test' : isEditMode && hasExistingExpectedOutput ? 'from previous expected output' : 'from latest test'})
                  </span>
                </Label>
                <div className="mt-3 p-4 bg-white rounded-lg text-sm font-mono max-h-64 overflow-y-auto border shadow-sm">
                  <pre className="whitespace-pre-wrap break-words">{JSON.stringify(sampleObject, null, 2)}</pre>
                </div>
                {isEditMode && hasExistingExpectedOutput && !hasNewTestResponse && (
                  <div className="mt-2 text-xs text-blue-600">
                    ℹ️ This data is derived from your previously saved expected output schema. Run a new test to update it.
                  </div>
                )}
                {isEditMode && hasNewTestResponse && hasExistingExpectedOutput && (
                  <div className="mt-2 text-xs text-green-600">
                    ℹ️ New test response loaded with previously marked required fields restored.
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-medium text-gray-700">Select Fields</Label>
                <div className="space-y-4">
                  {inferType(sampleObject) === 'object' && (
                    Object.entries(sampleObject).map(([k, v]) => (
                      <FieldNode key={k} name={k} value={v} path={k} />
                    ))
                  )}
                  {inferType(sampleObject) === 'array' && (
                    <FieldNode name={'items'} value={sampleObject} path={'items'} />
                  )}
                </div>
              </div>

              {requiredPaths.size > 0 ? (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs">✓</span>
                    </div>
                    <div className="text-sm text-green-800">
                      <p className="font-medium mb-1">Expected Output Schema Ready</p>
                      <p>The schema will be automatically saved when you create or update the tool. {requiredPaths.size} field(s) marked as required.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs">!</span>
                    </div>
                    <div className="text-sm text-amber-800">
                      <p className="font-medium mb-1">No Required Fields Selected</p>
                      <p>Please check the "Required" boxes for fields you want to include in the expected output. If no fields are marked as required, the expected output will be empty.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 border border-dashed border-gray-300 rounded-lg bg-gray-50">
              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center mx-auto mb-4">
                <Zap className="h-6 w-6 text-gray-400" />
              </div>
              <div className="text-gray-500 mb-2">No tested response available</div>
              <div className="text-sm text-gray-400">
                Run a test in the API Testing section to load a response here
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
});