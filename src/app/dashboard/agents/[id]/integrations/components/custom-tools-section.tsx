"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Wrench, Trash2, Edit, ChevronDown, ChevronUp } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertTriangle } from "lucide-react";
import { AddCustomToolDialog } from './add-tool-dialog';
import { CustomToolSetDialog } from './custom-tool-set-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useUser } from "@/app/context/UserContext";

interface CustomToolsSectionProps {
  agentId: string;
  onToolStatusChange?: (actionName?: string, enabled?: boolean) => void;
  checkActionCapacity?: (actionName: string) => Promise<boolean>;
}

export function CustomToolsSection({ agentId, onToolStatusChange, checkActionCapacity }: CustomToolsSectionProps) {
  const [hasCustomToolSet, setHasCustomToolSet] = useState(false);
  const [customToolSet, setCustomToolSet] = useState<{ id: string; description: string; metadata?: any } | null>(null);
  const [customTools, setCustomTools] = useState<any[]>([]);
  const [deleteToolDialogOpen, setDeleteToolDialogOpen] = useState(false);
  const [toolToDelete, setToolToDelete] = useState<any>(null);
  const [isDeletingTool, setIsDeletingTool] = useState(false);
  const [editToolSetDialogOpen, setEditToolSetDialogOpen] = useState(false);
  const [isCheckingIntegration, setIsCheckingIntegration] = useState(true);
  const [togglingTools, setTogglingTools] = useState<Record<string, boolean>>({}); // Track which tools are being toggled
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const {supabase, loading: contextLoading} = useUser()
  const { toast } = useToast();

  // Check for existing integration on mount
  useEffect(() => {
    const checkExistingIntegration = async () => {
      // Wait for context to be ready
      if (contextLoading || !supabase) {
        return;
      }

      setIsCheckingIntegration(true);
      try {
        
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          console.log("User not authenticated");
          return;
        }

        // Get user's organization first
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('organization_id')
          .eq('id', user.id)
          .single();

        if (userError || !userData) {
          throw new Error("Failed to fetch user organization");
        }

        // Check for existing integration with both agent_id AND organization_id
        const { data: existingIntegration, error: checkError } = await supabase
          .from('integration')
          .select('id, description, metadata')
          .eq('agent_id', agentId)
          .eq('organization_id', userData.organization_id)
          .eq('type', 'custom')
          .single();

        if (checkError && checkError.code !== 'PGRST116') {
          throw new Error("Failed to check existing integration");
        }

        setHasCustomToolSet(!!existingIntegration);
        if (existingIntegration) {
          setCustomToolSet(existingIntegration);
          await fetchCustomTools(existingIntegration.id);
        }
      } catch (error) {
        console.error("Error checking integration:", error);
        toast({
          title: "Error",
          description: "Failed to check existing integration. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsCheckingIntegration(false);
      }
    };

    checkExistingIntegration();
  }, [agentId, toast, supabase, contextLoading]);

  const fetchCustomTools = async (toolsetId: string) => {
    if (!supabase) return;
    
    try {
      const { data: toolsData, error } = await supabase
        .from('custom_integration_tool')
        .select('*')
        .eq('custom_integration_id', toolsetId);
      
      if (error) {
        console.error("Error fetching custom tools:", error);
        return;
      }
      
      setCustomTools(toolsData || []);
    } catch (error) {
      console.error("Error in fetchCustomTools:", error);
    }
  };

  const handleToggleToolStatus = async (toolId: string, isActive: boolean) => {
    // Prevent multiple simultaneous requests for the same tool
    if (togglingTools[toolId] || !supabase) {
      return;
    }

    // If enabling a tool, check subscription capacity first
    if (isActive && checkActionCapacity) {
      const originalTool = customTools.find(tool => tool.id === toolId);
      const toolName = originalTool?.name;
      if (toolName) {
        const hasCapacity = await checkActionCapacity(toolName);
        if (!hasCapacity) {
          // Subscription check will show pricing table, don't proceed with enabling
          return;
        }
      }
    }

    // Mark tool as being toggled
    setTogglingTools(prev => ({ ...prev, [toolId]: true }));

    // Optimistic update - update UI immediately
    const originalTool = customTools.find(tool => tool.id === toolId);
    const toolName = originalTool?.name;
    setCustomTools(prev => 
      prev.map(tool => 
        tool.id === toolId ? { ...tool, is_active: isActive } : tool
      )
    );

    try {
      
      const { error } = await supabase
        .from('custom_integration_tool')
        .update({ is_active: isActive })
        .eq('id', toolId);

      if (error) {
        throw error;
      }

      toast({
        title: isActive ? "Tool Enabled" : "Tool Disabled",
        description: `The tool has been ${isActive ? 'enabled' : 'disabled'} successfully.`,
      });

      // Notify parent component to refresh enabled actions
      if (onToolStatusChange && toolName) {
        onToolStatusChange(toolName, isActive);
      }
    } catch (error) {
      console.error("Error toggling tool status:", error);
      
      // Rollback optimistic update on error
      setCustomTools(prev => 
        prev.map(tool => 
          tool.id === toolId ? { ...tool, is_active: originalTool?.is_active } : tool
        )
      );

      toast({
        title: "Error",
        description: "Failed to update tool status. Please try again.",
        variant: "destructive",
      });
    } finally {
      // Remove from toggling state
      setTogglingTools(prev => {
        const newState = { ...prev };
        delete newState[toolId];
        return newState;
      });
    }
  };

  const handleDeleteTool = async (tool: any) => {
    setToolToDelete(tool);
    setDeleteToolDialogOpen(true);
  };

  const confirmDeleteTool = async () => {
    if (!toolToDelete || !supabase) return;
    
    try {
      setIsDeletingTool(true);
      
      const { error } = await supabase
        .from('custom_integration_tool')
        .delete()
        .eq('id', toolToDelete.id);

      if (error) {
        throw error;
      }

      // Update local state
      setCustomTools(prev => prev.filter(tool => tool.id !== toolToDelete.id));
      
      toast({
        title: "Tool Deleted",
        description: `${toolToDelete.name} has been deleted successfully.`,
      });
      
      // Notify parent component to refresh enabled actions (for deletion, remove from enabled actions)
      if (onToolStatusChange && toolToDelete?.name) {
        onToolStatusChange(toolToDelete.name, false); // false = removing/disabling
      }
      
      setDeleteToolDialogOpen(false);
      setToolToDelete(null);
    } catch (error) {
      console.error("Error deleting tool:", error);
      toast({
        title: "Error",
        description: "Failed to delete tool. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDeletingTool(false);
    }
  };

  const handleToolUpdated = () => {
    // Refresh the tools list after editing
    if (customToolSet) {
      fetchCustomTools(customToolSet.id);
    } else {
      // If no toolset exists yet, check for it again (might have been created)
      const checkForNewToolSet = async () => {
        if (!supabase) return;
        
        try {
          const { data: existingIntegration, error } = await supabase
            .from('integration')
            .select('id, description')
            .eq('agent_id', agentId)
            .eq('type', 'custom')
            .single();

          if (!error && existingIntegration) {
            setCustomToolSet(existingIntegration);
            setHasCustomToolSet(true);
            await fetchCustomTools(existingIntegration.id);
          }
        } catch (error) {
          console.error("Error checking for new toolset:", error);
        }
      };
      
      checkForNewToolSet();
    }

    // Notify parent component to refresh enabled actions
    if (onToolStatusChange) {
      onToolStatusChange();
    }
  };

  const handleEditDescription = () => {
    setEditToolSetDialogOpen(true);
  };

  const handleEditToolSetSuccess = () => {
    setEditToolSetDialogOpen(false);
    // Refresh the tool set data
    const refreshToolSet = async () => {
      if (!supabase) return;
      
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) return;

        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('organization_id')
          .eq('id', user.id)
          .single();

        if (userError || !userData) return;

        const { data: existingIntegration, error: checkError } = await supabase
          .from('integration')
          .select('id, description, metadata')
          .eq('agent_id', agentId)
          .eq('organization_id', userData.organization_id)
          .eq('type', 'custom')
          .single();

        if (!checkError && existingIntegration) {
          setCustomToolSet(existingIntegration);
        }
      } catch (error) {
        console.error("Error refreshing tool set:", error);
      }
    };
    
    refreshToolSet();
  };

  return (
    <>
      {/* Custom Actions Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Custom Actions {customTools.length > 0 && `(${customTools.length})`}
          </h2>
          <div className="flex items-center gap-3">
            {contextLoading || isCheckingIntegration ? (
              <Button disabled className="flex items-center gap-2 bg-black text-white hover:bg-gray-800">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                {contextLoading ? "Loading..." : "Checking..."}
              </Button>
            ) : hasCustomToolSet ? (
              <AddCustomToolDialog 
                onToolAdded={handleToolUpdated}
                checkActionCapacity={checkActionCapacity}
              />
            ) : (
              <CustomToolSetDialog 
                agentId={agentId}
                onSuccess={handleToolUpdated}
              />
            )}
          </div>
        </div>
           
        {/* Toolset Description */}
        {hasCustomToolSet && customToolSet && customTools.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="font-medium text-blue-900">Toolset Guidelines</h3>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleEditDescription}
                      className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded transition-colors"
                      title="Edit description"
                    >
                      <Edit className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                      className="p-1 text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded transition-colors"
                      title={isDescriptionExpanded ? "Collapse" : "Expand"}
                    >
                      {isDescriptionExpanded ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="text-blue-800 text-sm leading-relaxed">
                  {customToolSet.description ? (
                    <div 
                      className={`whitespace-pre-wrap ${
                        isDescriptionExpanded 
                          ? '' 
                          : 'line-clamp-2 overflow-hidden'
                      }`}
                      style={!isDescriptionExpanded ? {
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      } : {}}
                    >
                      {customToolSet.description}
                    </div>
                  ) : (
                    <span className="italic text-blue-600">No description provided</span>
                  )}
                  {!isDescriptionExpanded && customToolSet.description && customToolSet.description.length > 100 && (
                    <button
                      onClick={() => setIsDescriptionExpanded(true)}
                      className="text-blue-700 hover:text-blue-800 font-medium ml-1 underline"
                    >
                      Show more
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div className="w-full">
          {customTools.length > 0 ? (
            <div className="border rounded-md overflow-hidden bg-white">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Name</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Type</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Description</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Endpoint</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Status</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-900">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customTools.map((tool) => (
                    <motion.tr
                      key={tool.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="border-b hover:bg-gray-50 transition-colors"
                    >
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                      <td className="px-4 py-3 font-medium text-gray-900 truncate max-w-[150px]">{tool.name}</td>

                          </TooltipTrigger>
                          <TooltipContent>
                            {tool.name}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          tool.request_type === 'GET' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                        }`}>
                          {tool.request_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-xs text-gray-600">
                      {/* <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger> */}
                          <div className="truncate max-w-[150px] " title={tool.description}>
                          {tool.description}
                        </div>

                          {/* </TooltipTrigger>
                          <TooltipContent>
                            {tool.description}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider> */}
                        
                      </td>
                      <td className="px-4 py-3 max-w-xs text-gray-500">
                        <div className="truncate max-w-[150px] font-mono text-xs" title={tool.api}>
                          {tool.api}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={tool.is_active ?? true}
                            onCheckedChange={(checked) => handleToggleToolStatus(tool.id, checked)}
                            disabled={togglingTools[tool.id] || false}
                            className="data-[state=checked]:bg-black"
                          />
                          {togglingTools[tool.id] && (
                            <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        
                        <div className="flex items-center gap-2">
                          <AddCustomToolDialog 
                            mode="edit"
                            existingTool={tool}
                            onToolUpdated={handleToolUpdated}
                          />
                          <button
                            onClick={() => handleDeleteTool(tool)}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
                            title="Delete tool"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
              <Wrench className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {hasCustomToolSet ? "No custom actions yet" : "No custom toolset created"}
              </h3>
              <p className="text-sm text-gray-500">
                {hasCustomToolSet 
                  ? "Create custom API integrations to extend your agent's capabilities"
                  : "First create a custom toolset, then add individual tools to it"
                }
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Tool Confirmation Dialog */}
      <Dialog open={deleteToolDialogOpen} onOpenChange={setDeleteToolDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <span>Delete Tool</span>
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "<strong>{toolToDelete?.name}</strong>"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setDeleteToolDialogOpen(false)}
              disabled={isDeletingTool}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDeleteTool}
              disabled={isDeletingTool}
            >
              {isDeletingTool ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Deleting...</span>
                </div>
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Tool Set Dialog */}
      {customToolSet && (
        <CustomToolSetDialog
          agentId={agentId}
          mode="edit"
          existingData={customToolSet}
          onSuccess={handleEditToolSetSuccess}
          open={editToolSetDialogOpen}
          onOpenChange={setEditToolSetDialogOpen}
        />
      )}
    </>
  );
} 