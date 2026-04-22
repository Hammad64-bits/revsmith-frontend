import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Integration, IntegrationAction } from "../types";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useToast } from "@/components/ui/use-toast";
import { useUser } from "@/app/context/UserContext";
import { fastApiRestApiService } from "@/server-side-logic/service/fast-api.rest-api.service";
import { waitUntil } from "@vercel/functions";
interface ShopifyPublicModalProps {
  integration: Integration | null;
  open: boolean;
  onClose: () => void;
  onToggleAction: (integrationId: string, actionId: string, enabled: boolean) => void;
  togglingActions?: Record<string, boolean>;
  agentId: string;
  onDomainChange: (domain: string) => void;
}

export function ShopifyPublicModal({ 
  integration, 
  open, 
  onClose, 
  onToggleAction,
  togglingActions = {},
  agentId,
  onDomainChange
}: ShopifyPublicModalProps) {
  const [domain, setDomain] = useState("");
  const [parsedDomain, setParsedDomain] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const {supabase, loading: contextLoading} = useUser()

  useEffect(() => {
    if (open && integration) {
      const loadExistingData = async () => {
        if (!supabase) return;
        
        try {
          const { data: integrationData } = await supabase
            .from('integration')
            .select('metadata')
            .eq('agent_id', agentId)
            .eq('apps', 'shopify_public')
            .eq('type', 'external')
            .single();

                  if (integrationData?.metadata?.tool_params?.domain) {
                    const existingDomain = integrationData.metadata.tool_params.domain;
                    setDomain(existingDomain);
                    setParsedDomain(parseDomain(existingDomain));
                  }

        } catch (error) {
          console.error('Error loading existing data:', error);
        }
      };

      loadExistingData();
    }
  }, [open, integration, agentId]);

  // Domain parser function to extract clean domain from URLs
  const parseDomain = (input: string): string => {
    if (!input.trim()) return '';
    
    let cleanInput = input.trim();
    
    cleanInput = cleanInput.replace(/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//, '');
    
    cleanInput = cleanInput.replace(/^www\./, '');
    
    cleanInput = cleanInput.split('/')[0];
    cleanInput = cleanInput.split('?')[0];
    cleanInput = cleanInput.split('#')[0];
    
    cleanInput = cleanInput.split(':')[0];
    
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?)*$/;
    
    if (!domainRegex.test(cleanInput)) {
      return input.trim();
    }
    
    return cleanInput.toLowerCase();
  };

  const handleDomainChange = (value: string) => {
    setDomain(value);
    setParsedDomain(parseDomain(value));
  };

  const handleSaveDomain = async () => {
    if (!domain.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a domain.",
        variant: "destructive",
      });
      return;
    }

    if (parsedDomain !== domain.trim()) {
      toast({
        title: "Domain Parsed",
        description: `Domain extracted: "${parsedDomain}"`,
        variant: "default",
      });
    }

    if (!supabase) {
      console.error('Error saving domain: Supabase client not ready');
      return;
    }
    
    setIsSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast({
          title: "Error",
          description: "User not authenticated. Please try again.",
          variant: "destructive",
        });
        return;
      }

      const userOrganizationId = user.user_metadata?.organization_id;
      if (!userOrganizationId) {
        toast({
          title: "Error",
          description: "Organization ID not found. Please try again.",
          variant: "destructive",
        });
        return;
      }

              const metadata = {
                tool_params: {
                  domain: parsedDomain
                },
                public_tools: true
              };

      const { data: existingIntegration } = await supabase
        .from('integration')
        .select('id')
        .eq('agent_id', agentId)
        .eq('apps', 'shopify_public')
        .eq('type', 'external')
        .single();

      if (existingIntegration) {
        const { error } = await supabase
          .from('integration')
          .update({ metadata })
          .eq('id', existingIntegration.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('integration')
          .insert({
            apps: 'shopify_public',
            agent_id: agentId,
            type: 'external',
            description: 'Use this when the user intends to get the information regarding their orders, products or store details from a public Shopify store.',
            organization_id: userOrganizationId,
            user_id: user.id,
            is_active: true,
            metadata: metadata
          });

        if (error) throw error;
      }
      waitUntil(fastApiRestApiService.removeAppfromCache(agentId, 'shopify_public'))

              toast({
                title: "Success",
                description: `Shopify Public domain "${parsedDomain}" saved successfully!`,
                variant: "default",
              });

              onDomainChange(parsedDomain);
      
    } catch (error) {
      console.error('Error saving domain:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save domain. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!integration) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-white border border-gray-200">
        <DialogHeader className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-white border border-gray-200 p-2">
              <Image
                src={integration.logo || "/logos/shopify.svg"}
                alt={`${integration.name} logo`}
                width={32}
                height={32}
                className="object-contain"
              />
            </div>
            <div>
              <DialogTitle className="text-2xl font-bold text-gray-900">
                {integration.name}
              </DialogTitle>
              <p className="text-gray-600 mt-1 text-sm">
                {integration.description}
              </p>
            </div>
          </div>
          
          <Separator />
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Store Configuration
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                Enter your Shopify store domain to enable public store data access
              </p>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="shopify-domain" className="text-sm font-medium text-gray-700">
                    Store Domain
                  </Label>
                  <div className="flex gap-2 mt-1">
                            <Input
                              id="shopify-domain"
                              placeholder="example.com or https://www.example.com"
                              value={domain}
                              onChange={(e) => handleDomainChange(e.target.value)}
                              className="flex-1"
                            />
                    <Button
                      onClick={handleSaveDomain}
                      disabled={isSaving || !domain.trim()}
                      className="px-4"
                    >
                      {isSaving ? (
                        <div className="flex items-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          <span>Saving...</span>
                        </div>
                      ) : (
                        "Save"
                      )}
                    </Button>
                  </div>
                          <p className="text-xs text-gray-500 mt-1">
                            Enter your Shopify store domain (e.g., "example.com" or "https://www.mystore.com")
                          </p>
                </div>
              </div>
            </div>
          </div>
          
          <Separator />
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                Available Actions
              </h3>
              <Badge variant="secondary" className="text-xs">
                {integration.actions.filter(a => a.enabled).length} of {integration.actions.length} enabled
              </Badge>
            </div>
            
            <div className="space-y-3">
              {integration.actions.map((action) => (
                <div
                  key={action.id}
                  className={cn(
                    "flex items-center justify-between p-4 rounded-lg border transition-all duration-200",
                    domain.trim() 
                      ? "bg-gray-50 border-gray-200 hover:bg-gray-100" 
                      : "bg-gray-30 border-gray-200 opacity-50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-gray-900">
                          {action.name}
                        </h4>
                        <Badge 
                          variant="secondary" 
                          className={cn(
                            "text-xs font-medium",
                            "bg-gray-100 text-gray-700 border-gray-200"
                          )}
                        >
                          {action.description}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={action.enabled}
                      onCheckedChange={(checked) => onToggleAction(integration.id, action.id, checked)}
                      disabled={!domain.trim() || togglingActions[`${integration.id}-${action.id}`] || false}
                    />
                    {togglingActions[`${integration.id}-${action.id}`] && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
                    )}
                  </div>
                </div>
              ))}
            </div>
            
            {!domain.trim() && (
              <div className="text-center py-4">
                <p className="text-sm text-gray-500">
                  Please enter a store domain to enable actions
                </p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
