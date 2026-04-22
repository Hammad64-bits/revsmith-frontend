'use client'
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { createClient } from "../../supabase/client";
import { useToast } from "@/components/ui/use-toast";

export function MessengerConnectModal({
  isOpen,
  onClose,
  currentAgentId
}: {
  isOpen: boolean;
  onClose: () => void;
  currentAgentId: string;
}) {
  const [agents, setAgents] = useState<any[]>([]);

  const [isLoading, setIsLoading] = useState(false);

  const { toast } = useToast();

  const handleConnect = () => {
    window.location.href = `/api/auth/messenger/protected?agentId=${currentAgentId}`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Connect Messenger</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2 text-center">
            <label htmlFor="agent-select" className="text-sm font-medium">Want to connect <span className="text-primary">Messenger</span> to your account?</label>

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