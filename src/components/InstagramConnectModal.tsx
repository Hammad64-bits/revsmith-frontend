import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "../../supabase/client";
import { useToast } from "@/components/ui/use-toast";

export function InstagramConnectModal({
  isOpen,
  onClose,
  currentAgentId
}: {
  isOpen: boolean;
  onClose: () => void;
  currentAgentId: string;
}) {
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>(currentAgentId);
  const [isLoading, setIsLoading] = useState(false);
  const [existingConnection, setExistingConnection] = useState<any>(null);
  const { toast } = useToast();
  const supabase = createClient();

  // Check for existing Instagram connections
  useEffect(() => {
    async function checkExistingConnections() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        return;
      }
      const { data: connections, error } = await supabase
        .from('instagram_accounts')
        .select('*')
        .eq('user_id', session.user.id);

      if (!error && connections && connections.length > 0) {
        setExistingConnection(connections);
      }

      // Fetch available agents
      const { data: agentsData } = await supabase
        .from('agents')
        .select('id, name')
        .eq('user_id', session.user.id);

      if (agentsData) {
        setAgents(agentsData);
      }
    }

    if (isOpen) {
      checkExistingConnections();
    }
  }, [isOpen]);

  const handleConnect = async () => {
    if (!selectedAgentId) {
      toast({
        title: "Error",
        description: "Please select an agent to connect",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsLoading(true);

      // Call API to get Instagram OAuth URL with agent ID as state
      const response = await fetch(`/api/auth/instagram/protected?agentId=${selectedAgentId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get Instagram authorization URL');
      }

      // Redirect to Instagram OAuth
      window.location.href = data.url;
    } catch (error) {
      console.error('Error starting Instagram connection:', error);
      toast({
        title: "Connection Failed",
        description: error instanceof Error ? error.message : "Failed to start Instagram connection",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Connect Instagram</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2 text-center">
            <label htmlFor="agent-select" className="text-sm font-medium">Want to connect <span className="text-primary">Instagram</span> to your account?</label>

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