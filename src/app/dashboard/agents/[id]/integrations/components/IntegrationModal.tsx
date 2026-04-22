import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Integration, IntegrationAction } from "../types";
import { Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useToast } from "@/components/ui/use-toast";

interface IntegrationModalProps {
  integration: Integration | null;
  open: boolean;
  onClose: () => void;
  onEnableIntegration: (integrationId: string, enabled: boolean) => void;
  onToggleAction: (integrationId: string, actionId: string, enabled: boolean) => void;
  togglingActions?: Record<string, boolean>;
  agentId: string;
}

export function IntegrationModal({ 
  integration, 
  open, 
  onClose, 
  onEnableIntegration, 
  onToggleAction,
  togglingActions = {},
  agentId
}: IntegrationModalProps) {
  const [isEnabling, setIsEnabling] = useState(false);
  const { toast } = useToast();

  if (!integration) return null;

  const handleEnableIntegration = async () => {
    setIsEnabling(true);
    // Call the parent handler which will handle closing the modal and opening Nango UI
    await onEnableIntegration(integration.id, !integration.enabled);
    setIsEnabling(false);
  };

  const handleConfigure = () => {
    // Navigate to the configure page instead of opening dialog
    window.location.href = `/dashboard/agents/${agentId}/integrations/${integration.id}/configure`;
  };




  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-white border border-gray-200">
        <DialogHeader className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-white border border-gray-200 p-2">
              <Image
                src={integration.logo || "/logos/logo.png"}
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
          {/* Integration Toggle */}
          <div className="space-y-4">
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Enable Integration
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Connect your {integration.name} account to enable AI actions
                </p>
                
                {/* Button row - Configure and Connect/Disconnect on same horizontal level */}
                <div className="flex items-center gap-3">
                  {/* Configure button positioned to the left when integration is enabled */}
                  {integration.showConfigure && integration.enabled && (
                    <Button 
                      variant="outline"
                      className="gap-2"
                      onClick={handleConfigure}
                    >
                      <Settings className="w-4 h-4" />
                      Configure
                    </Button>
                  )}
                  
                  {/* Connect/Disconnect button */}
                  <Button 
                    variant={integration.enabled ? "secondary" : "default"}
                    onClick={handleEnableIntegration}
                    disabled={isEnabling}
                    className="gap-2"
                  >
                    {isEnabling ? (
                      <>
                        <div className="w-4 h-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        {integration.enabled ? "Disconnecting..." : "Connecting..."}
                      </>
                    ) : (
                      <>
                        <Settings className="w-4 h-4" />
                        {integration.enabled ? "Disconnect" : "Connect"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
          
          <Separator />
          
          {/* Actions */}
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
                    integration.enabled 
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
                            // Handle any text value with a default gray style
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
                      disabled={!integration.enabled || togglingActions[`${integration.id}-${action.id}`] || false}
                    />
                    {togglingActions[`${integration.id}-${action.id}`] && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          

        </div>
      </DialogContent>
    </Dialog>
  );
} 