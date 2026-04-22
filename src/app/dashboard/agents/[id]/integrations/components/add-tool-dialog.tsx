import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Info, Plus, X, Play, Zap, Settings, Pencil, Search, Copy, Check, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, FormProvider } from "react-hook-form";
import * as z from "zod";
import { KeyValuePairInput } from "./key-value-input";
import { parseCurlCommand, isJsonString } from "./curl-parser";

interface KeyValuePair {
  key: string;
  value: string;
  description?: string;
  isStatic?: boolean;
}


import { createClient } from "../../../../../../../supabase/client";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ApiTesting } from "./api-testing";
import { ResponseProcessing } from "./response-processing";
import { VariableDisplay } from "./variable-display";
import { Tool } from "../types";
import { validateVariableSyntax } from "./variable-utils";
import { SimpleKeyValuePairInput } from "./simple-key-value-input";

// URL Preview Component
interface URLPreviewProps {
  baseUrl: string;
  queryParameters: KeyValuePair[];
}

function URLPreview({ baseUrl, queryParameters }: URLPreviewProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  // Generate the preview URL with highlighted dynamic parameters
  const generatePreviewURL = useCallback(() => {
    if (!baseUrl.trim()) {
      return { url: "Enter an endpoint URL to see preview", parts: [] };
    }

    try {
      // Create URL object to handle base URL properly
      const url = new URL(baseUrl);
      
      // Filter out empty parameter names
      const validParams = queryParameters.filter(param => param.key.trim());
      
      if (validParams.length === 0) {
        return { url: url.toString(), parts: [] };
      }

      // Build query string with parts for highlighting
      const queryParts: Array<{ text: string; isDynamic: boolean }> = [];
      const urlParts: Array<{ text: string; isDynamic: boolean }> = [];
      
      // Add base URL
      urlParts.push({ text: url.toString(), isDynamic: false });
      urlParts.push({ text: "?", isDynamic: false });
      
      validParams.forEach((param, index) => {
        const key = encodeURIComponent(param.key.trim());
        
        if (param.isStatic !== false) {
          // Static parameter: use the actual value
          const value = param.value.trim();
          const part = value ? `${key}=${encodeURIComponent(value)}` : `${key}=`;
          queryParts.push({ text: part, isDynamic: false });
        } else {
          // Dynamic parameter: use curly braces
          const part = `${key}={${param.key.trim()}}`;
          queryParts.push({ text: part, isDynamic: true });
        }
        
        // Add separator if not the last parameter
        if (index < validParams.length - 1) {
          queryParts.push({ text: "&", isDynamic: false });
        }
      });

      // Combine all parts
      const allParts = [...urlParts, ...queryParts];
      const fullURL = allParts.map(part => part.text).join('');
      
      return { url: fullURL, parts: allParts };
    } catch (error) {
      return { url: "Invalid URL format", parts: [] };
    }
  }, [baseUrl, queryParameters]);

  const previewData = generatePreviewURL();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(previewData.url);
      setCopied(true);
      toast({
        title: "URL Copied",
        description: "Preview URL has been copied to clipboard",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy URL to clipboard",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">Preview URL</label>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-8 w-8 p-0"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4 text-gray-500" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {copied ? "Copied!" : "Copy URL"}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      
      <div className="relative">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="font-mono text-sm text-gray-800 break-all leading-relaxed">
            {previewData.parts.length > 0 ? (
              <>
                {previewData.parts.map((part, index) => (
                  <span
                    key={index}
                    className={
                      part.isDynamic 
                        ? "text-blue-600 font-semibold" 
                        : part.text.includes('=') && !part.text.includes('{') && part.text !== "&" && part.text !== "?"
                          ? "text-green-600 font-bold"
                          : ""
                    }
                  >
                    {part.text}
                  </span>
                ))}
              </>
            ) : (
              previewData.url
            )}
          </div>
        </div>
        
        {/* Visual indicators for parameter types */}
        {queryParameters.some(param => param.key.trim()) && (
          <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
            {queryParameters.some(param => param.key.trim() && param.isStatic === false) && (
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>Dynamic parameters (AI will fill)</span>
              </div>
            )}
            {queryParameters.some(param => param.key.trim() && param.isStatic !== false) && (
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Static parameters</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

interface SchemaProperty {
  type: string;
  description: string;
  enum?: string[];
  properties?: Record<string, SchemaProperty>;
  items?: SchemaProperty;
  required?: string[];
  isRequired?: boolean;
  example?: string;
}


export function AddCustomToolDialog({ 
  onToolAdded,
  onToolUpdated,
  checkActionCapacity,
  mode = "add",
  existingTool
}: { 
  onToolAdded?: () => void;
  onToolUpdated?: () => void;
  checkActionCapacity?: (actionName: string) => Promise<boolean>;
  mode?: "add" | "edit";
  existingTool?: Tool;
}) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [headers, setHeaders] = useState<KeyValuePair[]>(() => {
    if (mode === "edit" && existingTool) {
      if (!existingTool.headers) return [];
      
      // If headers is already an array of KeyValuePair objects, use it directly
      if (Array.isArray(existingTool.headers) && existingTool.headers.every(h => 'key' in h && 'value' in h)) {
        return existingTool.headers;
      }
      
      // If headers is an array of objects with different structure, convert it
      if (Array.isArray(existingTool.headers)) {
        return existingTool.headers.map((h: any) => ({
          key: `${h.key || ''}`,
          value: `${h.value || ''}`
        }));
      }
      
      // If headers is an object, convert it to an array of KeyValuePair
      return Object.entries(existingTool.headers).map(([key, value]) => ({
        key,
        value: `${value}`
      }));
    }
    return [];
  });

  // Query parameters state for GET method
  const [queryParameters, setQueryParameters] = useState<KeyValuePair[]>(() => {
    if (mode === "edit" && existingTool && existingTool.request_type === "GET" && existingTool.sample_json) {
      try {
        // Parse the sample_json back to query parameters
        const parsedJson = JSON.parse(existingTool.sample_json);
        return Object.entries(parsedJson).map(([key, value]) => ({
          key,
          value: `${value}`,
          description: '' // Initialize with empty description
        }));
      } catch {
        return [];
      }
    }
    return [];
  });

  const [parameters, setParameters] = useState<{
    properties: Record<string, SchemaProperty>;
    required: string[];
  }>(() => {
    if (mode === "edit" && existingTool) {
      return {
        properties: existingTool.parameters?.properties || {},
        required: existingTool.parameters?.required || []
      };
    }
    return {
      properties: {},
      required: []
    };
  });
  const [method, setMethod] = useState<"GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS">(() => {
    if (mode === "edit" && existingTool) {
      return existingTool.request_type as "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
    }
    return "GET";
  });
  const [isAddParameterOpen, setIsAddParameterOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string>("basic-info");
  const [apiTestPassed, setApiTestPassed] = useState(false);
  const [debounceTimeout, setDebounceTimeout] = useState<NodeJS.Timeout | null>(null);
  const [testResponseJson, setTestResponseJson] = useState<any | null>(null);
  const [expectedOutput, setExpectedOutput] = useState<any | null>(() => {
    // Initialize with existing expected_output in edit mode
    if (mode === "edit" && existingTool?.expected_output) {
      return existingTool.expected_output;
    }
    return null;
  });

  // Track the last successful API test state to detect API-impacting changes
  const [lastApiTestState, setLastApiTestState] = useState<{
    endpoint: string;
    method: string;
    headers: string; // JSON stringified for comparison
    queryParameters: string; // JSON stringified for comparison
    sampleJson: string;
  } | null>(null);

  // Use ref to store the debouncedJsonProcessing function reference
  const debouncedJsonProcessingRef = useRef<((value: string) => void) | null>(null);

  // Helper function to remove query parameters from URL while preserving variables
  const removeQueryParameters = useCallback((url: string): string => {
    try {
      // If the URL contains variables in curly braces, handle it manually to avoid encoding
      if (url.includes('{') && url.includes('}')) {
        const questionMarkIndex = url.indexOf('?');
        if (questionMarkIndex !== -1) {
          return url.substring(0, questionMarkIndex);
        }
        return url;
      }
      
      // Create URL object to properly handle the URL
      const urlObj = new URL(url);
      // Return only the origin + pathname (removes query parameters and hash)
      return `${urlObj.origin}${urlObj.pathname}`;
    } catch (error) {
      // If URL is invalid, try to remove query parameters manually
      const questionMarkIndex = url.indexOf('?');
      if (questionMarkIndex !== -1) {
        return url.substring(0, questionMarkIndex);
      }
      return url;
    }
  }, []);

  // Helper function to extract query parameters from URL
  const extractQueryParametersFromUrl = useCallback((url: string): Array<{ key: string; value: string }> => {
    try {
      const urlObj = new URL(url);
      const params: Array<{ key: string; value: string }> = [];
      
      // Extract query parameters from URL
      urlObj.searchParams.forEach((value, key) => {
        params.push({ key, value });
      });
      
      return params;
    } catch (error) {
      // If URL is invalid, try manual parsing
      const questionMarkIndex = url.indexOf('?');
      if (questionMarkIndex === -1) {
        return [];
      }
      
      const queryString = url.substring(questionMarkIndex + 1);
      const params: Array<{ key: string; value: string }> = [];
      
      queryString.split('&').forEach(param => {
        const [key, value] = param.split('=');
        if (key) {
          params.push({ 
            key: decodeURIComponent(key), 
            value: decodeURIComponent(value || '') 
          });
        }
      });
      
      return params;
    }
  }, []);

  // Removed in favor of shared curl parser utilities

  type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

  // Helper function to handle sample JSON changes
  const handleSampleJsonChange = useCallback((value: string) => {
    // Clear existing timeout
    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
    }

    // Set new timeout for debounced processing
    const timeout = setTimeout(() => {
      if (debouncedJsonProcessingRef.current) {
        debouncedJsonProcessingRef.current(value);
      }
    }, 2000); // time delay

    setDebounceTimeout(timeout);
  }, [debounceTimeout]);



  // Helper function to convert only dynamic query parameters to JSON object
  // CORRECT: Only dynamic parameters (isStatic === false) are included in sample JSON
  // Static parameters are excluded as they have fixed value s
  const convertDynamicQueryParamsToJson = useCallback((params: KeyValuePair[]): string => {
    const jsonObject: Record<string, string> = {};
    params.forEach(param => {
      if (param.key.trim() && param.isStatic === false) {
        // Only include dynamic parameters
        jsonObject[param.key.trim()] = '';
      }
    });
    return JSON.stringify(jsonObject, null, 2);
  }, []);

  // Helper function to convert query parameters to schema properties with descriptions
  // FIXED: Only dynamic parameters (isStatic === false) are included in schema generation
  // Static parameters are excluded as they don't require user input
  const convertQueryParamsToSchema = useCallback((params: KeyValuePair[]): Record<string, SchemaProperty> => {
    // Handle empty arrays by returning empty properties
    if (!params || params.length === 0) {
      return {};
    }
    
    const properties: Record<string, SchemaProperty> = {};
    params.forEach(param => {
      if (param.key.trim() && param.isStatic === false) {
        // Only process dynamic parameters (isStatic === false)
        properties[param.key.trim()] = {
          type: 'string',
          description: param.description || `Query parameter: ${param.key}`,
          example: undefined // No example for dynamic parameters
        };
      }
      // Skip static parameters (isStatic !== false) - they should not be in schema
    });
    return properties;
  }, []);



  // Helper function to update nested properties in the schema
  const updateNestedProperty = useCallback((
    properties: Record<string, SchemaProperty>,
    path: string,
    updates: Partial<SchemaProperty>
  ): Record<string, SchemaProperty> => {
    const pathParts = path.split('.');
    
    // If it's a top-level property, update directly
    if (pathParts.length === 1) {
      const targetKey = pathParts[0];
      if (properties[targetKey]) {
        return {
          ...properties,
          [targetKey]: { ...properties[targetKey], ...updates }
        };
      }
      return properties;
    }
    
    // For nested properties, we need to recursively update
    const [firstPart, ...remainingParts] = pathParts;
    
    if (!properties[firstPart]) {
      return properties;
    }
    
    const currentProperty = properties[firstPart];
    
    if (currentProperty.type === 'object' && currentProperty.properties) {
      // Recursively update nested object properties
      const updatedNestedProperties = updateNestedProperty(
        currentProperty.properties,
        remainingParts.join('.'),
        updates
      );
      
      return {
        ...properties,
        [firstPart]: {
          ...currentProperty,
          properties: updatedNestedProperties
        }
      };
    } else if (currentProperty.type === 'array' && currentProperty.items) {
      // Handle array items
      if (remainingParts.length === 1 && remainingParts[0] === 'items') {
        return {
          ...properties,
          [firstPart]: {
            ...currentProperty,
            items: { ...currentProperty.items, ...updates }
          }
        };
      } else if (remainingParts.length > 1 && remainingParts[0] === 'items') {
        // Handle nested properties within array items
        if (currentProperty.items.type === 'object' && currentProperty.items.properties) {
          const updatedItems = updateNestedProperty(
            currentProperty.items.properties,
            remainingParts.slice(1).join('.'),
            updates
          );
          
          return {
            ...properties,
            [firstPart]: {
              ...currentProperty,
              items: {
                ...currentProperty.items,
                properties: updatedItems
              }
            }
          };
        } else {
          // If items don't have properties, update the items directly
          return {
            ...properties,
            [firstPart]: {
              ...currentProperty,
              items: { ...currentProperty.items, ...updates }
            }
          };
        }
      }
    }
    
    return properties;
  }, []);

  // Helper: build schema recursively for any JSON value
  function buildSchemaFromValue(value: any, fieldName: string, isRoot: boolean = false): SchemaProperty {
    if (value === null) {
      return { type: 'string', description: `Field: ${fieldName}` }; // Treat null values as string type by default
    }
    if (Array.isArray(value)) {
      if (value.length > 0) {
        const firstItem = value[0];
        
        // If the array contains arrays, recurse to build the nested array schema
        if (Array.isArray(firstItem)) {
          return {
            type: 'array',
            description: `Array of ${fieldName} items`,
            items: buildSchemaFromValue(firstItem, `${fieldName}Item`, false)
          };
        }
        if (typeof firstItem === 'object' && firstItem !== null) {
          // Compute required keys across all object items
          const requiredAcrossItems = computeRequiredKeysAcrossItems(value);
          return {
            type: 'array',
            description: `Array of ${fieldName} items`,
            items: {
              type: 'object',
              description: `Item in ${fieldName} array`,
              properties: buildObjectProperties(firstItem),
              required: requiredAcrossItems
            }
          };
        }
        return {
          type: 'array',
          description: `Array of ${typeof firstItem} values`,
          items: {
            type: typeof firstItem,
            description: `Item in ${fieldName} array`
          }
        };
      }
      
      // Empty arrays
      return {
        type: 'array',
        description: `Array of ${fieldName} items`,
        items: {
          type: 'string',
          description: `Item in ${fieldName} array`
        }
      };
    }
    if (typeof value === 'object' && value !== null) {
      const properties = buildObjectProperties(value);
      const required = buildRequiredKeys(value);
      
      // Ensure we have valid properties before creating object schema
      if (Object.keys(properties).length === 0) {
        return {
          type: 'object',
          description: `Empty object: ${fieldName}`,
          properties: {},
          required: []
        };
      }
      
      return {
        type: 'object',
        description: `Object: ${fieldName}`,
        properties,
        required
      };
    }
    return {
      type: typeof value,
      description: `Field: ${fieldName}`,
      example: String(value)
    };
  }

  function computeRequiredKeysAcrossItems(items: any[]): string[] {
    const objectItems = items.filter((it) => it && typeof it === 'object' && !Array.isArray(it));
    if (objectItems.length === 0) return [];
    const initialKeys = new Set<string>(Object.keys(objectItems[0]));
    for (let i = 1; i < objectItems.length; i += 1) {
      const current = objectItems[i];
      for (const key of Array.from(initialKeys)) {
        if (!(key in current) || current[key] === null || current[key] === undefined) {
          initialKeys.delete(key);
        }
      }
    }
    return Array.from(initialKeys);
  }

  function buildObjectProperties(obj: any): Record<string, SchemaProperty> {
    const properties: Record<string, SchemaProperty> = {};
    
    // Ensure we have a valid object
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return properties;
    }
    
    Object.entries(obj).forEach(([key, value]) => {
      // Skip any invalid keys
      if (key && typeof key === 'string') {
        properties[key] = buildSchemaFromValue(value, key, false);
      }
    });
    return properties;
  }

  function buildRequiredKeys(obj: any): string[] {
    const required: string[] = [];
    
    // Ensure we have a valid object
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return required;
    }
    
    Object.entries(obj).forEach(([key, value]) => {
      if (key && typeof key === 'string' && value !== null && value !== undefined) {
        required.push(key);
      }
    });
    return required;
  }

  function buildObjectRootSchema(jsonData: any): { properties: Record<string, SchemaProperty>; required: string[] } {
    // Additional validation for deeply nested objects
    const validateAndSanitizeObject = (obj: any): any => {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
        return obj;
      }
      
      const sanitized: any = {};
      Object.entries(obj).forEach(([key, value]) => {
        if (key && typeof key === 'string') {
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            sanitized[key] = validateAndSanitizeObject(value);
          } else {
            sanitized[key] = value;
          }
        }
      });
      return sanitized;
    };
    
    const sanitizedData = validateAndSanitizeObject(jsonData);
    
    return {
      properties: buildObjectProperties(sanitizedData),
      required: buildRequiredKeys(sanitizedData)
    };
  }

  const form = useForm<CustomToolFormData>({
    resolver: zodResolver(customToolSchema),
    defaultValues: mode === "edit" && existingTool ? {
      name: existingTool.name,
      description: existingTool.description,
      endpoint: existingTool.api,
      method: existingTool.request_type as "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS",
      sampleJson: existingTool.sample_json || "",
      headers: Array.isArray(existingTool.headers) ? existingTool.headers : Object.entries(existingTool.headers || {}).map(([key, value]) => ({
        key,
        value: `${value}`
      })),
      parameters: {
        type: "object",
        properties: existingTool.parameters?.properties || {},
        required: existingTool.parameters?.required || []
      }
    } : {
      method: "GET",
      sampleJson: "",
      headers: [],
      parameters: {
        type: "object",
        properties: {},
        required: []
      }
    }
  });

  // Helper function to check if API-impacting changes have been made
  const hasApiImpactingChanges = useCallback(() => {
    // If there's no previous test state, no changes are considered API-impacting
    // This allows submission without requiring an API test initially
    if (!lastApiTestState) {
      return false;
    }
    
    const currentState = {
      endpoint: form.getValues("endpoint") || "",
      method: form.getValues("method") || "GET",
      headers: JSON.stringify(headers),
      queryParameters: JSON.stringify(queryParameters),
      sampleJson: form.getValues("sampleJson") || ""
    };

    // Check if any API-impacting field has changed since the last test
    return (
      currentState.endpoint !== lastApiTestState.endpoint ||
      currentState.method !== lastApiTestState.method ||
      currentState.headers !== lastApiTestState.headers ||
      currentState.queryParameters !== lastApiTestState.queryParameters ||
      currentState.sampleJson !== lastApiTestState.sampleJson
    );
  }, [lastApiTestState, headers, queryParameters, form]);

  // Helper function to check if we have minimum required fields for submission
  const hasMinimumRequiredFields = useCallback(() => {
    const formData = form.getValues();
    return (
      formData.name?.trim() !== "" &&
      formData.description?.trim() !== "" &&
      formData.endpoint?.trim() !== ""
    );
  }, [form]);

  // State to track the current sample JSON for response processing
  const [currentSampleJson, setCurrentSampleJson] = useState<any>(() => {
    // In edit mode, derive sample from expected_output if available
    if (mode === "edit" && existingTool?.expected_output) {
      try {
        // If expected_output has sample data, use it
        if (existingTool.expected_output.sampleData) {
          return existingTool.expected_output.sampleData;
        }
        // Otherwise, try to derive from the schema structure
        return generateSampleFromSchema(existingTool.expected_output);
      } catch {
        return null;
      }
    }
    return null;
  });

  // Helper function to generate a sample response from expected output schema
  const generateSampleFromSchema = useCallback((schema: any): any => {
    if (!schema || typeof schema !== 'object') return null;
    
    // If schema has properties, it's a JSON schema
    if (schema.properties) {
      const sample: any = {};
      Object.entries(schema.properties).forEach(([key, prop]: [string, any]) => {
        if (prop.type === 'string') {
          sample[key] = prop.example || `Sample ${key}`;
        } else if (prop.type === 'number') {
          sample[key] = prop.example ? Number(prop.example) : 123;
        } else if (prop.type === 'boolean') {
          sample[key] = prop.example !== undefined ? Boolean(prop.example) : true;
        } else if (prop.type === 'array') {
          if (prop.items) {
            if (prop.items.type === 'object' && prop.items.properties) {
              sample[key] = [generateSampleFromSchema(prop.items)];
            } else {
              sample[key] = [prop.items.example || `Sample ${key} item`];
            }
          } else {
            sample[key] = [];
          }
        } else if (prop.type === 'object' && prop.properties) {
          sample[key] = generateSampleFromSchema(prop);
        } else {
          sample[key] = prop.example || `Sample ${key}`;
        }
      });
      return sample;
    }
    
    // If schema doesn't have properties but is an object, return it as-is
    // This might be actual sample data stored previously
    return schema;
  }, []);

  // Update sample JSON state when form changes
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "sampleJson") {
        try {
          const sampleJson = value.sampleJson;
          if (sampleJson) {
            setCurrentSampleJson(JSON.parse(sampleJson));
          } else if (mode !== "edit") {
            // Only clear in add mode - keep existing data in edit mode
            setCurrentSampleJson(null);
          }
        } catch {
          if (mode !== "edit") {
            setCurrentSampleJson(null);
          }
        }
      }
    });
    
    return () => subscription.unsubscribe();
  }, [mode]);

  // Helper function to merge existing descriptions with new schema
  const mergeDescriptions = useCallback((newProperties: Record<string, SchemaProperty>, existingProperties: Record<string, SchemaProperty>): Record<string, SchemaProperty> => {
    const merged: Record<string, SchemaProperty> = {};
    
    // Helper function to recursively merge nested properties
    const mergeNested = (newProp: SchemaProperty, existingProp?: SchemaProperty): SchemaProperty => {
      if (!existingProp) return newProp;
      
      const result = { ...newProp };
      
      // Preserve description if it exists in the existing property
      if (existingProp.description && existingProp.description.trim()) {
        result.description = existingProp.description;
      }
      
      // Recursively merge object properties
      if (result.type === 'object' && result.properties && existingProp.type === 'object' && existingProp.properties) {
        const mergedNestedProps: Record<string, SchemaProperty> = {};
        
        // Merge new properties with existing descriptions
        Object.keys(result.properties).forEach(key => {
          if (newProp.properties) {
            mergedNestedProps[key] = mergeNested(newProp.properties[key], existingProp.properties?.[key]);
          }
        });
        
        // Also include any existing properties not in the new schema
        Object.keys(existingProp.properties).forEach(key => {
          if (!mergedNestedProps[key] && existingProp.properties) {
            mergedNestedProps[key] = existingProp.properties[key];
          }
        });
        
        result.properties = mergedNestedProps;
      }
      
      // Handle array items
      if (result.type === 'array' && result.items && existingProp.type === 'array' && existingProp.items) {
        result.items = mergeNested(result.items, existingProp.items);
      }
      
      return result;
    };
    
    // Merge all properties
    Object.keys(newProperties).forEach(key => {
      merged[key] = mergeNested(newProperties[key], existingProperties[key]);
    });
    
    // Also include any existing properties not in the new schema
    Object.keys(existingProperties).forEach(key => {
      if (!merged[key]) {
        merged[key] = existingProperties[key];
      }
    });
    
    return merged;
  }, [mode, existingTool]);

  // Debounced function to handle JSON parsing
  const debouncedJsonProcessing = useCallback((value: string) => {
    if (!value.trim()) {
      setParameters({
        properties: {},
        required: []
      });
      return;
    }

    try {
      const jsonData = JSON.parse(value);
      
      // Check if the root input is an array
      if (Array.isArray(jsonData)) {
        // Handle array input - create a schema with "items" property
        let arrayItemSchema: SchemaProperty;
        
        if (jsonData.length > 0) {
          const firstItem = jsonData[0];
          
          if (typeof firstItem === 'object' && firstItem !== null) {
            // Array of objects - create object schema for items
            const itemProperties: Record<string, SchemaProperty> = {};
            const itemRequired: string[] = [];
            
                         // Helper function to extract properties from an object (including nested objects and arrays)
             const extractItemProperties = (obj: any): Record<string, SchemaProperty> => {
               const properties: Record<string, SchemaProperty> = {};
               
               Object.entries(obj).forEach(([key, value]) => {
                 // Use buildSchemaFromValue with isRoot=false for child properties
                 properties[key] = buildSchemaFromValue(value, key, false);
               });
               
               return properties;
             };
            
            // Extract properties from the first item
            const extractedProperties = extractItemProperties(firstItem);
            
            // Determine required fields by checking if all items have the same structure
            const allItemsHaveSameStructure = jsonData.every(item => {
              if (typeof item !== 'object' || item === null) return false;
              const itemKeys = Object.keys(item);
              const firstItemKeys = Object.keys(firstItem);
              return itemKeys.length === firstItemKeys.length && 
                     itemKeys.every(key => firstItemKeys.includes(key));
            });
            
            if (allItemsHaveSameStructure) {
              // Check which fields are present in all items
              const firstItemKeys = Object.keys(firstItem);
              firstItemKeys.forEach(key => {
                const isRequired = jsonData.every(item => 
                  item && typeof item === 'object' && key in item && item[key] !== null && item[key] !== undefined
                );
                if (isRequired) {
                  itemRequired.push(key);
                }
              });
            }
            
            arrayItemSchema = {
              type: 'object',
              description: 'Array item object',
              properties: extractedProperties,
              required: itemRequired
            };
          } else {
            // Array of primitives
            arrayItemSchema = {
              type: typeof firstItem,
              description: 'Array item',
              example: String(firstItem)
            };
          }
        } else {
          // Empty array - create a generic object schema
          arrayItemSchema = {
            type: 'object',
            description: 'Array item object',
            properties: {},
            required: []
          };
        }
        
        // Create the final schema with items property
        const finalSchema = {
          properties: {
            items: {
              type: 'array',
              description: 'Array of items',
              items: arrayItemSchema
            }
          },
          required: []
        };
        
        setParameters(finalSchema);
      } else {
        // Handle non-array input - use custom builder for objects/primitives
        if (typeof jsonData === 'object' && jsonData !== null) {
          const { properties, required } = buildObjectRootSchema(jsonData);
          
          // In edit mode, merge with existing descriptions
          if (mode === "edit" && existingTool) {
            const existingProperties = existingTool.parameters?.properties || {};
            const mergedProperties = mergeDescriptions(properties, existingProperties);
            setParameters({ properties: mergedProperties, required });
          } else {
            setParameters({ properties, required });
          }
        } else {
          setParameters({ properties: {}, required: [] });
        }
      }
    } catch (error) {
      console.error('Error parsing JSON:', error);
      setParameters({
        properties: {},
        required: []
      });
    }
  }, [mode, existingTool]);

  // Store the debouncedJsonProcessing function in the ref
  useEffect(() => {
    debouncedJsonProcessingRef.current = debouncedJsonProcessing;
  }, [debouncedJsonProcessing]);

  // Pre-populate form when in edit mode
  useEffect(() => {
    if (mode === "edit" && existingTool) {
      // For GET method, extract base URL and query parameters
      let endpoint = existingTool.api;
      let queryParams: KeyValuePair[] = [];
      
      if (existingTool.request_type === "GET") {
        // Extract static query parameters from the saved URL
        const staticParams = extractQueryParametersFromUrl(existingTool.api);
        
        // Extract dynamic query parameters from sample_json
        let dynamicParams: KeyValuePair[] = [];
        if (existingTool.sample_json) {
          try {
            const parsedJson = JSON.parse(existingTool.sample_json);
            dynamicParams = Object.entries(parsedJson).map(([key, value]) => ({
              key,
              value: `${value}`,
              description: existingTool.parameters?.properties?.[key]?.description || '',
              isStatic: false
            }));
          } catch (error) {
            console.error('Error parsing sample_json:', error);
          }
        }
        
        // Combine static and dynamic parameters
        queryParams = [
          ...staticParams.map(param => ({
            key: param.key,
            value: param.value,
            description: existingTool.parameters?.properties?.[param.key]?.description || '',
            isStatic: true
          })),
          ...dynamicParams
        ];
        
        // Remove query parameters from endpoint to show only base URL
        endpoint = removeQueryParameters(existingTool.api);
      }
      
      form.reset({
        name: existingTool.name,
        description: existingTool.description,
        endpoint: endpoint,
        method: existingTool.request_type as "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS",
        sampleJson: existingTool.sample_json || "",
        headers: Array.isArray(existingTool.headers) ? existingTool.headers : Object.entries(existingTool.headers || {}).map(([key, value]) => ({
          key,
          value: `${value}`
        })),
        parameters: {
          type: "object",
          properties: existingTool.parameters?.properties || {},
          required: existingTool.parameters?.required || []
        }
      });
      
      setHeaders(Array.isArray(existingTool.headers) ? existingTool.headers : Object.entries(existingTool.headers || {}).map(([key, value]) => ({
        key,
        value: `${value}`
      })));
      
      // Ensure parameters are set with existing descriptions preserved
      const existingParameters = {
        properties: existingTool.parameters?.properties || {},
        required: existingTool.parameters?.required || []
      };
      setParameters(existingParameters);
      
      setMethod(existingTool.request_type as "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS");
      
      // Set expected output if available
      if (existingTool.expected_output) {
        setExpectedOutput(existingTool.expected_output);
      }
      
      // Set query parameters for GET method
      if (existingTool.request_type === "GET") {
        setQueryParameters(queryParams);
      } else {
        // For non-GET methods in edit mode, don't regenerate schema from sample JSON
        // This preserves the existing descriptions and other manually edited properties
        // The parameters are already set from existingTool.parameters in the initial state
      }

      // Initialize lastApiTestState if the tool has a successful test response
      if (existingTool.test_response) {
        try {
          const testResponse = typeof existingTool.test_response === 'string' 
            ? JSON.parse(existingTool.test_response)
            : existingTool.test_response;
          
          // If there's a successful test response, assume the API test passed
          if (testResponse && (testResponse.statusCode >= 200 && testResponse.statusCode < 300)) {
            setApiTestPassed(true);
            setLastApiTestState({
              endpoint: endpoint,
              method: existingTool.request_type,
              headers: JSON.stringify(Array.isArray(existingTool.headers) ? existingTool.headers : Object.entries(existingTool.headers || {}).map(([key, value]) => ({ key, value: `${value}` }))),
              queryParameters: JSON.stringify(queryParams),
              sampleJson: existingTool.sample_json || ""
            });
          }
        } catch (error) {
          console.error('Error parsing existing test response:', error);
        }
      }
    }
  }, [mode, existingTool]);

  // Sync form state with local state - using stable refs and batched updates to prevent loops
  const lastParametersRef = useRef(parameters);
  const lastHeadersRef = useRef(headers);
  const formUpdateTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  useEffect(() => {
    // Debounce form updates to prevent rapid successive calls
    if (formUpdateTimeoutRef.current) {
      clearTimeout(formUpdateTimeoutRef.current);
    }
    
    formUpdateTimeoutRef.current = setTimeout(() => {
      // Only update form if parameters actually changed (deep comparison for objects)
      if (JSON.stringify(lastParametersRef.current) !== JSON.stringify(parameters)) {
        form.setValue('parameters', {
          type: "object",
          properties: parameters.properties,
          required: parameters.required
        }, { shouldValidate: false, shouldDirty: false, shouldTouch: false });
        lastParametersRef.current = parameters;
      }
    }, 100); // Short delay to batch updates
  }, [parameters]);

  useEffect(() => {
    // Only update form if headers actually changed
    if (JSON.stringify(lastHeadersRef.current) !== JSON.stringify(headers)) {
      form.setValue('headers', headers, { shouldValidate: false, shouldDirty: false, shouldTouch: false });
      lastHeadersRef.current = headers;
    }
  }, [headers]);

  // Reset API test status only when API-impacting changes are made
  useEffect(() => {
    if (hasApiImpactingChanges()) {
      setApiTestPassed(false);
    }
  }, [form.watch("endpoint"), form.watch("method"), headers, queryParameters, form.watch("sampleJson"), hasApiImpactingChanges]);

  // Handle query parameters changes for GET method - FIXED to prevent infinite loops
  useEffect(() => {
    if (method === "GET") {
      if (queryParameters.length === 0) {
        // Clear schema when no query parameters exist
        setParameters({
          properties: {},
          required: []
        });
        // Note: Removed form.setValue to prevent loops, form will be updated via the sync effect
      } else {
        // Convert query parameters to schema properties with descriptions
        const schemaProperties = convertQueryParamsToSchema(queryParameters);
        if (Object.keys(schemaProperties).length > 0) {
          setParameters({
            properties: schemaProperties,
            required: []
          });
          // Note: Removed form.setValue to prevent loops, form will be updated via the sync effect
        }
      }
    }
  }, [queryParameters, method]);

  // Handle method changes - using form watch without calling setValue in the same effect to prevent loops
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "method" && value.method && value.method !== method) {
        const currentMethod = value.method;
        setMethod(currentMethod);
        
        // Clear schema when switching methods
        setParameters({
          properties: {},
          required: []
        });
        
        // Clear query parameters when switching from GET to other methods
        if (method === "GET" && currentMethod !== "GET") {
          setQueryParameters([]);
        }
        
        // Note: Removed form.setValue calls to prevent infinite loops
        // The form updates will be handled by other effects or the user interface
      }
    });
    
    return () => subscription.unsubscribe();
  }, [method]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeout) {
        clearTimeout(debounceTimeout);
      }
      if (formUpdateTimeoutRef.current) {
        clearTimeout(formUpdateTimeoutRef.current);
      }
    };
  }, []);

  const onSubmit = async (data: CustomToolFormData) => {
    // Prevent multiple submissions
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    console.log("Form submission started with data:", data);
    
    try {
      // Ensure parameters are properly set in the form data
      const formData = {
        ...data,
        parameters: {
          type: "object",
          properties: parameters.properties,
          required: parameters.required
        },
        headers: headers
      };

      console.log("Form data with parameters:", formData);

      // Process the parameters to move required fields to parent objects
      const processParameters = (properties: Record<string, SchemaProperty>, parentRequired: string[] = []) => {
        const processedProperties: Record<string, SchemaProperty> = {};
        const required: string[] = [];

        Object.entries(properties).forEach(([key, value]) => {
          if (value.type === 'object' && value.properties) {
            // Recursively process nested objects
            const { properties: nestedProperties, required: nestedRequired } = processParameters(value.properties);
            processedProperties[key] = {
              ...value,
              properties: nestedProperties,
              required: nestedRequired
            };
          } else {
            // For non-object properties, check if they are required
            const { required: fieldRequired, ...rest } = value;
            processedProperties[key] = rest;
            
            // If the field has a required array, add the field name to the parent's required array
            if (fieldRequired && Array.isArray(fieldRequired) && fieldRequired.includes(key)) {
              required.push(key);
            }
          }
        });

        // Combine parent required fields with any new required fields
        const combinedRequired = parentRequired.concat(required.filter(r => !parentRequired.includes(r)));
        return { 
          properties: processedProperties, 
          required: combinedRequired
        };
      };

      const { properties, required } = processParameters(parameters.properties, parameters.required);

      // Determine the sample JSON based on method
      let sampleJsonData = form.getValues("sampleJson") || null;
      if (method === "GET") {
        if (queryParameters.length > 0) {
          // For GET method, use only dynamic query parameters converted to JSON
          sampleJsonData = convertDynamicQueryParamsToJson(queryParameters);
        } else {
          // For GET method with no query parameters, clear the sample JSON
          sampleJsonData = null;
        }
      }

      // For GET method, ensure parameters include descriptions from query parameters
      let finalProperties = properties;
      let finalRequired = required;
      
      if (method === "GET") {
        if (queryParameters.length > 0) {
          // Merge query parameter descriptions with existing properties
          const queryParamProperties = convertQueryParamsToSchema(queryParameters);
          finalProperties = { ...finalProperties, ...queryParamProperties };
        } else {
          // For GET method with no query parameters, use empty properties
          finalProperties = {};
          finalRequired = [];
        }
      }

      // Build the final URL with static query parameters only (for GET method)
      let finalEndpoint = formData.endpoint;
      if (method === "GET" && queryParameters.length > 0) {
        finalEndpoint = buildUrlWithStaticParams(formData.endpoint, queryParameters);
      }

      const formattedData = {
        ...formData,
        endpoint: finalEndpoint,
        headers: Object.fromEntries(headers.map(h => [h.key, h.value])),
        parameters: {
          type: "object",
          properties: finalProperties,
          required: finalRequired
        }
      };

      console.log("Formatted data for submission:", formattedData);

      const supabase = createClient();

      if (mode === "edit" && existingTool) {
        // Update existing tool
        console.log("About to update tool with expectedOutput:", expectedOutput);
        
        const { data: updateData, error } = await supabase
          .from('custom_integration_tool')
          .update({
            request_type: formattedData.method,
            name: formattedData.name,
            description: formattedData.description,
            api: formattedData.endpoint,
            parameters: formattedData.parameters,
            headers: formattedData.headers,
            sample_json: sampleJsonData,
            expected_output: expectedOutput,
          })
          .eq('id', existingTool.id)
          .select();

        if (error) {
          console.error("Supabase error:", error);
          throw error;
        }

        console.log("Tool updated successfully:", updateData);

        toast({
          title: "Success",
          description: "Custom tool has been updated successfully.",
        });
        
        // Reset form and state
        form.reset();
        setHeaders([]);
        setQueryParameters([]);
        setParameters({
          properties: {},
          required: []
        });
        setExpectedOutput(null);
        setTestResponseJson(null);

        // Close dialog and trigger refresh
        setIsOpen(false);
        onToolUpdated?.();
      } else {
        // Create new tool
        // Get the current user
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          throw new Error("User not authenticated");
        }

        // Get user's organization
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('organization_id')
          .eq('id', user.id)
          .single();

        if (userError || !userData) {
          throw new Error("Failed to fetch user organization");
        }
        
        const currentUrl = window.location.href;
        const match = currentUrl.match(/\/agents\/([^/]+)\/integrations/)
        const agentId = match ? match[1] : null;

        if (!agentId) {
          throw new Error("Could not determine agent ID from URL");
        }

        // Get integration ID for the agent
        const { data: integrationData, error: integrationError } = await supabase
          .from('integration')
          .select('id')
          .eq('agent_id', agentId)
          .eq('type', 'custom')
          .single();

        if (integrationError || !integrationData) {
          throw new Error("Failed to fetch integration. Please create a tool set first.");
        }

        // Check if the input was an array
        const isArrayInput = parameters.properties.items?.type === 'array';

        // Check if we need to disable the tool due to capacity limits
        let shouldDisableTool = false;
        if (checkActionCapacity) {
          const hasCapacity = await checkActionCapacity(data.name);
          if (!hasCapacity) {
            shouldDisableTool = true;
          }
        }

        console.log("Inserting tool with data:", {
          request_type: formattedData.method,
          name: formattedData.name,
          description: formattedData.description,
          api: formattedData.endpoint,
          type: 'function',
          parameters: formattedData.parameters,
          headers: formattedData.headers,
          sample_json: form.getValues("sampleJson") || null,
          user_id: user.id,
          custom_integration_id: integrationData.id,
          organization_id: userData.organization_id,
          is_active: !shouldDisableTool, // Set initial status based on capacity
          metadata: isArrayInput ? { arrayWrap: true } : {}
        });

        console.log("About to insert tool with expectedOutput:", expectedOutput);
        
        const {data: insertData, error } = await supabase.from('custom_integration_tool').insert({
          request_type: formattedData.method,
          name: formattedData.name,
          description: formattedData.description,
          api: formattedData.endpoint,
          type: 'function',
          parameters: formattedData.parameters,
          headers: formattedData.headers,
          sample_json: sampleJsonData,
          expected_output: expectedOutput,
          user_id: user.id,
          custom_integration_id: integrationData.id,
          organization_id: userData.organization_id,
          is_active: !shouldDisableTool, // Set initial status based on capacity
          metadata: isArrayInput ? { arrayWrap: true } : {}
        });

        if (error) {
          console.error("Supabase error:", error);
          throw error;
        }

        console.log("Tool inserted successfully:", insertData);

        toast({
          title: "Success",
          description: shouldDisableTool 
            ? "Custom tool has been added successfully but is disabled due to action limits. Enable it to use the tool."
            : "Custom tool has been added successfully.",
        });
        
        // Reset form and state
        form.reset();
        setHeaders([]);
        setQueryParameters([]);
        setParameters({
          properties: {},
          required: []
        });
        setExpectedOutput(null);
        setTestResponseJson(null);

        // Close dialog and trigger refresh
        setIsOpen(false);
        onToolAdded?.();
      }
    } catch (error) {
      console.error("Error adding custom tool:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add custom tool. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddParameter = (param: {
    name: string;
    type: string;
    description: string;
    enum?: string[];
    required: boolean;
  }) => {
    setParameters(prev => ({
      properties: {
        ...prev.properties,
        [param.name]: {
          type: param.type,
          description: param.description,
          ...(param.enum && { enum: param.enum })
        }
      },
      required: param.required 
        ? [...prev.required, param.name]
        : prev.required
    }));
  };

  const handleRemoveParameter = (paramName: string) => {
    setParameters(prev => {
      const newProperties = { ...prev.properties };
      delete newProperties[paramName];
      return {
        properties: newProperties,
        required: prev.required.filter(name => name !== paramName)
      };
    });
  };

  const handleAddPair = (setter: React.Dispatch<React.SetStateAction<KeyValuePair[]>>) => {
    setter(prev => {
      const newParams = [...prev, { key: '', value: '', description: '', isStatic: true }];
      
      // If this is for query parameters and we're in GET method, trigger schema regeneration
      if (setter === setQueryParameters && form.watch("method") === "GET") {
        // The useEffect will handle the schema regeneration automatically
        // since it depends on queryParameters
      }
      
      return newParams;
    });
  };

  const handleRemovePair = (
    index: number,
    setter: React.Dispatch<React.SetStateAction<KeyValuePair[]>>
  ) => {
    setter(prev => {
      const newParams = prev.filter((_, i) => i !== index);
      
      // If this is for query parameters and we're in GET method, trigger schema regeneration
      if (setter === setQueryParameters && form.watch("method") === "GET") {
        // The useEffect will handle the schema regeneration automatically
        // since it depends on queryParameters
      }
      
      return newParams;
    });
  };

  const handlePairChange = (
    index: number,
    field: 'key' | 'value' | 'description' | 'isStatic',
    value: string | boolean,
    setter: React.Dispatch<React.SetStateAction<KeyValuePair[]>>
  ) => {
    setter(prev => prev.map((pair, i) => 
      i === index ? { ...pair, [field]: value } : pair
    ));
  };

  // Helper function to build URL with static query parameters only
  const buildUrlWithStaticParams = (baseUrl: string, queryParameters: KeyValuePair[]): string => {
    try {
      // Start with the base URL
      const urlObj = new URL(baseUrl);
      
      // Filter only static query parameters
      const staticParams = queryParameters.filter(param => 
        param.key.trim() && param.isStatic !== false && param.value.trim()
      );
      
      if (staticParams.length === 0) {
        // No static parameters, return base URL
        return `${urlObj.origin}${urlObj.pathname}`;
      }
      
      // Build query string with static parameters only
      const queryString = staticParams
        .map(param => `${encodeURIComponent(param.key.trim())}=${encodeURIComponent(param.value.trim())}`)
        .join('&');
      
      return `${urlObj.origin}${urlObj.pathname}?${queryString}`;
    } catch (error) {
      // If URL is invalid, try manual approach
      const questionMarkIndex = baseUrl.indexOf('?');
      const baseUrlOnly = questionMarkIndex !== -1 ? baseUrl.substring(0, questionMarkIndex) : baseUrl;
      
      // Filter only static query parameters
      const staticParams = queryParameters.filter(param => 
        param.key.trim() && param.isStatic !== false && param.value.trim()
      );
      
      if (staticParams.length === 0) {
        return baseUrlOnly;
      }
      
      // Build query string with static parameters only
      const queryString = staticParams
        .map(param => `${encodeURIComponent(param.key.trim())}=${encodeURIComponent(param.value.trim())}`)
        .join('&');
      
      return `${baseUrlOnly}?${queryString}`;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {mode === "add" ? (
        <DialogTrigger asChild>
          <Button className="flex items-center gap-2 bg-black text-white hover:bg-gray-800">
            <Plus className="h-4 w-4" />
            Add Custom Tool
          </Button>
        </DialogTrigger>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-gray-100"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsOpen(true);
          }}
        >
          <Pencil className="h-4 w-4" />
        </Button>
      )}
      <DialogContent 
      // className="!w-[90vw] !h-[90vh] !max-w-none !max-h-none m-x-auto rounded-lg overflow-y-auto"
      className="!w-[90vw] !h-[90vh] !max-w-none !max-h-none m-auto rounded-lg overflow-y-auto flex flex-col"
      // className="max-w-5xl !h-[90vh] !max-h-none m-auto rounded-lg overflow-y-auto"
       style={{scrollbarWidth: 'none'}}>
        <TooltipProvider>
        <DialogHeader className=" py-4 border-b">
          <DialogTitle>{mode === "edit" ? "Edit Custom Tool" : "Add Custom Tool"}</DialogTitle>
          <DialogDescription>
            {mode === "edit" 
              ? "Update the tool's information below."
              : "Create a new custom tool by providing the required information below."
            }
          </DialogDescription>
          
          {/* Step Indicator */}
          <div className="flex items-center justify-center mt-4 mb-2">
            <div className="flex items-center space-x-2">
              {(() => {
                const currentMethod = form.watch("method");
                const steps = [
                  { id: "basic-info", label: "Basic Info", icon: Info },
                  ...(currentMethod === "GET" 
                    ? [{ id: "query-parameters", label: "Query Params", icon: Search }]
                    : [{ id: "schema-generation", label: "Schema", icon: Zap }]
                  ),
                  { id: "headers", label: "Headers", icon: Settings },
                  { id: "api-testing", label: "Testing", icon: Play },
                  { id: "response-processing", label: "Processing", icon: Zap }
                ];
                
                return steps.map((step, index) => {
                  const Icon = step.icon;
                  const isActive = openAccordion === step.id;
                  const isCompleted = ["basic-info", "schema-generation", "query-parameters", "headers"].includes(step.id);
                  
                  return (
                    <div key={step.id} className="flex items-center">
                      <div 
                        className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium cursor-pointer transition-all ${
                          isActive 
                            ? 'bg-black text-white' 
                            : isCompleted 
                              ? 'bg-gray-200 text-gray-700' 
                              : 'bg-gray-100 text-gray-400'
                        }`}
                        onClick={() => setOpenAccordion(step.id)}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      {index < steps.length - 1 && (
                        <div className={`w-8 h-0.5 mx-1 ${
                          isCompleted ? 'bg-gray-300' : 'bg-gray-200'
                        }`} />
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </DialogHeader>
        {/* <div className="max-w-5xl mx-auto"> */}
        <div className="flex-1">
        <FormProvider {...form}>
          {/* <div className="max-w-7xl w-[90vw] mx-auto"> */}
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 px-6 py-4" onKeyDown={(e) => {
            // Prevent form submission when Enter is pressed in the API testing section
            if (e.key === 'Enter' && openAccordion === 'api-testing') {
              e.preventDefault();
              e.stopPropagation();
            }
          }}>
            {/* Basic Information Accordion */}
            <Accordion type="single" collapsible value={openAccordion} onValueChange={setOpenAccordion}>
              <AccordionItem value="basic-info" className="border rounded-lg mb-2">
                <AccordionTrigger className="text-lg font-semibold px-4 py-3 hover:bg-gray-50 rounded-t-lg data-[state=open]:rounded-t-lg data-[state=closed]:rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <Info className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">Basic Information</div>
                      <div className="text-sm text-gray-500 font-normal">Tool name, description, and endpoint</div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tool Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter tool name (will be converted to snake_case)" 
                              {...field}
                              onChange={(e) => {
                                const value = e.target.value.toLowerCase().replace(/\s+/g, '_');
                                field.onChange(value);
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center gap-2">
                          <FormLabel>Description</FormLabel>
                          <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4" />
                            </TooltipTrigger>
                            <TooltipContent side="right">
                              <ol className="list-decimal list-inside">
                                <li>
                                Add a short description of what what this tool does.
                                </li>
                                <li>
                                If the execution of this tool depends on another tool mention that.
                                </li>
                              </ol>
                            </TooltipContent>
                          </Tooltip>
                          </TooltipProvider>
                          </div>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe what your tool does"
                              className="resize-y"
                              
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="endpoint"
                        render={({ field }) => (
                          <FormItem>
                            <div className="flex items-center gap-2">
                              <FormLabel>API Endpoint</FormLabel>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Info className="h-4 w-4" />
                                  </TooltipTrigger>
                                  <TooltipContent side="right">
                                    <p>Use {"{VARIABLE_NAME}"} for dynamic URL parameters</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                            <FormControl>
                              <Input 
                                placeholder="https://api.example.com/v1/endpoint/{USER_ID}" 
                                {...field}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  const currentMethod = form.watch("method");
                                  
                                  // Only remove query parameters for GET method if it's a complete URL with query params
                                  if (currentMethod === "GET" && value.includes('?')) {
                                    const cleanUrl = removeQueryParameters(value);
                                    field.onChange(cleanUrl);
                                  } else {
                                    // For POST and other methods, or incomplete URLs, preserve the URL as-is
                                    field.onChange(value);
                                  }
                                }}
                                onPaste={(e) => {
                                  // Handle paste events to clean URLs immediately
                                  e.preventDefault();
                                  const pastedText = e.clipboardData.getData('text');
                                  // If user pasted a curl command, parse and autofill the form
                                  if (pastedText.trim().toLowerCase().startsWith('curl')) {
                                    const parsed = parseCurlCommand(pastedText);
                                    if (parsed.url) {
                                      // Set method
                                      const parsedMethod = parsed.method;
                                      form.setValue('method', parsedMethod);
                                      setMethod(parsedMethod);

                                      // Endpoint and query params
                                      if (parsed.url.includes('?')) {
                                        try {
                                          const base = removeQueryParameters(parsed.url);
                                          field.onChange(base);
                                        } catch {
                                          field.onChange(parsed.url);
                                        }
                                      } else {
                                        field.onChange(parsed.url);
                                      }

                                      if (parsedMethod === 'GET') {
                                        const params = extractQueryParametersFromUrl(parsed.url);
                                        setQueryParameters(params.map(p => ({ key: p.key, value: p.value, description: '', isStatic: true })));
                                      } else {
                                        setQueryParameters([]);
                                      }
                                    }

                                    // Headers
                                    if (parsed.headers && parsed.headers.length > 0) {
                                      setHeaders(parsed.headers.map(h => ({ key: h.key, value: h.value })));
                                    }

                                    // Body -> Sample JSON for non-GET when JSON
                                    if (parsed.method !== 'GET' && isJsonString(parsed.body)) {
                                      const pretty = JSON.stringify(JSON.parse(parsed.body as string), null, 2);
                                      form.setValue('sampleJson', pretty);
                                      handleSampleJsonChange(pretty);
                                    } else if (parsed.method !== 'GET') {
                                      // Clear sample JSON if not valid JSON
                                      form.setValue('sampleJson', '');
                                    }

                                    // Move user to the next relevant step
                                    setOpenAccordion(parsed.method === 'GET' ? 'query-parameters' : 'schema-generation');
                                    return;
                                  }
                                  const currentMethod = form.watch("method");
                                  
                                  // Only remove query parameters for GET method if it has query params
                                  if (currentMethod === "GET" && pastedText.includes('?')) {
                                    const cleanUrl = removeQueryParameters(pastedText);
                                    field.onChange(cleanUrl);
                                  } else {
                                    // For POST and other methods, or URLs without query params, preserve the URL as-is
                                    field.onChange(pastedText);
                                  }
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                            <VariableDisplay 
                              pairs={[{ key: 'endpoint', value: field.value || '', description: '' }]}
                              sectionName="URL Variables"
                            />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="method"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Method</FormLabel>
                            <Select 
                              onValueChange={(value: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS") => {
                                field.onChange(value);
                                setMethod(value);
                              }} 
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select method" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="GET">GET</SelectItem>
                                <SelectItem value="POST">POST</SelectItem>
                                <SelectItem value="PUT">PUT</SelectItem>
                                <SelectItem value="PATCH">PATCH</SelectItem>
                                <SelectItem value="DELETE">DELETE</SelectItem>
                                <SelectItem value="HEAD">HEAD</SelectItem>
                                <SelectItem value="OPTIONS">OPTIONS</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Schema Generation Accordion - Only show for non-GET methods */}
              {method !== "GET" && (
                <AccordionItem value="schema-generation" className="border rounded-lg mb-2">
                  <AccordionTrigger className="text-lg font-semibold px-4 py-3 hover:bg-gray-50 rounded-t-lg data-[state=open]:rounded-t-lg data-[state=closed]:rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Zap className="h-5 w-5 text-purple-600" />
                      </div>
                      <div className="text-left">
                        <div className="font-semibold">Schema Generation</div>
                        <div className="text-sm text-gray-500 font-normal">Generate parameter schema from JSON</div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4">
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="sampleJson"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Sample JSON</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Paste your sample JSON here to generate the schema"
                                className="resize-none h-32 font-mono"
                                {...field}
                                onChange={(e) => {
                                  field.onChange(e);
                                  handleSampleJsonChange(e.target.value);
                                }}
                              />
                            </FormControl>
                            <FormDescription>
                              Paste a sample JSON response to automatically generate the parameter schema
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormItem>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <FormLabel>Generated Schema</FormLabel>
                            {Object.keys(parameters.properties).length > 0 && (
                              <div className="text-sm text-gray-500">
                                {Object.keys(parameters.properties).length} field{Object.keys(parameters.properties).length !== 1 ? 's' : ''} generated
                              </div>
                            )}
                          </div>
                          
                          {Object.keys(parameters.properties).length === 0 ? (
                            <div className="text-center py-12 border border-dashed border-gray-300 rounded-lg bg-gray-50">
                              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center mx-auto mb-4">
                                <Zap className="h-6 w-6 text-gray-400" />
                              </div>
                              <div className="text-gray-500 mb-2">No schema generated yet</div>
                              <div className="text-sm text-gray-400">
                                Paste a sample JSON response to generate the schema
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {Object.entries(parameters.properties).map(([fieldName, fieldSchema]) => {
                                const renderSchemaField = (
                                  name: string,
                                  schema: SchemaProperty,
                                  parentPath: string = '',
                                  isRequired: boolean = false
                                ) => {
                                  // Extract the actual field name from the full path
                                  const actualFieldName = name.includes('.') ? name.split('.').pop()! : name;
                                  // Extract the parent path by removing the last part
                                  const actualParentPath = name.includes('.') ? name.split('.').slice(0, -1).join('.') : '';
                                  
                                  // Determine if this is a top-level field
                                  // A field is top-level if it has no dots (like 'glossary')
                                  const isTopLevel = !name.includes('.');
                                  
                                  // Construct the full path correctly for nested objects
                                  const fullPath = parentPath ? `${parentPath}.${name}` : name;
                                  
                                  // Helper function to check if a field is required in nested objects
                                  const checkIfRequired = (fieldName: string, path: string, properties: Record<string, SchemaProperty>): boolean => {
                                    if (isTopLevel) {
                                      // Top-level field - use the original name
                                      return parameters.required.includes(name);
                                    }
                                    
                                    // For nested fields, find the parent object
                                    const pathParts = path.split('.');
                                    let currentLevel = properties;
                                    
                                    // Navigate to the parent level
                                    for (let i = 0; i < pathParts.length - 1; i++) {
                                      const part = pathParts[i];
                                      if (currentLevel[part] && currentLevel[part].properties) {
                                        currentLevel = currentLevel[part].properties!;
                                      } else {
                                        return false;
                                      }
                                    }
                                    
                                    // Get the immediate parent object
                                    const parentKey = pathParts[pathParts.length - 1];
                                    const parentObject = currentLevel[parentKey];
                                    
                                    return parentObject?.required?.includes(fieldName) || false;
                                  };
                                  
                                  const actualIsRequired = checkIfRequired(actualFieldName, actualParentPath, parameters.properties);
                                  const isNested = schema.type === 'object' && schema.properties && Object.keys(schema.properties).length > 0;
                                  const isArray = schema.type === 'array';
                                  
                                  // Debug logging for array fields
                                  // if (isArray) {
                                  //   console.log('Array field:', actualFieldName, 'parentPath:', actualParentPath, 'isRequired:', actualIsRequired);
                                  // }
                                  
                                  return (
                                    <div key={fullPath} className={`border border-gray-200 rounded-lg ${parentPath ? 'ml-2 md:ml-4' : ''}`}>
                                      <div className="p-3">
                                        <div className="flex items-start justify-between">
                                          <div className="flex-1 space-y-3 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                              {parentPath && (
                                                <div className="flex items-center gap-1 text-xs text-gray-500 flex-shrink-0">
                                                  <span className="font-mono truncate max-w-20">{parentPath}</span>
                                                  <span>→</span>
                                                </div>
                                              )}
                                              <div className="font-medium text-gray-900 truncate break-words">{isTopLevel ? name : actualFieldName}</div>
                                              <div className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full flex-shrink-0">
                                                {schema.type}
                                              </div>
                                              {actualIsRequired && (
                                                <div className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full flex-shrink-0">
                                                  Required
                                                </div>
                                              )}
                                            </div>
                                            
                                            <div className="space-y-2">
                                              <div>
                                                <label className="text-sm font-medium text-gray-700">Description</label>
                                                <input
                                                  type="text"
                                                  className="mt-1 w-full px-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                                  placeholder="Describe this field for AI agents..."
                                                  value={schema.description || ''}
                                                  onChange={(e) => {
                                                    // Use the helper function to update nested properties
                                                    const updatedProperties = updateNestedProperty(
                                                      parameters.properties,
                                                      fullPath,
                                                      { description: e.target.value }
                                                    );
                                                    setParameters({
                                                      ...parameters,
                                                      properties: updatedProperties
                                                    });
                                                  }}
                                                />
                                              </div>
                                              
                                              {schema.example && (
                                                <div>
                                                  <label className="text-sm font-medium text-gray-700">Example Value</label>
                                                  <div className="mt-1 px-2 py-1 bg-gray-50 border border-gray-200 rounded-md text-sm font-mono text-gray-600">
                                                    {schema.example}
                                                  </div>
                                                </div>
                                              )}
                                              
                                              {schema.enum && schema.enum.length > 0 && (
                                                <div>
                                                  <label className="text-sm font-medium text-gray-700">Enum Values</label>
                                                  <div className="mt-1 flex flex-wrap gap-1">
                                                    {schema.enum.map((value, index) => (
                                                      <span
                                                        key={index}
                                                        className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded"
                                                      >
                                                        {value}
                                                      </span>
                                                    ))}
                                                  </div>
                                                </div>
                                              )}
                                              
                                              {isArray && schema.items && (
                                                <div>
                                                  <label className="text-sm font-medium text-gray-700">Array Items</label>
                                                  <div className="mt-2 p-2 bg-gray-50 rounded border">
                                                    {schema.items.type === 'object' && schema.items.properties ? (
                                                      <div className="space-y-2">
                                                        <div className="text-xs text-gray-600 mb-2">Object properties in array:</div>
                                                        {Object.entries(schema.items.properties).map(([itemPropName, itemPropSchema]) => 
                                                          renderSchemaField(
                                                            itemPropName,
                                                            itemPropSchema,
                                                            `${fullPath}.items`,
                                                            schema.items?.required?.includes(itemPropName) || false
                                                          )
                                                        )}
                                                      </div>
                                                    ) : (
                                                      renderSchemaField('items', schema.items, fullPath, false)
                                                    )}
                                                  </div>
                                                </div>
                                              )}
                                              
                                              {schema.type === 'object' && (
                                                <div>
                                                  <label className="text-sm font-medium text-gray-700">Properties</label>
                                                  <div className="mt-2 space-y-2">
                                                    {schema.properties && Object.keys(schema.properties).length > 0 ? (
                                                      Object.entries(schema.properties).map(([propName, propSchema]) => 
                                                        renderSchemaField(
                                                          propName,
                                                          propSchema,
                                                          fullPath,
                                                          schema.required?.includes(propName) || false
                                                        )
                                                      )
                                                    ) : (
                                                      <div className="text-sm text-gray-500 italic p-2 bg-gray-50 rounded border">
                                                        Empty object - no properties detected
                                                      </div>
                                                    )}
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                          
                                          <div className="flex items-center gap-2 ml-4">
                                            <label className="flex items-center gap-2 text-sm">
                                              <input
                                                type="checkbox"
                                                className="h-4 w-4 text-black focus:ring-black focus:ring-2 focus:ring-offset-2 border-gray-300 rounded checked:bg-black checked:border-black"
                                                style={{ accentColor: 'black' }}
                                                checked={actualIsRequired}
                                                onChange={(e) => {
                                                  // For top-level fields, update the parent required array
                                                  if (isTopLevel) {
                                                    const newRequired = e.target.checked
                                                      ? [...parameters.required, name]
                                                      : parameters.required.filter(r => r !== name);
                                                    
                                                    setParameters({
                                                      ...parameters,
                                                      required: newRequired
                                                    });
                                                  } else {
                                                    // For nested fields, find the parent object and update its required array
                                                    const pathParts = actualParentPath.split('.');
                                                    const newProperties = { ...parameters.properties };
                                                    
                                                    // Navigate to the parent object
                                                    let currentLevel = newProperties;
                                                    for (let i = 0; i < pathParts.length - 1; i++) {
                                                      const part = pathParts[i];
                                                      if (currentLevel[part] && currentLevel[part].properties) {
                                                        currentLevel = currentLevel[part].properties!;
                                                      } else {
                                                        return; // Path not found
                                                      }
                                                    }
                                                    
                                                    // Get the immediate parent object
                                                    const parentKey = pathParts[pathParts.length - 1];
                                                    const parentObject = currentLevel[parentKey];
                                                    
                                                    if (parentObject && (parentObject.type === 'object' || parentObject.type === 'array')) {
                                                      // Initialize required array if it doesn't exist
                                                      if (!parentObject.required) {
                                                        parentObject.required = [];
                                                      }
                                                      
                                                      // Update the required array
                                                      if (e.target.checked) {
                                                        if (!parentObject.required.includes(actualFieldName)) {
                                                          parentObject.required.push(actualFieldName);
                                                        }
                                                      } else {
                                                        parentObject.required = parentObject.required.filter(r => r !== actualFieldName);
                                                      }
                                                      
                                                      setParameters({
                                                        ...parameters,
                                                        properties: newProperties
                                                      });
                                                    }
                                                  }
                                                }}
                                              />
                                              <span className="text-gray-700">Required</span>
                                            </label>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                };

                                return renderSchemaField(
                                  fieldName,
                                  fieldSchema,
                                  '',
                                  parameters.required?.includes(fieldName)
                                );
                              })}
                              
                              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                <div className="flex items-start gap-3">
                                  <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <span className="text-white text-xs">i</span>
                                  </div>
                                  <div className="text-sm text-blue-800">
                                    <p className="font-medium mb-1">Schema Generated Successfully</p>
                                    <p>The schema shows the complete structure of your API response, including nested objects and arrays. You can edit descriptions and mark fields as required.</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </FormItem>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )}

              {/* Query Parameters Accordion - Only show for GET method */}
              {method === "GET" && (
                <AccordionItem value="query-parameters" className="border rounded-lg mb-2">
                  <AccordionTrigger className="text-lg font-semibold px-4 py-3 hover:bg-gray-50 rounded-t-lg data-[state=open]:rounded-t-lg data-[state=closed]:rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <Search className="h-5 w-5 text-blue-600" />
                      </div>
                                              <div className="text-left">
                          <div className="font-semibold">Query Parameters</div>
                          <div className="text-sm text-gray-500 font-normal">Add URL query parameters like ?key=value&param=data</div>
                        </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4">
                    <div className="space-y-6">
                      <FormItem>
                        <SimpleKeyValuePairInput
                          pairs={queryParameters}
                          onChange={(index, field, value) => handlePairChange(index, field, value, setQueryParameters)}
                          onAdd={() => handleAddPair(setQueryParameters)}
                          onRemove={(index) => handleRemovePair(index, setQueryParameters)}
                          label="Query Parameters"
                          description="Add URL query parameters. Each parameter can be static (fixed value) or dynamic (user-provided value)."
                          showDescription={true}
                        />
                      </FormItem>
                      
                      <FormItem>
                        <URLPreview
                          baseUrl={form.watch("endpoint") || ""}
                          queryParameters={queryParameters}
                        />
                      </FormItem>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              )}

              {/* Headers Accordion */}
              <AccordionItem value="headers" className="border rounded-lg mb-2">
                <AccordionTrigger className="text-lg font-semibold px-4 py-3 hover:bg-gray-50 rounded-t-lg data-[state=open]:rounded-t-lg data-[state=closed]:rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Settings className="h-5 w-5 text-green-600" />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">Request Headers</div>
                      <div className="text-sm text-gray-500 font-normal">Configure authentication and headers</div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                                    <FormItem>
                    <KeyValuePairInput
                      pairs={headers}
                      onChange={(index, field, value) => handlePairChange(index, field, value, setHeaders)}
                      onAdd={() => handleAddPair(setHeaders)}
                      onRemove={(index) => handleRemovePair(index, setHeaders)}
                      label="Headers"
                      description="Add request headers. Use {VARIABLE_NAME} for dynamic values."
                    />
                    <VariableDisplay 
                      pairs={headers}
                      sectionName="Headers"
                    />
                  </FormItem>
                </AccordionContent>
              </AccordionItem>

              {/* API Testing Accordion */}
              <AccordionItem value="api-testing" className="border rounded-lg mb-2">
                <AccordionTrigger className="text-lg font-semibold px-4 py-3 hover:bg-gray-50 rounded-t-lg data-[state=open]:rounded-t-lg data-[state=closed]:rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${
                      apiTestPassed && !hasApiImpactingChanges() ? 'bg-green-100' : 'bg-orange-100'
                    }`}>
                      {apiTestPassed && !hasApiImpactingChanges() ? (
                        <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-xs">✓</span>
                        </div>
                      ) : (
                        <Play className="h-5 w-5 text-orange-600" />
                      )}
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">Test API Endpoint</div>
                      <div className="text-sm text-gray-500 font-normal">
                        {apiTestPassed && !hasApiImpactingChanges() 
                          ? "API test passed ✓" 
                          : hasApiImpactingChanges() 
                            ? "API test required - changes detected" 
                            : "Optional - test your API to validate"
                        }
                      </div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <div className="space-y-4">
                    <ApiTesting
                      endpoint={form.watch("endpoint") || ""}
                      method={form.watch("method") || "GET"}
                      headers={Object.fromEntries(headers.map(h => [h.key, h.value]))}
                      queryParams={method === "GET" ? Object.fromEntries(queryParameters.map(q => [q.key, q.value])) : undefined}
                      queryParameters={method === "GET" ? queryParameters : undefined}
                      sampleData={(() => {
                        try {
                          const sampleJson = form.watch("sampleJson");
                          return sampleJson ? JSON.parse(sampleJson) : undefined;
                        } catch {
                          return undefined;
                        }
                      })()}
                      toolId={mode === "edit" && existingTool ? existingTool.id : undefined}
                      initialTestResponse={mode === "edit" && existingTool?.test_response ? existingTool.test_response : undefined}
                      onTestComplete={(result) => {
                        console.log("API test completed:", result);
                        // Only consider 2xx status codes as successful
                        const isSuccessful = result.statusCode >= 200 && result.statusCode < 300;
                        
                        if (isSuccessful) {
                          setApiTestPassed(true);
                          
                          // Save the current API state as the last successful test state
                          setLastApiTestState({
                            endpoint: form.getValues("endpoint") || "",
                            method: form.getValues("method") || "GET",
                            headers: JSON.stringify(headers),
                            queryParameters: JSON.stringify(queryParameters),
                            sampleJson: form.getValues("sampleJson") || ""
                          });
                          
                          // Capture parsed response JSON for response processing
                          try {
                            const parsed = result.responseBody ? JSON.parse(result.responseBody) : null;
                            setTestResponseJson(parsed);
                          } catch {
                            setTestResponseJson(null);
                          }
                          toast({
                            title: "API Test Successful",
                            description: `Endpoint responded with status ${result.statusCode}`,
                          });
                        } else {
                          setApiTestPassed(false);
                          setTestResponseJson(null);
                          toast({
                            title: "API Test Failed",
                            description: result.error || `Endpoint responded with status ${result.statusCode}`,
                            variant: "destructive",
                          });
                        }
                      }}
                    />
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Response Processing Accordion */}
              <AccordionItem value="response-processing" className="border rounded-lg mb-2">
                <AccordionTrigger className="text-lg font-semibold px-4 py-3 hover:bg-gray-50 rounded-t-lg data-[state=open]:rounded-t-lg data-[state=closed]:rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 rounded-lg">
                      <Zap className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold">Response Processing</div>
                      <div className="text-sm text-gray-500 font-normal">Configure expected output and optional transforms</div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <div className="space-y-4">
                    <ResponseProcessing
                      sampleResponse={(() => {
                        // Priority: 1. New test response, 2. Saved test response, 3. Current sample JSON
                        if (testResponseJson) {
                          return testResponseJson;
                        }
                        
                        // Use saved test response if available (in edit mode)
                        if (mode === "edit" && existingTool?.test_response) {
                          try {
                            const savedResponse = typeof existingTool.test_response === 'string' 
                              ? JSON.parse(existingTool.test_response)
                              : existingTool.test_response;
                            
                            // Extract the response body for processing
                            if (savedResponse?.responseBody) {
                              return JSON.parse(savedResponse.responseBody);
                            }
                          } catch (error) {
                            console.error('Error parsing saved test response:', error);
                          }
                        }
                        
                        // Fallback to current sample JSON
                        return currentSampleJson;
                      })()}
                      onExpectedOutputChange={(schema) => {
                        console.log("AddToolDialog: onExpectedOutputChange called with:", schema);
                        setExpectedOutput(schema);
                      }}
                      isEditMode={mode === "edit"}
                      hasExistingExpectedOutput={mode === "edit" && !!existingTool?.expected_output}
                      existingExpectedOutput={mode === "edit" ? existingTool?.expected_output : undefined}
                      hasNewTestResponse={!!testResponseJson}
                    />
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            <div className="flex justify-end gap-4 pt-4 border-t px-6 py-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={!hasMinimumRequiredFields() || (!apiTestPassed && hasApiImpactingChanges()) || isSubmitting}
                className={`${
                  hasMinimumRequiredFields() && (apiTestPassed || !hasApiImpactingChanges()) && !isSubmitting
                    ? "bg-black text-white hover:bg-gray-800" 
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
                onClick={() => {
                  if (isSubmitting) {
                    return;
                  }
                  
                  console.log("Submit button clicked");
                  console.log("Form state:", form.getValues());
                  console.log("Form errors:", form.formState.errors);
                  console.log("Form is valid:", form.formState.isValid);
                  console.log("Form is dirty:", form.formState.isDirty);
                  console.log("API test passed:", apiTestPassed);
                  console.log("Has API impacting changes:", hasApiImpactingChanges());
                  console.log("Has minimum required fields:", hasMinimumRequiredFields());
                  console.log("Last API test state:", lastApiTestState);
                  
                  // Trigger validation
                  form.trigger().then((isValid) => {
                    console.log("Form validation result:", isValid);
                    if (!isValid) {
                      console.log("Validation errors:", form.formState.errors);
                    }
                  });
                }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {mode === "edit" ? "Updating..." : "Adding..."}
                  </>
                ) : !hasMinimumRequiredFields() ? (
                  "Fill Required Fields"
                ) : (apiTestPassed || !hasApiImpactingChanges()) ? (
                  mode === "edit" ? "Update Tool" : "Add Tool"
                ) : (
                  "Test API First"
                )}
              </Button>
            </div>
          </form>
        {/* </div> */}
        </FormProvider>
        </div>
        {/* </div> */}
        </TooltipProvider>
      </DialogContent>
      <AddParameterDialog
        open={isAddParameterOpen}
        onOpenChange={setIsAddParameterOpen}
        onAdd={handleAddParameter}
      />
    </Dialog>
  );
} 

const customToolSchema = z.object({
  name: z.string()
    .min(1, "Tool name is required")
    .transform(val => val.toLowerCase().replace(/\s+/g, '_'))
    .refine(val => /^[a-z0-9_]+$/.test(val), {
      message: "Tool name can only contain lowercase letters, numbers, and underscores"
    }),
  description: z.string().min(1, "Description is required"),
  endpoint: z.string().min(1, "Endpoint is required").refine(validateVariableSyntax, {
    message: "Variable names can only contain letters, numbers, and underscores"
  }),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]),
  sampleJson: z.string().optional(),
  parameters: z.object({
    type: z.literal("object"),
    properties: z.record(z.any()).optional(),
    required: z.array(z.string()).optional(),
  }).optional(),
  headers: z.array(z.object({
    key: z.string(),
    value: z.string().refine(validateVariableSyntax, {
      message: "Variable names can only contain letters, numbers, and underscores"
    })
  })).optional()
});

export type CustomToolFormData = z.infer<typeof customToolSchema>;

interface AddParameterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (param: {
    name: string;
    type: string;
    description: string;
    enum?: string[];
    required: boolean;
  }) => void;
}

export function AddParameterDialog({ open, onOpenChange, onAdd }: AddParameterDialogProps) {
  const form = useForm({
    defaultValues: {
      name: "",
      type: "string",
      description: "",
      enum: "",
      required: false
    }
  });

  const watchType = form.watch("type");

  const onSubmit = (data: any) => {
    const enumValues = data.type === "enum" && data.enum 
      ? data.enum.split(',').map((v: string) => v.trim()) 
      : undefined;
    
    onAdd({
      name: data.name,
      type: data.type === "enum" ? "string" : data.type,
      description: data.description,
      enum: enumValues,
      required: data.required
    });
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Parameter</DialogTitle>
          <DialogDescription>
            Add a new parameter to your custom tool.
          </DialogDescription>
        </DialogHeader>
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parameter Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter parameter name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="string">String</SelectItem>
                      <SelectItem value="number">Number</SelectItem>
                      <SelectItem value="boolean">Boolean</SelectItem>
                      <SelectItem value="enum">Enum</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter parameter description"
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {watchType === "enum" && (
              <FormField
                control={form.control}
                name="enum"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Enum Values</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter enum values (comma-separated)"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Enter the possible values separated by commas
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="required"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2">
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={field.onChange}
                      className="h-4 w-4 rounded border-gray-300 text-black focus:ring-black focus:ring-2 focus:ring-offset-2 checked:bg-black checked:border-black"
                      style={{ accentColor: 'black' }}
                    />
                  </FormControl>
                  <FormLabel className="!mt-0">Required Parameter</FormLabel>
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Parameter</Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
} 