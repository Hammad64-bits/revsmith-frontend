import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Play, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Clock, 
  Code, 
  Copy, 
  Download,
  Eye,
  EyeOff,
  Hash
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import React from "react"; // Added missing import
import { extractVariables } from "./variable-utils";
import { createClient } from "../../../../../../../supabase/client";

interface KeyValuePair {
  key: string;
  value: string;
  description?: string;
  isStatic?: boolean;
}

interface ApiTestResult {
  success: boolean;
  statusCode: number;
  statusText: string;
  responseTime: number;
  responseHeaders: Record<string, string>;
  responseBody: string;
  error?: string;
  requestDetails: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: string;
  };
}

interface ApiTestingProps {
  endpoint: string;
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";
  headers: Record<string, string>;
  queryParams?: Record<string, string>;
  queryParameters?: KeyValuePair[]; // New prop for full query parameters structure
  sampleData?: any;
  onTestComplete?: (result: ApiTestResult) => void;
  toolId?: string | number; // Tool ID for saving test response
  initialTestResponse?: any; // Previously saved test response
}

export function ApiTesting({ 
  endpoint, 
  method, 
  headers, 
  queryParams,
  queryParameters, // New prop
  sampleData, 
  onTestComplete,
  toolId,
  initialTestResponse
}: ApiTestingProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  // Function to safely parse initial test response
  const safeParseInitialResponse = (response: any): ApiTestResult | null => {
    if (!response) return null;
    
    try {
      const parsed = typeof response === 'string' ? JSON.parse(response) : response;
      
      // Validate the parsed response has required fields
      if (!parsed || typeof parsed !== 'object') {
        console.warn('Invalid test response format');
        return null;
      }
      
      // Ensure required fields exist with defaults
      const safeResponse: ApiTestResult = {
        success: parsed.success ?? false,
        statusCode: parsed.statusCode ?? 0,
        statusText: parsed.statusText ?? '',
        responseTime: parsed.responseTime ?? 0,
        responseHeaders: parsed.responseHeaders ?? {},
        responseBody: parsed.responseBody ?? '',
        error: parsed.error,
        requestDetails: {
          url: parsed.requestDetails?.url ?? '',
          method: parsed.requestDetails?.method ?? 'GET',
          headers: parsed.requestDetails?.headers ?? {},
          body: parsed.requestDetails?.body
        }
      };
      
      // Check if response was truncated and show warning
      if (parsed.responseBody?.includes('[TRUNCATED:') || parsed.responseBody?.includes('_truncationInfo')) {
        console.info('Loaded truncated test response from storage');
      }
      
      return safeResponse;
      
    } catch (error) {
      console.error('Error parsing initial test response:', error);
      // Don't show toast during initialization to avoid infinite loops
      return null;
    }
  };

  const [testResult, setTestResult] = useState<ApiTestResult | null>(() => {
    return safeParseInitialResponse(initialTestResponse);
  });
  const [customHeaders, setCustomHeaders] = useState<Record<string, string>>(headers);
  const [requestBody, setRequestBody] = useState<string>("");
  const [showResponseBody, setShowResponseBody] = useState(true);
  const [activeTab, setActiveTab] = useState(() => {
    // Start with results tab if we have a saved test response
    return initialTestResponse ? "results" : "test";
  });
  
  // New state for editable dynamic query parameters
  const [editableQueryParams, setEditableQueryParams] = useState<Record<string, string>>({});
  
  // New state for URL variables
  const [urlVariables, setUrlVariables] = useState<Record<string, string>>({});

  // Initialize editable query parameters when queryParameters prop changes
  React.useEffect(() => {
    if (queryParameters && method === "GET") {
      const dynamicParams: Record<string, string> = {};
      queryParameters.forEach(param => {
        if (param.key.trim() && param.isStatic === false) {
          // Initialize dynamic parameters with empty values for editing
          dynamicParams[param.key.trim()] = param.value || '';
        }
      });
      setEditableQueryParams(dynamicParams);
    }
  }, [queryParameters, method]);
  
  // Initialize URL variables when endpoint changes
  React.useEffect(() => {
    if (endpoint) {
      const variables = extractVariables(endpoint);
      const urlVars: Record<string, string> = {};
      variables.forEach(variable => {
        // Initialize with empty string for new variables
        urlVars[variable] = '';
      });
      setUrlVariables(prev => {
        // Preserve existing values but add new variables
        const updated = { ...urlVars };
        Object.keys(prev).forEach(key => {
          if (variables.includes(key)) {
            updated[key] = prev[key];
          }
        });
        return updated;
      });
    }
  }, [endpoint]);

  // Constants for safety limits
  const MAX_RESPONSE_SIZE = 1024 * 1024; // 1MB limit
  const MAX_DB_SIZE = 500 * 1024; // 500KB limit for database storage
  const TRUNCATE_THRESHOLD = 100 * 1024; // 100KB threshold for truncation warning
  const MAX_ARRAY_ITEMS = 2; // Maximum array items to keep

  // Function to intelligently truncate large data structures
  const truncateSmartly = (data: any, maxItems: number = MAX_ARRAY_ITEMS): { data: any; wasTruncated: boolean; truncatedInfo: any } => {
    let wasTruncated = false;
    const truncatedInfo: any = {};

    const truncateRecursively = (obj: any, path: string = ''): any => {
      if (obj === null || obj === undefined) {
        return obj;
      }

      if (Array.isArray(obj)) {
        if (obj.length > maxItems) {
          wasTruncated = true;
          const truncatedPath = path || 'root';
          truncatedInfo[truncatedPath] = {
            originalLength: obj.length,
            keptItems: maxItems,
            truncatedItems: obj.length - maxItems
          };
          
          // Keep only the first maxItems elements, but process them recursively
          return obj.slice(0, maxItems).map((item, index) => 
            truncateRecursively(item, `${path}[${index}]`)
          );
        } else {
          // Process all array elements recursively
          return obj.map((item, index) => 
            truncateRecursively(item, `${path}[${index}]`)
          );
        }
      }

      if (typeof obj === 'object' && obj !== null) {
        const result: any = {};
        for (const [key, value] of Object.entries(obj)) {
          const newPath = path ? `${path}.${key}` : key;
          result[key] = truncateRecursively(value, newPath);
        }
        return result;
      }

      // Primitive values are returned as-is
      return obj;
    };

    const truncatedData = truncateRecursively(data);
    return { data: truncatedData, wasTruncated, truncatedInfo };
  };

  // Function to safely truncate large responses
  const truncateResponse = (responseBody: string, maxSize: number): { data: string; wasTruncated: boolean } => {
    if (!responseBody) return { data: '', wasTruncated: false };
    
    const sizeInBytes = new Blob([responseBody]).size;
    
    if (sizeInBytes <= maxSize) {
      return { data: responseBody, wasTruncated: false };
    }
    
    // Truncate to safe size and add indicator
    const truncated = responseBody.substring(0, maxSize - 200); // Leave room for truncation message
    const truncationMessage = `\n\n[TRUNCATED: Original response was ${sizeInBytes} bytes, truncated to ${maxSize} bytes for storage safety]`;
    
    return { 
      data: truncated + truncationMessage, 
      wasTruncated: true 
    };
  };

  // Function to create a safe version of test result for storage
  const createSafeTestResult = (result: ApiTestResult): { safeResult: any; warnings: string[] } => {
    const warnings: string[] = [];
    const safeResult = { ...result };
    
    try {
      // First, try to parse and intelligently truncate the response body
      if (result.responseBody) {
        const responseSize = new Blob([result.responseBody]).size;
        
        if (responseSize > TRUNCATE_THRESHOLD) {
          warnings.push(`Large response detected (${Math.round(responseSize / 1024)}KB)`);
        }

        try {
          // Try to parse as JSON and apply smart truncation
          const parsedResponse = JSON.parse(result.responseBody);
          const { data: truncatedData, wasTruncated, truncatedInfo } = truncateSmartly(parsedResponse);
          
          if (wasTruncated) {
            warnings.push('Large arrays were truncated (keeping first 2 items)');
            
            // Add truncation info to the response
            const responseWithInfo = {
              ...truncatedData,
              _truncationInfo: {
                message: 'This response was intelligently truncated for storage efficiency',
                truncatedArrays: truncatedInfo,
                originalResponseSize: responseSize
              }
            };
            
            safeResult.responseBody = JSON.stringify(responseWithInfo, null, 2);
          } else {
            safeResult.responseBody = JSON.stringify(truncatedData, null, 2);
          }
        } catch (parseError) {
          // Not valid JSON, fall back to simple truncation
          const { data: truncatedBody, wasTruncated } = truncateResponse(result.responseBody, MAX_DB_SIZE);
          safeResult.responseBody = truncatedBody;
          
          if (wasTruncated) {
            warnings.push('Response was truncated for storage');
          }
        }
      }
      
      // Limit request body size as well
      if (result.requestDetails?.body) {
        const requestSize = new Blob([result.requestDetails.body]).size;
        if (requestSize > 50 * 1024) { // 50KB limit for request body
          const { data: truncatedRequest } = truncateResponse(result.requestDetails.body, 50 * 1024);
          safeResult.requestDetails = {
            ...result.requestDetails,
            body: truncatedRequest
          };
          warnings.push('Request body was truncated for storage');
        }
      }
      
      // Check total size after processing
      const totalSize = new Blob([JSON.stringify(safeResult)]).size;
      if (totalSize > MAX_DB_SIZE) {
        warnings.push('Response may still be too large for reliable storage');
      }
      
      return { safeResult, warnings };
      
    } catch (error) {
      console.error('Error creating safe test result:', error);
      return { 
        safeResult: {
          ...result,
          responseBody: '[Error processing response for storage]',
          error: 'Response processing failed'
        }, 
        warnings: ['Failed to process response safely'] 
      };
    }
  };

  // Function to save successful test response to database with safety checks
  const saveTestResponse = async (result: ApiTestResult) => {
    if (!toolId || !result.success) return;

    try {
      // Create safe version of the result
      const { safeResult, warnings } = createSafeTestResult(result);
      
      // Show warnings to user if any
      if (warnings.length > 0) {
        toast({
          title: "Response Size Warning",
          description: warnings.join('. ') + '. Response saved with optimizations.',
          variant: "default",
        });
      }
      
      const supabase = createClient();
      const { error } = await supabase
        .from('custom_integration_tool')
        .update({ 
          test_response: JSON.stringify(safeResult)
        })
        .eq('id', toolId);

      if (error) {
        console.error('Error saving test response:', error);
        
        // If storage fails due to size, try with minimal data
        if (error.message?.includes('too large') || error.message?.includes('size')) {
          const minimalResult = {
            success: result.success,
            statusCode: result.statusCode,
            statusText: result.statusText,
            responseTime: result.responseTime,
            responseHeaders: {},
            responseBody: result.responseBody ? 
              result.responseBody.substring(0, 10000) + '\n[TRUNCATED FOR STORAGE]' : '',
            requestDetails: {
              url: result.requestDetails.url,
              method: result.requestDetails.method,
              headers: {},
              body: undefined
            }
          };
          
          const { error: retryError } = await supabase
            .from('custom_integration_tool')
            .update({ 
              test_response: JSON.stringify(minimalResult)
            })
            .eq('id', toolId);
            
          if (!retryError) {
            toast({
              title: "Response Saved",
              description: "Large response was saved with reduced data for storage efficiency.",
              variant: "default",
            });
          } else {
            toast({
              title: "Storage Failed",
              description: "Unable to save test response due to size constraints.",
              variant: "destructive",
            });
          }
        }
      } else {
        console.log('Test response saved successfully');
      }
    } catch (error) {
      console.error('Error saving test response:', error);
      toast({
        title: "Save Error",
        description: "Failed to save test response. Response may be too large.",
        variant: "destructive",
      });
    }
  };

  // Generate sample request body from sample data
  const generateSampleBody = () => {
    if (sampleData && method === "POST") {
      try {
        const body = JSON.stringify(sampleData, null, 2);
        setRequestBody(body);
        toast({
          title: "Sample Data Generated",
          description: "Request body has been populated with sample data.",
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to generate sample request body.",
          variant: "destructive",
        });
      }
    }
  };

  const testApi = async () => {
    if (!endpoint.trim()) {
      toast({
        title: "No Endpoint",
        description: "Please provide an API endpoint in the Basic Information section first.",
        variant: "destructive",
      });
      return;
    }

    // Check if all URL variables have test values
    const missingVariables = Object.entries(urlVariables)
      .filter(([_, value]) => !value.trim())
      .map(([name, _]) => name);
    
    if (missingVariables.length > 0) {
      toast({
        title: "Missing URL Variables",
        description: `Please provide test values for: ${missingVariables.map(v => `{${v}}`).join(', ')}`,
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    const startTime = Date.now();

    // Replace URL variables with test values
    let testUrl = endpoint;
    Object.entries(urlVariables).forEach(([variableName, testValue]) => {
      if (testValue.trim()) {
        testUrl = testUrl.replace(new RegExp(`\\{${variableName}\\}`, 'g'), testValue.trim());
      }
    });

    // Build URL with query parameters for GET requests
    if (method === "GET") {
      let url;
      try {
        url = new URL(testUrl);
      } catch (error) {
        toast({
          title: "Invalid URL",
          description: "The endpoint URL is invalid. Please check the URL format and variable values.",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }
      
      // Use the full query parameters structure if available, otherwise fall back to simple queryParams
      if (queryParameters && queryParameters.length > 0) {
        queryParameters.forEach(param => {
          if (param.key.trim()) {
            let value = param.value;
            
            // For dynamic parameters, use the edited value if available
            if (param.isStatic === false && editableQueryParams[param.key.trim()] !== undefined) {
              value = editableQueryParams[param.key.trim()];
            }
            
            if (value.trim()) {
              url.searchParams.append(param.key.trim(), value.trim());
            }
          }
        });
      } else if (queryParams && Object.keys(queryParams).length > 0) {
        // Fallback to simple queryParams
      Object.entries(queryParams).forEach(([key, value]) => {
        if (key.trim() && value.trim()) {
          url.searchParams.append(key.trim(), value.trim());
        }
      });
      }
      
      testUrl = url.toString();
    }

    try {
      // Check if this is an external API (not localhost)
      const isExternalApi = !endpoint.includes('localhost') && !endpoint.includes('127.0.0.1');
      
      let response: Response;
      let responseTime: number;

      if (isExternalApi) {
        // Use proxy for external APIs to handle CORS
        const proxyResponse = await fetch('/api/proxy', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            url: testUrl,
            method,
            headers: customHeaders,
            body: method === "POST" ? requestBody : undefined,
          }),
        });

        responseTime = Date.now() - startTime;

        if (!proxyResponse.ok) {
          throw new Error(`Proxy request failed: ${proxyResponse.statusText}`);
        }

        const proxyData = await proxyResponse.json();
        
        // Process response body for proxy data
        let responseBody = proxyData.responseBody || "";
        try {
          // Try to parse as JSON and apply smart truncation for display
          const parsed = JSON.parse(responseBody);
          const { data: truncatedData, wasTruncated } = truncateSmartly(parsed);
          
          if (wasTruncated) {
            // Add truncation info for display
            const responseWithInfo = {
              ...truncatedData,
              _displayInfo: {
                message: 'Arrays with more than 2 items have been truncated for display',
                note: 'Full response was saved for processing'
              }
            };
            responseBody = JSON.stringify(responseWithInfo, null, 2);
          } else {
            responseBody = JSON.stringify(truncatedData, null, 2);
          }
        } catch {
          // Not JSON, keep as is
        }
        
        // Use proxy data directly instead of creating a mock Response
        const result: ApiTestResult = {
          success: proxyData.success,
          statusCode: proxyData.statusCode,
          statusText: proxyData.statusText,
          responseTime,
          responseHeaders: proxyData.responseHeaders,
          responseBody,
          requestDetails: {
            url: testUrl,
            method,
            headers: customHeaders,
            body: method === "POST" ? requestBody : undefined,
          },
        };

        setTestResult(result);
        onTestComplete?.(result);
        
        // Save successful test response to database
        if (result.success) {
          await saveTestResponse(result);
        }

        // Switch to results tab automatically
        setActiveTab("results");

        // Debug logging
        console.log("API Test Result:", {
          success: proxyData.success,
          statusCode: proxyData.statusCode,
          responseBodyLength: responseBody.length,
          responseBodyPreview: responseBody.substring(0, 200) + "...",
        });

        // Provide specific feedback based on status codes
        if (proxyData.statusCode === 503) {
          toast({
            title: "Service Unavailable",
            description: "The API service is currently unavailable. This could be due to maintenance or the service being down.",
            variant: "destructive",
          });
        } else if (proxyData.statusCode === 404) {
          toast({
            title: "Endpoint Not Found",
            description: "The API endpoint was not found. Please check the URL.",
            variant: "destructive",
          });
        } else if (proxyData.statusCode === 403) {
          toast({
            title: "Access Forbidden",
            description: "Access to this API is forbidden. Check authentication or permissions.",
            variant: "destructive",
          });
        } else if (proxyData.success) {
          toast({
            title: "Test Successful",
            description: `API test completed with status ${proxyData.statusCode}. Check the "Test Results" tab to see the response.`,
          });
        } else {
          toast({
            title: "Test Failed",
            description: `API test completed with status ${proxyData.statusCode}: ${proxyData.statusText}`,
            variant: "destructive",
          });
        }

        return; // Exit early since we've handled the proxy response
      } else {
        // Direct request for localhost APIs
        const requestOptions: RequestInit = {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...customHeaders,
          },
        };

        if (method === "POST" && requestBody.trim()) {
          try {
            requestOptions.body = requestBody;
          } catch (error) {
            throw new Error("Invalid JSON in request body");
          }
        }

        response = await fetch(testUrl, requestOptions);
        responseTime = Date.now() - startTime;
      }

      // Get response headers
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      // Get response body
      let responseBody = "";
      try {
        responseBody = await response.text();
        // Try to parse as JSON and apply smart truncation for display
        try {
          const parsed = JSON.parse(responseBody);
          const { data: truncatedData, wasTruncated } = truncateSmartly(parsed);
          
          if (wasTruncated) {
            // Add truncation info for display
            const responseWithInfo = {
              ...truncatedData,
              _displayInfo: {
                message: 'Arrays with more than 2 items have been truncated for display',
                note: 'Full response was saved for processing'
              }
            };
            responseBody = JSON.stringify(responseWithInfo, null, 2);
          } else {
            responseBody = JSON.stringify(truncatedData, null, 2);
          }
        } catch {
          // Not JSON, keep as is
        }
      } catch (error) {
        responseBody = "Unable to read response body";
      }

      const result: ApiTestResult = {
        success: response.ok,
        statusCode: response.status,
        statusText: response.statusText,
        responseTime,
        responseHeaders,
        responseBody,
        requestDetails: {
          url: testUrl,
          method,
          headers: customHeaders,
          body: method === "POST" ? requestBody : undefined,
        },
      };

      setTestResult(result);
      onTestComplete?.(result);
      
      // Save successful test response to database
      if (result.success) {
        await saveTestResponse(result);
      }

      // Switch to results tab automatically
      setActiveTab("results");

      // Debug logging
      console.log("API Test Result:", {
        success: response.ok,
        statusCode: response.status,
        responseBodyLength: responseBody.length,
        responseBodyPreview: responseBody.substring(0, 200) + "...",
      });

      // Provide specific feedback based on status codes
      if (response.status === 503) {
        toast({
          title: "Service Unavailable",
          description: "The API service is currently unavailable. This could be due to maintenance or the service being down.",
          variant: "destructive",
        });
      } else if (response.status === 404) {
        toast({
          title: "Endpoint Not Found",
          description: "The API endpoint was not found. Please check the URL.",
          variant: "destructive",
        });
      } else if (response.status === 403) {
        toast({
          title: "Access Forbidden",
          description: "Access to this API is forbidden. Check authentication or permissions.",
          variant: "destructive",
        });
      } else if (response.ok) {
        toast({
          title: "Test Successful",
          description: `API test completed with status ${response.status}. Check the "Test Results" tab to see the response.`,
        });
      } else {
        toast({
          title: "Test Failed",
          description: `API test completed with status ${response.status}: ${response.statusText}`,
          variant: "destructive",
        });
      }

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      // Provide specific error messages
      let errorMessage = "Unknown error";
      if (error instanceof Error) {
        if (error.message.includes('CORS')) {
          errorMessage = "CORS error: The API doesn't allow requests from this domain. Using proxy to bypass.";
        } else if (error.message.includes('Failed to fetch')) {
          errorMessage = "Network error: Unable to reach the API endpoint. Check your internet connection and the URL.";
        } else if (error.message.includes('Proxy')) {
          errorMessage = "Proxy error: Failed to proxy the request. Please try again.";
        } else {
          errorMessage = error.message;
        }
      }

      const result: ApiTestResult = {
        success: false,
        statusCode: 0,
        statusText: "Network Error",
        responseTime,
        responseHeaders: {},
        responseBody: "",
        error: errorMessage,
        requestDetails: {
          url: testUrl,
          method,
          headers: customHeaders,
          body: method === "POST" ? requestBody : undefined,
        },
      };

      setTestResult(result);
      onTestComplete?.(result);

      toast({
        title: "Test Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Copied",
        description: `${label} copied to clipboard`,
      });
    });
  };

  const downloadResponse = () => {
    if (!testResult) return;

    const blob = new Blob([testResult.responseBody], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `api-response-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (statusCode: number) => {
    if (statusCode >= 200 && statusCode < 300) return "bg-green-100 text-green-800";
    if (statusCode >= 400 && statusCode < 500) return "bg-yellow-100 text-yellow-800";
    if (statusCode >= 500) return "bg-red-100 text-red-800";
    return "bg-gray-100 text-gray-800";
  };

  // Helper function to format response size
  const formatResponseSize = (text: string): string => {
    if (!text) return "0 B";
    const sizeInBytes = new Blob([text]).size;
    
    if (sizeInBytes < 1024) return `${sizeInBytes} B`;
    if (sizeInBytes < 1024 * 1024) return `${Math.round(sizeInBytes / 1024)} KB`;
    return `${Math.round(sizeInBytes / (1024 * 1024))} MB`;
  };

  // Helper function to check if response headers should be shown
  const shouldShowResponseHeaders = () => {
    if (!testResult) return false;
    // Show headers for failed requests (4xx, 5xx) or network errors
    return testResult.statusCode >= 400 || testResult.statusCode === 0;
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="test">API Test</TabsTrigger>
          <TabsTrigger value="results" className="relative">
            Test Results
            {testResult && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full"></div>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="test" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5" />
                Test API Endpoint
              </CardTitle>
              <CardDescription>
                Test your API endpoint with custom headers and request body
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Info about proxy for external APIs */}
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">i</span>
                  </div>
                  <div className="text-sm text-blue-800">
                    <p className="font-medium mb-1">External API Testing</p>
                    <p>For external APIs, requests are automatically proxied through our server to handle CORS restrictions. This ensures you can test any API endpoint from your browser.</p>
                  </div>
                </div>
              </div>

              {/* Endpoint and Method Display (Read-only) */}
              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="endpoint">API Endpoint</Label>
                  <div className="flex items-center h-10 px-3 border border-input bg-background rounded-md text-sm text-gray-600">
                    {endpoint || "No endpoint provided"}
                  </div>
                </div>
                <div>
                  <Label>Method</Label>
                  <div className="flex items-center h-10 px-3 border border-input bg-background rounded-md">
                    <Badge variant="outline" className="w-full justify-center">
                      {method}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* URL Variables Section */}
              {Object.keys(urlVariables).length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Label className="text-sm font-medium text-gray-700">URL Variables</Label>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Hash className="h-3 w-3" />
                      <span>{Object.keys(urlVariables).length} variable{Object.keys(urlVariables).length !== 1 ? 's' : ''}</span>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {Object.entries(urlVariables).map(([variableName, value]) => (
                      <div key={variableName} className="p-4 rounded-lg border border-orange-200 bg-orange-50/50 hover:bg-orange-50 transition-all duration-200">
                        <div className="flex items-start gap-3">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 bg-orange-500 rounded-full flex-shrink-0"></div>
                              <Label className="text-sm font-medium text-gray-900 truncate">
                                {`{${variableName}}`}
                              </Label>
                              <Badge 
                                variant="outline" 
                                className="text-xs px-2 py-0.5 bg-orange-100 text-orange-700 border-orange-200"
                              >
                                URL Variable
                              </Badge>
                            </div>
                            
                            <div className="space-y-1">
                              <Input
                                placeholder={`Enter test value for {${variableName}}...`}
                                value={value}
                                onChange={(e) => {
                                  setUrlVariables(prev => ({
                                    ...prev,
                                    [variableName]: e.target.value
                                  }));
                                }}
                                onKeyDown={(e) => {
                                  // Prevent form submission on Enter
                                  if (e.key === 'Enter') {
                                    e.stopPropagation();
                                  }
                                }}
                                className="text-sm border-gray-300 focus:border-orange-500 focus:ring-orange-500"
                              />
                              <p className="text-xs text-gray-500 italic">
                                This variable will be replaced in the URL during testing
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Help text */}
                 
                </div>
              )}

              {/* Query Parameters Display for GET requests */}
              {method === "GET" && queryParameters && queryParameters.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Label className="text-sm font-medium text-gray-700">Query Parameters</Label>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span>Dynamic</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                        <span>Static</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {queryParameters.map((param, index) => {
                      if (!param.key.trim()) return null;
                      
                      const isDynamic = param.isStatic === false;
                      const currentValue = isDynamic 
                        ? editableQueryParams[param.key.trim()] || ''
                        : param.value;
                      
                      return (
                        <div key={index} className={`p-4 rounded-lg border transition-all duration-200 ${
                          isDynamic 
                            ? 'border-blue-200 bg-blue-50/50 hover:bg-blue-50' 
                            : 'border-gray-200 bg-gray-50/50 hover:bg-gray-50'
                        }`}>
                          <div className="flex items-start gap-3">
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                  isDynamic ? 'bg-blue-500' : 'bg-gray-400'
                                }`}></div>
                                <Label className="text-sm font-medium text-gray-900 truncate">
                                  {param.key}
                                </Label>
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs px-2 py-0.5 ${
                                    isDynamic 
                                      ? 'bg-blue-100 text-blue-700 border-blue-200' 
                                      : 'bg-gray-100 text-gray-600 border-gray-200'
                                  }`}
                                >
                                  {isDynamic ? 'Dynamic' : 'Static'}
                                </Badge>
                              </div>
                              
                              {isDynamic ? (
                                <div className="space-y-1">
                                  <Input
                                    placeholder="Enter test value for this parameter..."
                                    value={currentValue}
                                    onChange={(e) => {
                                      setEditableQueryParams(prev => ({
                                        ...prev,
                                        [param.key.trim()]: e.target.value
                                      }));
                                    }}
                                    onKeyDown={(e) => {
                                      // Prevent form submission on Enter
                                      if (e.key === 'Enter') {
                                        e.stopPropagation();
                                      }
                                    }}
                                    className="text-sm border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                                  />
                                  {param.description && (
                                    <p className="text-xs text-gray-500 italic">
                                      {param.description}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <div className="space-y-1">
                                  <div className="flex items-center h-9 px-3 border border-gray-300 bg-white rounded-md text-sm text-gray-700">
                                    <span className="truncate">
                                      {param.value || "No value set"}
                                    </span>
                                  </div>
                                  {param.description && (
                                    <p className="text-xs text-gray-500 italic">
                                      {param.description}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Help text */}
                  <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-start gap-2">
                      <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-white text-xs">i</span>
                      </div>
                      <div className="text-xs text-blue-800">
                        <p className="font-medium mb-1">Query Parameter Testing</p>
                        <p>Dynamic parameters can be edited for testing. Static parameters use their fixed values. The API call will use your test values for dynamic parameters.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Fallback for simple queryParams */}
              {method === "GET" && (!queryParameters || queryParameters.length === 0) && queryParams && Object.keys(queryParams).length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3">Query Parameters</Label>
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <div className="space-y-2">
                      {Object.entries(queryParams).map(([key, value]) => (
                        <div key={key} className="flex items-center justify-between py-2 px-3 bg-white rounded border">
                          <span className="text-sm font-medium text-gray-700">{key}</span>
                          <span className="text-sm text-gray-600">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Custom Headers */}
              <div>
                <Label>Custom Headers</Label>
                <div className="space-y-2 mt-2">
                  {Object.entries(customHeaders).map(([key, value]) => (
                    <div key={key} className="flex gap-2">
                      <Input
                        placeholder="Header name"
                        value={key}
                        onChange={(e) => {
                          const newHeaders = { ...customHeaders };
                          delete newHeaders[key];
                          newHeaders[e.target.value] = value;
                          setCustomHeaders(newHeaders);
                        }}
                        onKeyDown={(e) => {
                          // Prevent form submission on Enter
                          if (e.key === 'Enter') {
                            e.stopPropagation();
                          }
                        }}
                        className="flex-1"
                      />
                      <Input
                        placeholder="Header value"
                        value={value}
                        onChange={(e) => {
                          setCustomHeaders({
                            ...customHeaders,
                            [key]: e.target.value,
                          });
                        }}
                        onKeyDown={(e) => {
                          // Prevent form submission on Enter
                          if (e.key === 'Enter') {
                            e.stopPropagation();
                          }
                        }}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          const newHeaders = { ...customHeaders };
                          delete newHeaders[key];
                          setCustomHeaders(newHeaders);
                        }}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setCustomHeaders({
                        ...customHeaders,
                        [`header_${Object.keys(customHeaders).length + 1}`]: "",
                      });
                    }}
                  >
                    Add Header
                  </Button>
                </div>
              </div>

              {/* Request Body for POST */}
              {method === "POST" && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>Request Body</Label>
                    <div className="flex gap-2">
                      {sampleData && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            generateSampleBody();
                          }}
                        >
                          Generate Sample
                        </Button>
                      )}
                    </div>
                  </div>
                  <Textarea
                    placeholder="Enter JSON request body..."
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    onKeyDown={(e) => {
                      // Allow Enter for new lines in textarea, but prevent form submission
                      if (e.key === 'Enter' && e.ctrlKey) {
                        // Allow Ctrl+Enter for new lines
                        return;
                      }
                      // Prevent form submission on Enter
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.stopPropagation();
                      }
                    }}
                    className="min-h-32 font-mono text-sm"
                  />
                </div>
              )}

              {/* Test Button */}
              <Button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  testApi();
                }}
                disabled={isLoading || !endpoint.trim()}
                className="w-full"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Testing API...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Play className="h-4 w-4" />
                    Test API Endpoint
                  </div>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="results" className="space-y-4">
          {testResult ? (
            <div className="space-y-4">
              {/* Test Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {testResult.success ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                    Test Results
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold">{testResult.statusCode}</div>
                      <div className="text-sm text-gray-500">Status Code</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{testResult.responseTime}ms</div>
                      <div className="text-sm text-gray-500">Response Time</div>
                    </div>
                                         <div className="text-center">
                       <div className="text-2xl font-bold">
                         {formatResponseSize(testResult.responseBody)}
                       </div>
                       <div className="text-sm text-gray-500">Response Size</div>
                     </div>
                    <div className="text-center">
                      <Badge className={getStatusColor(testResult.statusCode)}>
                        {testResult.success ? "Success" : "Failed"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Request Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Code className="h-5 w-5" />
                    Request Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>
                      <Label className="text-sm font-medium">URL</Label>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="flex-1 px-2 py-1 bg-gray-100 rounded text-sm">
                          {testResult.requestDetails.url}
                        </code>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => copyToClipboard(testResult.requestDetails.url, "URL")}
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Copy URL</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm font-medium">Headers</Label>
                      <div className="mt-1 p-2 bg-gray-100 rounded text-sm font-mono text-wrap">
                        {Object.entries(testResult.requestDetails.headers).map(([key, value]) => (
                          <div key={key} className="whitespace-pre-wrap break-words">
                            {key}: {value}
                          </div>
                        ))}
                      </div>
                    </div>

                    {testResult.requestDetails.body && (
                      <div>
                        <Label className="text-sm font-medium">Request Body</Label>
                        <div className="mt-1 p-2 bg-gray-100 rounded text-sm font-mono max-h-32 overflow-y-auto">
                          {testResult.requestDetails.body}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Response Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Response Details
                    <div className="flex gap-2 ml-auto">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setShowResponseBody(!showResponseBody);
                        }}
                      >
                        {showResponseBody ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          downloadResponse();
                        }}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Response Headers - Only show for failed requests */}
                    {shouldShowResponseHeaders() && (
                    <div>
                      <Label className="text-sm font-medium">Response Headers</Label>
                      <div className="mt-1 p-2 bg-gray-100 rounded text-sm font-mono max-h-32 overflow-y-auto">
                        {Object.entries(testResult.responseHeaders).map(([key, value]) => (
                          <div key={key}>
                            {key}: {value}
                          </div>
                        ))}
                      </div>
                    </div>
                    )}

                    {/* Response Body */}
                    {showResponseBody && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Label className="text-sm font-medium">Response Body</Label>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    copyToClipboard(testResult.responseBody, "Response Body");
                                  }}
                                >
                                  <Copy className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Copy Response Body</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                                                 <div className="mt-1 p-3 bg-gray-100 rounded text-sm font-mono max-h-96 overflow-y-auto border">
                           {testResult.responseBody ? (
                             <>
                               {testResult.responseBody.includes('[TRUNCATED:') && (
                                 <div className="mb-3 p-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-800">
                                   <div className="flex items-center gap-2">
                                     <AlertTriangle className="h-3 w-3" />
                                     <span className="font-medium">Response Truncated</span>
                                   </div>
                                   <p className="mt-1">This response was truncated for storage. Full response was available during the original test.</p>
                                 </div>
                               )}
                               {(testResult.responseBody.includes('_truncationInfo') || testResult.responseBody.includes('_displayInfo')) && (
                                 <div className="mb-3 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-800">
                                   <div className="flex items-center gap-2">
                                     <AlertTriangle className="h-3 w-3" />
                                     <span className="font-medium">Arrays Truncated</span>
                                   </div>
                                   <p className="mt-1">
                                     {testResult.responseBody.includes('_displayInfo') 
                                       ? 'Large arrays were truncated for display (keeping first 2 items) while preserving the complete data structure for processing.'
                                       : 'Large arrays were intelligently truncated (keeping first 2 items) for storage efficiency while preserving data structure.'
                                     }
                                   </p>
                                 </div>
                               )}
                               <pre className="whitespace-pre-wrap break-words">{testResult.responseBody}</pre>
                             </>
                           ) : (
                             <span className="text-gray-500 italic">No response body</span>
                           )}
                         </div>
                      </div>
                    )}

                    {/* Error Details */}
                    {testResult.error && (
                      <div>
                        <Label className="text-sm font-medium text-red-600">Error Details</Label>
                        <div className="mt-1 p-2 bg-red-50 border border-red-200 rounded text-sm">
                          {testResult.error}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Clock className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Test Results</h3>
                <p className="text-sm text-gray-500 text-center">
                  Run an API test to see the results here
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
} 