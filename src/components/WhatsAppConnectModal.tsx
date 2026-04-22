// components/WhatsAppConnectModal.tsx
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "../../supabase/client";
import { useToast } from "@/components/ui/use-toast";

export function WhatsAppConnectModal({ 
  isOpen, 
  onClose,
  currentAgentId
}: { 
  isOpen: boolean; 
  onClose: () => void;
  currentAgentId: string;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [existingConnection, setExistingConnection] = useState<any>(null);
  const { toast } = useToast();
  const supabase = createClient();
  console.log(currentAgentId, "currentAgentId");
  // Check for existing WhatsApp connections
  useEffect(() => {
      async function checkExistingConnections() {
        const { data: { session } } = await supabase.auth.getSession();
        console.log(session, "session");
        if (!session) {
          return;
        }
        const { data: connections, error } = await supabase
        .from('whatsapp_business_accounts')
        .select('*')
        .eq('user_id', session.user.id);
        console.log( "connections", connections);
      
      if (!error && connections && connections.length > 0) {
        setExistingConnection(connections);
      }
      
    }
    
    if (isOpen) {
      checkExistingConnections();
    }
  }, [isOpen]);

  
  const handleConnect = async () => {
    
    try {
      setIsLoading(true);
      
      // Call API to get WhatsApp OAuth URL with agent ID as state
      const response = await fetch(`/api/auth/whatsapp/protected?agentId=${currentAgentId}`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to get WhatsApp authorization URL');
      }
      
      // Redirect to WhatsApp OAuth
      window.location.href = data.url;
    } catch (error) {
      console.error('Error starting WhatsApp connection:', error);
      toast({
        title: "Connection Failed",
        description: error instanceof Error ? error.message : "Failed to start WhatsApp connection",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Connect WhatsApp</DialogTitle>
        </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2 text-center">
              <label htmlFor="agent-select" className="text-sm font-medium">Want to connect <span className="text-primary">WhatsApp</span> to your account?</label>
              
            </div>
            
            <Button 
              onClick={handleConnect} 
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? 'Connecting...' : 'Connect'}
            </Button>
          </div>
      </DialogContent>
    </Dialog>
  );
}