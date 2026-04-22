"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Settings, FileText, Database, Calendar, ShoppingCart, MessageSquare } from "lucide-react";
import { createClient } from "../../../../../../../../supabase/client";
import { useToast } from "@/hooks/use-toast";
import { GooglePicker } from "@/components/GooglePicker";
import DashboardLayout from "@/components/dashboard-layout";
import { Integration } from "../../types";
import { fastApiRestApiService } from "@/server-side-logic/service/fast-api.rest-api.service";
import { waitUntil } from "@vercel/functions";

// Configuration interface for Google Sheets
interface GoogleSheetsConfig {
  prompt: string;
  spreadsheetId: string;
  sheetName: string;
  columnSchema: Record<string, { type: string; description: string; required: boolean }>;
  customFields: Array<{ key: string; value: string; description: string }>;
}

// Configuration interface for Shopify
interface ShopifyConfig {
  storeUrl: string;
  apiVersion: string;
  webhookUrl: string;
  autoSyncProducts: boolean;
  syncInterval: number;
  customFields: Array<{ key: string; value: string; description: string }>;
}

// Configuration interface for Freshdesk
interface FreshdeskConfig {
  domain: string;
  apiKey: string;
  ticketPriority: 'low' | 'medium' | 'high' | 'urgent';
  autoAssign: boolean;
  defaultGroup: string;
  customFields: Array<{ key: string; value: string; description: string }>;
}

// Configuration interface for other integrations (future-proofing)
interface IntegrationConfig {
  [key: string]: any;
}

