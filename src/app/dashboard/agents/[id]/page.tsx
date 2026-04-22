"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "../../../../../supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tables } from "@/types/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { redirect } from "next/navigation";
type Agent = Tables<"agents"> & {
  name: string;
};

export default function AgentDetailsPage({ params }: { params: { id: string } }) {
  const [agent, setAgent] = useState<Agent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchAgentDetails = async () => {
      try {
        const supabase = createClient();
console.log("somehting")
        // Get current user
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setIsLoading(false);
          return redirect("/sign-in");
        }

        // Fetch agent details
        const { data, error } = await supabase
          .from("agents")
          .select("*")
          .eq("id", params.id)
          .eq("user_id", user.id)
          .single();

        if (error) throw error;
        setAgent(data);
      } catch (error) {
        console.error("Error fetching agent details:", error);
        toast.error("Failed to load agent details");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAgentDetails();
  }, [params.id]);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this agent? This action cannot be undone.")) {
      return;
    }

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("agents")
        .delete()
        .eq("id", params.id);

      if (error) throw error;

      toast.success("Agent deleted successfully");
      router.push("/dashboard/agents");
    } catch (error) {
      console.error("Error deleting agent:", error);
      toast.error("Failed to delete agent");
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto p-6">
          <div className="text-center py-8">Loading agent details...</div>
        </div>
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="max-w-5xl mx-auto p-6">
          <div className="text-center py-8">Agent not found</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-5xl mx-auto space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="rounded-full hover:bg-gray-100"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{agent.name}</h1>
              <p className="text-muted-foreground">
                Created on {new Date(agent.created_at || "").toLocaleDateString()} at{" "}
                {new Date(agent.created_at || "").toLocaleTimeString()}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/dashboard/agents/${params.id}/edit`}>
              <Button variant="outline" className="flex items-center gap-2">
                <Pencil className="h-4 w-4" />
                Edit Agent
              </Button>
            </Link>
            <Button
              variant="destructive"
              onClick={handleDelete}
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Delete Agent
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Agent Overview Card */}
          <Card className="lg:col-span-2">
            <CardHeader className="border-b">
              <CardTitle className="text-xl">Agent Overview</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-medium text-muted-foreground">Name</h3>
                  <p className="text-lg font-medium">{agent.name}</p>
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-medium text-muted-foreground">Knowledge Base</h3>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500" />
                    <p className="text-lg font-medium">Connected</p>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-medium text-muted-foreground">Welcome Message</h3>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-700">{agent.welcome_message}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions Card */}
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="text-xl">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <Button className="w-full justify-start" variant="outline">
                <Link href={`/dashboard/agents/${params.id}/playground`} className="flex items-center gap-2 w-full">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-message-square"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                  Test Chat
                </Link>
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <Link href={`/dashboard/agents/${params.id}/analytics`} className="flex items-center gap-2 w-full">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-bar-chart-2"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>
                  View Analytics
                </Link>
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <Link href={`/dashboard/agents/${params.id}/embed`} className="flex items-center gap-2 w-full">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-code"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                  Get Embed Code
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Configuration Card */}
          <Card className="lg:col-span-3">
            <CardHeader className="border-b">
              <CardTitle className="text-xl">Configuration</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <div className="space-y-1">
                <h3 className="text-sm font-medium text-muted-foreground">Main Prompt</h3>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-700 whitespace-pre-wrap">{agent.main_prompt}</p>
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-medium text-muted-foreground">Special Instructions</h3>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-700 whitespace-pre-wrap">{agent.special_instructions}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 