export default function ConfigureIntegrationPage() {
  const params = useParams();
  const router = useRouter();
  const agentId = params.id as string;
  const integrationId = params.integrationId as string;

  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const [integration, setIntegration] = useState<Integration | null>(null);
  const [loading, setLoading] = useState(true);

  // State for Google Sheets configuration
  const [sheetsConfig, setSheetsConfig] = useState<GoogleSheetsConfig>({
    prompt: "",
    spreadsheetId: "",
    sheetName: "",
    columnSchema: {},
    customFields: []
  });

  // State for Google Picker
  const [accessToken, setAccessToken] = useState<string>("");
  const [apiKey, setApiKey] = useState<string>("");
  const [isLoadingToken, setIsLoadingToken] = useState(false);

  // State for Google Sheets UI
  const [availableSheets, setAvailableSheets] = useState<any[]>([]);
  const [availableColumns, setAvailableColumns] = useState<string[]>([]);
  const [loadingSheets, setLoadingSheets] = useState<{
    sheets: boolean;
    columns: boolean;
  }>({
    sheets: false,
    columns: false
  });

  // State for Shopify configuration
  const [shopifyConfig, setShopifyConfig] = useState<ShopifyConfig>({
    storeUrl: "",
    apiVersion: "2024-01",
    webhookUrl: "",
    autoSyncProducts: true,
    syncInterval: 15,
    customFields: []
  });

  // State for Freshdesk configuration
  const [freshdeskConfig, setFreshdeskConfig] = useState<FreshdeskConfig>({
    domain: "",
    apiKey: "",
    ticketPriority: 'medium',
    autoAssign: true,
    defaultGroup: "",
    customFields: []
  });

  // Generic configuration state for other integrations
  const [genericConfig, setGenericConfig] = useState<IntegrationConfig>({});

  // Load integration data
  useEffect(() => {
    const loadIntegrationData = async () => {
      try {
        setLoading(true);

        // Here you would load the integration details based on integrationId
        // For now, I'll create a mock integration based on the integrationId
        const mockIntegration: Integration = {
          id: integrationId,
          name: integrationId.charAt(0).toUpperCase() + integrationId.slice(1),
          description: `Configure ${integrationId} integration`,
          icon: "🔧",
          color: "#6B7280",
          enabled: false,
          category: "custom",
          actions: [],
          showConfigure: true
        };

        setIntegration(mockIntegration);

        // Load existing configuration if available
        await loadExistingConfiguration();

        if (integrationId === 'google-sheets') {
          await fetchGoogleCredentials();
        }
      } catch (error) {
        console.error('Error loading integration:', error);
        toast({
          title: "Error",
          description: "Failed to load integration configuration.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (agentId && integrationId) {
      loadIntegrationData();
    }
  }, [agentId, integrationId]);

  // Load existing configuration from database
  const loadExistingConfiguration = async () => {
    try {
      const supabase = createClient();

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // For Google Sheets, load existing configuration
      if (integrationId === 'google-sheets') {
        // First, find the integration record
        const { data: integrationData, error: integrationError } = await supabase
          .from('integration')
          .select('id')
          .eq('agent_id', agentId)
          .eq('type', 'external')
          .eq('apps', 'google-sheets')
          .single();

        if (integrationError || !integrationData) {
          console.log('No existing integration found');
          return;
        }

        // Get the external_integration_tool record
        const { data: toolData, error: toolError } = await supabase
          .from('external_integration_tool')
          .select('metadata')
          .eq('integration_id', integrationData.id)
          .eq('user_id', user.id)
          .single();

        if (toolError || !toolData || !toolData.metadata) {
          console.log('No existing tool configuration found');
          return;
        }

        console.log('Loaded existing metadata:', toolData.metadata);

        // Parse the metadata and populate the form
        const metadata = toolData.metadata;

        // Handle both old and new metadata formats
        let prompt = "";
        let schema = null;

        if (metadata.prompt !== undefined) {
          // New format with separate prompt and schema
          prompt = metadata.prompt || "";
          schema = metadata.schema || metadata; // fallback to root if schema not found
        } else {
          // Old format - schema is at root level
          prompt = "";
          schema = metadata;
        }

        setSheetsConfig(prev => ({
          ...prev,
          prompt: prompt,
          spreadsheetId: schema?.spreadsheet_id || "",
          sheetName: schema?.sheet_name || "",
          columnSchema: schema?.columns?.properties ? Object.entries(schema.columns.properties).reduce((acc, [key, value]: [string, any]) => {
            acc[key] = {
              type: value.type || 'string',
              description: value.description || '',
              required: schema.columns.required?.includes(key) || false
            };
            return acc;
          }, {} as Record<string, { type: string; description: string; required: boolean }>) : {}
        }));
      }
    } catch (error) {
      console.error('Error loading existing configuration:', error);
    }
  };

  // Fetch Google access token and API key
  const fetchGoogleCredentials = async () => {
    setIsLoadingToken(true);
    try {
      console.log('Fetching Google credentials for agentId:', agentId);

      // Get access token
      const tokenResponse = await fetch('/api/integration/protected/google-sheets/get-access-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ agentId: agentId }),
      });

      console.log('Token response status:', tokenResponse.status);

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        console.error('Token response error:', errorText);
        throw new Error(`Failed to fetch access token: ${tokenResponse.status} ${errorText}`);
      }

      const tokenData = await tokenResponse.json();
      console.log('Token data received:', tokenData);

      if (!tokenData) {
        console.error('No token data in response:', tokenData);
        throw new Error('No access token received from API');
      }

      // Handle both object format { access_token: "..." } and direct string format
      const accessTokenValue = typeof tokenData === 'string' ? tokenData : tokenData.access_token;

      if (!accessTokenValue) {
        console.error('No access_token in response:', tokenData);
        throw new Error('No access token received from API');
      }

      setAccessToken(accessTokenValue);
      console.log('Access token set:', accessTokenValue.substring(0, 20) + '...');

      // Get API key from environment
      const apiKeyValue = process.env.NEXT_PUBLIC_GOOGLE_API_KEY || "";
      console.log('API key:', apiKeyValue);
      setApiKey(apiKeyValue);
      console.log('API key set:', apiKeyValue ? 'Present' : 'Missing');

    } catch (error) {
      console.error('Error fetching Google credentials:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch Google credentials. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingToken(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let configData;

      switch (integrationId.toLowerCase()) {
        case 'google-sheets':
          // Transform columnSchema to the required metadata format
          const requiredColumns = Object.entries(sheetsConfig.columnSchema)
            .filter(([_, config]) => config.required)
            .map(([columnName, _]) => columnName);

          const properties: Record<string, { type: string; description: string }> = {};
          Object.entries(sheetsConfig.columnSchema).forEach(([columnName, config]) => {
            properties[columnName] = {
              type: config.type,
              description: config.description || `Data for column: ${columnName}`
            };
          });

          const metadata = {
            columns: {
              type: "object",
              required: requiredColumns,
              properties: properties
            },
            sheet_name: sheetsConfig.sheetName,
            spreadsheet_id: sheetsConfig.spreadsheetId,
            prompt: sheetsConfig.prompt
          };

          console.log('Transformed metadata for Google Sheets:', metadata);

          configData = {
            ...sheetsConfig,
            metadata: metadata
          };
          break;
        case 'shopify':
          configData = shopifyConfig;
          break;
        case 'freshdesk':
          configData = freshdeskConfig;
          break;
        default:
          configData = genericConfig;
      }

      // Save to database
      await saveConfigurationToDatabase(configData, integrationId.toLowerCase());

      toast({
        title: "Configuration Saved",
        description: `${integration?.name} configuration has been saved successfully.`,
      });

      // Navigate back to integrations page
      router.push(`/dashboard/agents/${agentId}/integrations`);
    } catch (error) {
      console.error('Error saving configuration:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save configuration. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const saveConfigurationToDatabase = async (configData: any, integrationType: string) => {
    const supabase = createClient();

    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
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

    // For Google Sheets, we need to save the metadata to external_integration_tool
    if (integrationType === 'google-sheets') {
      // First, find or create the integration record
      const { data: integrationData, error: integrationError } = await supabase
        .from('integration')
        .select('id')
        .eq('agent_id', agentId)
        .eq('type', 'external')
        .eq('apps', 'google-sheets')
        .single();

      let integrationDbId;

      if (integrationError || !integrationData) {
        // Create new integration record
        const { data: newIntegration, error: createError } = await supabase
          .from('integration')
          .insert({
            agent_id: agentId,
            organization_id: userData.organization_id,
            type: 'external',
            apps: 'google-sheets'
          })
          .select('id')
          .single();

        if (createError || !newIntegration) {
          throw new Error("Failed to create integration record");
        }

        integrationDbId = newIntegration.id;
      } else {
        integrationDbId = integrationData.id;
      }

      // Check if external_integration_tool record exists for this integration
      const { data: existingTool, error: toolCheckError } = await supabase
        .from('external_integration_tool')
        .select('id')
        .eq('integration_id', integrationDbId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (toolCheckError) {
        throw new Error("Failed to check existing tool configuration");
      }

      if (existingTool) {
        // Update existing record
        const { error: updateError } = await supabase
          .from('external_integration_tool')
          .update({
            metadata: configData.metadata
          })
          .eq('id', existingTool.id);

        if (updateError) {
          throw new Error("Failed to update tool configuration");
        }
      } else {
        // Get the action ID for 'create_new_row'
        const { data: actionData, error: actionError } = await supabase
          .from('external_action')
          .select('id')
          .eq('action_name', 'create_new_row')
          .single();

        if (actionError || !actionData) {
          throw new Error("Failed to find 'create_new_row' action");
        }

        // Create new record
        const { error: insertError } = await supabase
          .from('external_integration_tool')
          .insert({
            integration_id: integrationDbId,
            action_id: actionData.id,
            user_id: user.id,
            organization_id: userData.organization_id,
            metadata: configData.metadata
          });

        if (insertError) {
          throw new Error("Failed to create tool configuration");
        }
      }

      // Clear cache for the integration after configuration is saved
      waitUntil(fastApiRestApiService.removeAppfromCache(agentId, integrationType));
    }
  };

  // Google Sheets functions
  const fetchAvailableSheets = async (spreadsheetId: string) => {
    setLoadingSheets(prev => ({ ...prev, sheets: true }));
    try {
      const response = await fetch('/api/integration/protected/google-sheets/get-individual-sheet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agentId: agentId,
          spreadsheetId: spreadsheetId
        }),
      });
      const data = await response.json();

      if (data.sheets) {
        setAvailableSheets(data.sheets);
        // Auto-select the first sheet if available
        if (data.sheets.length > 0) {
          setSheetsConfig(prev => ({ ...prev, sheetName: data.sheets[0].properties.title }));
        }
      }
    } catch (error) {
      console.error('Error fetching sheets:', error);
    } finally {
      setLoadingSheets(prev => ({ ...prev, sheets: false }));
    }
  };

  const fetchAvailableColumns = async (spreadsheetId: string, sheetName: string) => {
    setLoadingSheets(prev => ({ ...prev, columns: true }));
    try {
      const response = await fetch('/api/integration/protected/google-sheets/get-column-names', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agentId: agentId,
          spreadsheetId: spreadsheetId,
          sheetName: sheetName
        }),
      });
      const data = await response.json();
      console.log('Column API Response:', data);

      // Handle both direct array response and object with columnNames property
      let columnNames: string[] = [];

      if (Array.isArray(data)) {
        // Direct array response: ['Task', 'Deadline', 'Status']
        columnNames = data;
        console.log('Direct array response detected:', columnNames);
      } else if (data.columnNames && Array.isArray(data.columnNames)) {
        // Object with columnNames property: { columnNames: ['Task', 'Deadline', 'Status'] }
        columnNames = data.columnNames;
        console.log('Object with columnNames property detected:', columnNames);
      } else {
        console.log('Invalid response format:', data);
        return;
      }

      if (columnNames.length > 0) {
        console.log('Setting available columns:', columnNames);
        setAvailableColumns(columnNames);

        // Generate schema from column names
        const generatedSchema: Record<string, { type: string; description: string; required: boolean }> = {};
        columnNames.forEach((columnName: string) => {
          generatedSchema[columnName] = {
            type: 'string',
            description: `Data for column: ${columnName}`,
            required: false
          };
        });

        console.log('Generated schema:', generatedSchema);
        setSheetsConfig(prev => {
          const newConfig = { ...prev, columnSchema: generatedSchema };
          console.log('Updated sheets config:', newConfig);
          return newConfig;
        });
      } else {
        console.log('No column names found in response');
      }
    } catch (error) {
      console.error('Error fetching columns:', error);
    } finally {
      setLoadingSheets(prev => ({ ...prev, columns: false }));
    }
  };

  // Handle file selection from Google Picker
  const handleFileSelect = (fileId: string, fileName: string) => {
    console.log('📄 File selected from Google Picker:', {
      fileId,
      fileName
    });

    setSheetsConfig(prev => ({ ...prev, spreadsheetId: fileId }));
    // Clear previous sheet and column data
    setAvailableSheets([]);
    setAvailableColumns([]);
    setSheetsConfig(prev => ({ ...prev, sheetName: "", columnSchema: {} }));

    console.log('🧹 Cleared previous sheet and column data');
  };

  // Load sheets when spreadsheet is selected
  useEffect(() => {
    if (sheetsConfig.spreadsheetId) {
      fetchAvailableSheets(sheetsConfig.spreadsheetId);
    }
  }, [sheetsConfig.spreadsheetId]);

  const renderGoogleSheetsConfig = () => {
    return (
      <div className="space-y-6">
        {/* Prompt Configuration */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="sheets-prompt">Integration Prompt</Label>
            <p className="text-xs text-gray-500 mb-2">
              Describe how you want the AI agent to interact with this Google Sheet. This helps the agent understand the context and purpose of the data.
            </p>
            <textarea
              id="sheets-prompt"
              placeholder="e.g., 'This sheet tracks customer inquiries. When adding new entries, ensure all required fields are filled and follow up with customers within 24 hours.'"
              value={sheetsConfig.prompt}
              onChange={(e) => setSheetsConfig(prev => ({ ...prev, prompt: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-h-[80px] resize-y"
              rows={3}
            />
          </div>
        </div>

        {/* Google Picker for Spreadsheet Selection */}
        <div className="space-y-4">
          {isLoadingToken ? (
            <div className="flex items-center justify-center p-8 border border-gray-200 rounded-md">
              <div className="w-6 h-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent mr-3" />
              <span className="text-gray-600">Loading Google credentials...</span>
            </div>
          ) : (
            <GooglePicker
              onFileSelect={handleFileSelect}
              accessToken={accessToken}
              apiKey={apiKey}
              disabled={isLoadingToken}
            />
          )}
        </div>

        {/* Sheet Selection */}
        {sheetsConfig.spreadsheetId && (
          <div className="space-y-4">
            <div>
              <Label>Select Sheet</Label>
              <p className="text-xs text-gray-500 mb-2">
                Choose the specific sheet within the spreadsheet
              </p>
              {loadingSheets.sheets ? (
                <div className="flex items-center justify-center p-4 border border-gray-200 rounded-md">
                  <div className="w-4 h-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent mr-2" />
                  <span className="text-sm text-gray-600">Loading sheets...</span>
                </div>
              ) : availableSheets.length > 0 ? (
                <select
                  value={sheetsConfig.sheetName}
                  onChange={(e) => setSheetsConfig(prev => ({ ...prev, sheetName: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select a sheet...</option>
                  {availableSheets.map((sheet: any) => (
                    <option key={sheet.properties.sheetId} value={sheet.properties.title}>
                      {sheet.properties.title}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-3 text-sm text-gray-500 border border-gray-200 rounded-md">
                  No sheets found in this spreadsheet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Get Columns Button */}
        {sheetsConfig.spreadsheetId && sheetsConfig.sheetName && (
          <div className="space-y-4">
            <Button
              onClick={() => fetchAvailableColumns(sheetsConfig.spreadsheetId, sheetsConfig.sheetName)}
              disabled={loadingSheets.columns}
              className="w-full"
              variant="outline"
            >
              {loadingSheets.columns ? (
                <>
                  <div className="w-4 h-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                  Loading Columns...
                </>
              ) : (
                'Get Column Names'
              )}
            </Button>
          </div>
        )}

        {/* Column Schema Configuration */}
        {sheetsConfig.spreadsheetId && sheetsConfig.sheetName && Object.keys(sheetsConfig.columnSchema).length > 0 && (
          <div className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Column Schema Configuration</Label>
                <div className="text-sm text-gray-500">
                  {Object.keys(sheetsConfig.columnSchema).length} column{Object.keys(sheetsConfig.columnSchema).length !== 1 ? 's' : ''} found
                </div>
              </div>
              <p className="text-sm text-gray-600">
                Configure how each column should be handled by the AI agent. Set descriptions and data types for better integration.
              </p>

              <div className="space-y-3">
                {Object.entries(sheetsConfig.columnSchema).map(([columnName, columnConfig]) => (
                  <div key={columnName} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-3 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="font-medium text-gray-900 truncate break-words">{columnName}</div>
                          <select
                            value={columnConfig.type}
                            onChange={(e) => {
                              setSheetsConfig(prev => ({
                                ...prev,
                                columnSchema: {
                                  ...prev.columnSchema,
                                  [columnName]: {
                                    ...prev.columnSchema[columnName],
                                    type: e.target.value
                                  }
                                }
                              }));
                            }}
                            className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full border-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="string">string</option>
                            <option value="number">number</option>
                            <option value="boolean">boolean</option>
                            <option value="date">date</option>
                            <option value="email">email</option>
                            <option value="url">url</option>
                          </select>
                          {columnConfig.required && (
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
                              className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              placeholder={`Describe what data goes in the "${columnName}" column...`}
                              value={columnConfig.description || ''}
                              onChange={(e) => {
                                setSheetsConfig(prev => ({
                                  ...prev,
                                  columnSchema: {
                                    ...prev.columnSchema,
                                    [columnName]: {
                                      ...prev.columnSchema[columnName],
                                      description: e.target.value
                                    }
                                  }
                                }));
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="h-4 w-4 text-black focus:ring-black focus:ring-2 focus:ring-offset-2 border-gray-300 rounded checked:bg-black checked:border-black"
                            style={{ accentColor: 'black' }}
                            checked={columnConfig.required}
                            onChange={(e) => {
                              setSheetsConfig(prev => ({
                                ...prev,
                                columnSchema: {
                                  ...prev.columnSchema,
                                  [columnName]: {
                                    ...prev.columnSchema[columnName],
                                    required: e.target.checked
                                  }
                                }
                              }));
                            }}
                          />
                          <span className="text-gray-700">Required</span>
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs">i</span>
                  </div>
                  <div className="text-sm text-blue-800">
                    <p className="font-medium mb-1">Column Schema Generated Successfully</p>
                    <p>Configure each column's data type and description to help the AI agent understand and work with your spreadsheet data more effectively.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderShopifyConfig = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="store-url">Store URL</Label>
          <Input
            id="store-url"
            placeholder="your-store.myshopify.com"
            value={shopifyConfig.storeUrl}
            onChange={(e) => setShopifyConfig(prev => ({ ...prev, storeUrl: e.target.value }))}
          />
        </div>
        <div>
          <Label htmlFor="api-version">API Version</Label>
          <Input
            id="api-version"
            placeholder="2024-01"
            value={shopifyConfig.apiVersion}
            onChange={(e) => setShopifyConfig(prev => ({ ...prev, apiVersion: e.target.value }))}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="webhook-url">Webhook URL</Label>
        <Input
          id="webhook-url"
          placeholder="https://your-domain.com/webhooks/shopify"
          value={shopifyConfig.webhookUrl}
          onChange={(e) => setShopifyConfig(prev => ({ ...prev, webhookUrl: e.target.value }))}
        />
        <p className="text-xs text-gray-500 mt-1">
          URL to receive Shopify webhooks for real-time updates
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label>Auto Sync Products</Label>
            <p className="text-xs text-gray-500">Automatically sync product data</p>
          </div>
          <Switch
            checked={shopifyConfig.autoSyncProducts}
            onCheckedChange={(checked) => setShopifyConfig(prev => ({ ...prev, autoSyncProducts: checked }))}
          />
        </div>

        {shopifyConfig.autoSyncProducts && (
          <div>
            <Label htmlFor="shopify-sync-interval">Sync Interval (minutes)</Label>
            <Input
              id="shopify-sync-interval"
              type="number"
              min="5"
              max="1440"
              value={shopifyConfig.syncInterval}
              onChange={(e) => setShopifyConfig(prev => ({ ...prev, syncInterval: parseInt(e.target.value) || 15 }))}
            />
          </div>
        )}
      </div>
    </div>
  );

  const renderFreshdeskConfig = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="domain">Domain</Label>
          <Input
            id="domain"
            placeholder="your-domain.freshdesk.com"
            value={freshdeskConfig.domain}
            onChange={(e) => setFreshdeskConfig(prev => ({ ...prev, domain: e.target.value }))}
          />
        </div>
        <div>
          <Label htmlFor="api-key">API Key</Label>
          <Input
            id="api-key"
            type="password"
            placeholder="Enter your Freshdesk API key"
            value={freshdeskConfig.apiKey}
            onChange={(e) => setFreshdeskConfig(prev => ({ ...prev, apiKey: e.target.value }))}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="ticket-priority">Default Ticket Priority</Label>
          <select
            id="ticket-priority"
            value={freshdeskConfig.ticketPriority}
            onChange={(e) => setFreshdeskConfig(prev => ({ ...prev, ticketPriority: e.target.value as any }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
        <div>
          <Label htmlFor="default-group">Default Group</Label>
          <Input
            id="default-group"
            placeholder="Support Team"
            value={freshdeskConfig.defaultGroup}
            onChange={(e) => setFreshdeskConfig(prev => ({ ...prev, defaultGroup: e.target.value }))}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label>Auto Assign Tickets</Label>
            <p className="text-xs text-gray-500">Automatically assign tickets to agents</p>
          </div>
          <Switch
            checked={freshdeskConfig.autoAssign}
            onCheckedChange={(checked) => setFreshdeskConfig(prev => ({ ...prev, autoAssign: checked }))}
          />
        </div>
      </div>
    </div>
  );

  const renderGenericConfig = () => (
    <div className="space-y-4">
      <div className="text-center py-8 text-gray-500">
        <Settings className="w-12 h-12 mx-auto mb-4 text-gray-300" />
        <p>Configuration options for {integration?.name} will be available soon.</p>
      </div>
    </div>
  );

  const getConfigurationContent = () => {
    switch (integrationId.toLowerCase()) {
      case 'google-sheets':
        return renderGoogleSheetsConfig();
      case 'shopify':
        return renderShopifyConfig();
      case 'freshdesk':
        return renderFreshdeskConfig();
      default:
        return renderGenericConfig();
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-8 pl-8 pr-6 pt-6 pb-12">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
            <div className="space-y-4">
              <div className="h-32 bg-gray-200 rounded"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!integration) {
    return (
      <DashboardLayout>
        <div className="space-y-8 pl-8 pr-6 pt-6 pb-12">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </div>
          <div className="text-center py-12">
            <p className="text-gray-500">Integration not found.</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8 pl-8 pr-6 pt-6 pb-12">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Integrations
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-gray-50 border border-gray-200">
                {integration.logo ? (
                  <img src={integration.logo} alt={`${integration.name} logo`} className="w-6 h-6 object-contain" />
                ) : (
                  <span className="text-lg">{integration.icon}</span>
                )}
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Configure {integration.name}</h1>
                <p className="text-gray-600">{integration.description}</p>
              </div>
            </div>
          </div>
        </div>

        <Separator />

        {/* Configuration Content */}
        <Card>
          <CardHeader>
            <CardTitle>Integration Settings</CardTitle>
          </CardHeader>
          <CardContent>
            {getConfigurationContent()}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex justify-end gap-4">
          <Button
            variant="outline"
            onClick={() => router.back()}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2" />
                Saving...
              </>
            ) : (
              'Save Configuration'
            )}
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
