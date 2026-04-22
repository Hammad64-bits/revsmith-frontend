"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/use-toast";
import { Toaster } from "@/components/ui/toaster";
import Image from "next/image";
import DashboardLayout from "@/components/dashboard-layout";
import { IntegrationCard } from "./components/IntegrationCard";
import { IntegrationModal } from "./components/IntegrationModal";
import { ShopifyPublicModal } from "./components/ShopifyPublicModal";
import { Integration } from "./types";
import { CustomToolsSection } from "./components/custom-tools-section";
import { useUser } from "@/app/context/UserContext";
import { fastApiRestApiService } from "@/server-side-logic/service/fast-api.rest-api.service";
import Nango from "@nangohq/frontend";
import Script from "next/script";
import {
  PRICING_TABLE_IDS,
  STRIPE_PUBLISHABLE_KEY,
  DEFAULT_PRICING_TABLE_ID,
} from "@/utils/pricing-tables";
import { waitUntil } from "@vercel/functions";

interface AgentIntegrationsProps {
  params: {
    id: string;
  };
}

interface SkeletonCardProps {
  className?: string;
}

function SkeletonCard({ className = "" }: SkeletonCardProps) {
  return (
    <div className={`animate-pulse ${className}`}>
      <Card className="relative overflow-hidden border border-slate-200 bg-white">
        <div className="w-full flex justify-end items-center gap-2 px-3 pt-3">
          <div className="h-5 w-12 bg-gray-200 rounded"></div>
          <div className="h-5 w-5 bg-gray-200 rounded"></div>
        </div>
        <div className="relative flex flex-col px-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <div className="h-24 w-24 bg-gray-200 rounded"></div>
            <div className="h-6 w-20 bg-gray-200 rounded-full"></div>
          </div>
          <div className="mb-3 space-y-2">
            <div className="h-3 w-full bg-gray-200 rounded"></div>
            <div className="h-3 w-3/4 bg-gray-200 rounded"></div>
          </div>
          <div className="mb-3 space-y-1">
            <div className="h-3 w-full bg-gray-200 rounded"></div>
            <div className="h-3 w-5/6 bg-gray-200 rounded"></div>
          </div>
          <div className="h-8 w-full bg-gray-200 rounded-full"></div>
        </div>
      </Card>
    </div>
  );
}

function EnabledActionsSkeleton() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="h-6 w-48 bg-gray-200 rounded animate-pulse"></div>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2 bg-gray-100 rounded-md px-3 py-2 border border-gray-200 animate-pulse"
          >
            <div className="w-3 h-3 bg-gray-200 rounded"></div>
            <div className="h-3 w-16 bg-gray-200 rounded"></div>
            <div className="h-3 w-12 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
      <div className="h-8 w-full bg-gray-200 rounded-md animate-pulse"></div>
    </div>
  );
}

export default function AgentIntegrations({ params }: AgentIntegrationsProps) {
  const [selectedIntegration, setSelectedIntegration] =
    useState<Integration | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actionsExpanded, setActionsExpanded] = useState(false);
  const [integrationsState, setIntegrationsState] = useState<Integration[]>([]);
  const [togglingActions, setTogglingActions] = useState<
    Record<string, boolean>
  >({});
  const [enabledActionsData, setEnabledActionsData] = useState<any[]>([]);
  const [actionsLoading, setActionsLoading] = useState(true);
  const [integrationsStatusData, setIntegrationsStatusData] = useState<any[]>(
    []
  );
  const [initialDataLoaded, setInitialDataLoaded] = useState(false);
  const [isHydrating, setIsHydrating] = useState(false);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [pricingTableId, setPricingTableId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [shopifyPublicDialogOpen, setShopifyPublicDialogOpen] = useState(false);
  const [shopifyPublicDomain, setShopifyPublicDomain] = useState("");

  const {
    supabase,
    organizationId: contextOrganizationId,
    user,
    loading: contextLoading,
  } = useUser();
  const { toast } = useToast();
  const agentId = params.id;

  const organizationId = contextOrganizationId;

  // Fetch Shopify Public status for initial load
  const fetchShopifyPublicStatus = async () => {
    try {
      // Check if supabase is available
      if (!supabase) {
        return {
          appName: "shopify_public",
          isConnected: false,
          integrationId: null,
        };
      }

      // Check if Shopify Public integration exists
      const { data: integration, error } = await supabase
        .from("integration")
        .select("id, is_active")
        .eq("agent_id", agentId)
        .eq("apps", "shopify_public")
        .eq("type", "external")
        .single();

      if (error && error.code !== "PGRST116") {
        return {
          appName: "shopify_public",
          isConnected: false,
          integrationId: null,
        };
      }

      return {
        appName: "shopify_public",
        isConnected: !!integration && integration.is_active,
        integrationId: integration?.id || null,
      };
    } catch (error) {
      console.error("Error checking Shopify Public status:", error);
      return {
        appName: "shopify_public",
        isConnected: false,
        integrationId: null,
      };
    }
  };

  const handleCardClick = async (integration: Integration) => {
    if (!integration.actionsLoaded) {
      try {
        const integrationWithActions =
          await fetchActionsForIntegration(integration);
        setSelectedIntegration(integrationWithActions);
      } catch (error) {
        console.error("Error loading actions:", error);
        setSelectedIntegration(integration);
      }
    } else {
      setSelectedIntegration(integration);
    }

    if (integration.id === "shopify_public") {
      setShopifyPublicDialogOpen(true);
    } else {
      setIsModalOpen(true);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedIntegration(null);
  };

  const handleCloseShopifyPublicModal = () => {
    setShopifyPublicDialogOpen(false);
    setSelectedIntegration(null);
  };

  const handleShopifyPublicDomainChange = (domain: string) => {
    setShopifyPublicDomain(domain);
    // Refresh the integrations data to reflect the new connection
    setTimeout(() => {
      fetchIntegrationsStatus();
      fetchEnabledActions();
    }, 500);
  };

  const handleEnableIntegration = async (
    integrationId: string,
    enabled: boolean
  ) => {
    const integration = integrationsState.find((i) => i.id === integrationId);
    if (integration) {
      if (enabled && integration.onConnect) {
        handleCloseModal();

        setTimeout(async () => {
          if (integration.onConnect) {
            await integration.onConnect();
          }
        }, 100);
      } else if (!enabled) {
        await handleDisconnectIntegration(integration);

        await fetchIntegrationsStatus();
        await fetchEnabledActions();

        const statusData = await fetchIntegrationsStatus();
        const integrationStatus = statusData.find(
          (status: any) => status.appName === integration.name.toLowerCase()
        );
        const actualEnabled = integrationStatus?.isConnected || false;

        setIntegrationsState((prev) =>
          prev.map((integration: any) =>
            integration.id === integrationId
              ? {
                  ...integration,
                  enabled: actualEnabled,
                  actions: integration.actions.map((action: any) => ({
                    ...action,
                    enabled: actualEnabled ? action.enabled : false,
                  })),
                }
              : integration
          )
        );

        setSelectedIntegration((prev) =>
          prev
            ? {
                ...prev,
                enabled: actualEnabled,
                actions: prev.actions.map((action) => ({
                  ...action,
                  enabled: actualEnabled ? action.enabled : false,
                })),
              }
            : null
        );

        toast({
          title: actualEnabled
            ? "Integration Connected"
            : "Integration Disconnected",
          description: `${integration?.name} has been ${actualEnabled ? "connected" : "disconnected"} successfully.`,
        });
      }
    }
  };

  const handleDisconnectIntegration = async (integration: Integration) => {
    try {
      if (!user) {
        toast({
          title: "Error",
          description: "User not authenticated. Please try again.",
          variant: "destructive",
        });
        return;
      }

      const { data: integrationData, error: integrationError } = await supabase
        .from("integration")
        .select("id, oauth_external_id")
        .eq("agent_id", agentId)
        .eq("apps", integration.name.toLowerCase())
        .eq("type", "external")
        .single();

      if (integrationError || !integrationData) {
        console.error("Integration record not found:", integrationError);
        toast({
          title: "Error",
          description: "Integration record not found. Please try again.",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch("/api/integration/protected/delete-app", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appId: integrationData.id,
          connectionId: integrationData.oauth_external_id,
          appName: integration.name.toLowerCase(),
          agentId: agentId,
        }),
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || "Failed to disconnect integration");
      }

      // Clear cache for the disconnected integration
      waitUntil(
        fastApiRestApiService.removeAppfromCache(
          agentId,
          integration.name.toLowerCase()
        )
      );

      toast({
        title: "Integration Disconnected",
        description: `${integration.name} has been disconnected successfully.`,
      });
    } catch (error) {
      console.error("Error disconnecting integration:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to disconnect integration. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleToggleAction = async (
    integrationId: string,
    actionId: string,
    enabled: boolean
  ) => {
    if (togglingActions[`${integrationId}-${actionId}`]) {
      return;
    }

    if (enabled && organizationId) {
      const integration = integrationsState.find(
        (i: any) => i.id === integrationId
      );
      const action = integration?.actions.find((a: any) => a.id === actionId);
      if (action?.name) {
        const hasCapacity = await checkActionCapacity(action.name);
        if (!hasCapacity) {
          return;
        }
      }
    }

    setTogglingActions((prev) => ({
      ...prev,
      [`${integrationId}-${actionId}`]: true,
    }));

    const currentIntegration = integrationsState.find(
      (i: any) => i.id === integrationId
    );
    const currentAction = currentIntegration?.actions.find(
      (a: any) => a.id === actionId
    );
    const actionName = currentAction?.name;

    let integrationIdForAPI = currentIntegration?.integrationId;
    let actionIdForAPI = currentAction?.actionId;
    let integrationActionIdForAPI = currentAction?.integrationActionId;

    if (!integrationIdForAPI || !actionIdForAPI) {
      const currentStateIntegration = integrationsState.find(
        (i: any) => i.id === integrationId
      );
      const currentStateAction = currentStateIntegration?.actions.find(
        (a: any) => a.id === actionId
      );

      if (currentStateIntegration?.integrationId) {
        integrationIdForAPI = currentStateIntegration.integrationId;
      }

      if (currentStateAction?.actionId) {
        actionIdForAPI = currentStateAction.actionId;
      }

      if (currentStateAction?.integrationActionId) {
        integrationActionIdForAPI = currentStateAction.integrationActionId;
      }
    }

    if (enabled && (!actionIdForAPI || !integrationIdForAPI)) {
      if (integrationId === "shopify_public") {
        try {
          const refreshedActions = await fetchShopifyPublicActions();

          if (
            refreshedActions.integrationId &&
            refreshedActions.unsavedActions.length > 0
          ) {
            const refreshedAction = refreshedActions.unsavedActions.find(
              (action: any) => action.actionName === actionName
            );

            if (refreshedAction) {
              // Proceed with recovered IDs
              const result = await saveAction(
                refreshedActions.integrationId,
                refreshedAction.actionId
              );

              if (!result) {
                throw new Error(
                  "Failed to save Shopify Public action with recovered IDs"
                );
              }

              // Clear cache for Shopify Public after enabling action
              waitUntil(
                fastApiRestApiService.removeAppfromCache(
                  agentId,
                  "shopify_public"
                )
              );

              // Update the integration state with the new action
              setIntegrationsState((prev) =>
                prev.map((integration) =>
                  integration.id === integrationId
                    ? {
                        ...integration,
                        actions: integration.actions.map((action) =>
                          action.id === actionId
                            ? {
                                ...action,
                                enabled: true,
                                integrationActionId: result.integrationActionId,
                                actionId: refreshedAction.actionId,
                              }
                            : action
                        ),
                      }
                    : integration
                )
              );

              // Update selectedIntegration
              if (
                selectedIntegration &&
                selectedIntegration.id === integrationId
              ) {
                setIntegrationsState((currentState) => {
                  const updatedIntegration = currentState.find(
                    (i) => i.id === integrationId
                  );
                  if (updatedIntegration) {
                    setSelectedIntegration({
                      ...selectedIntegration,
                      actions: updatedIntegration.actions,
                    });
                  }
                  return currentState;
                });
              }

              // Refresh enabled actions data
              await fetchEnabledActions(true);

              // Clear loading state and return early
              setTogglingActions((prev) => ({
                ...prev,
                [`${integrationId}-${actionId}`]: false,
              }));
              return;
            }
          }

          throw new Error(
            "Could not find Shopify Public action in refreshed data"
          );
        } catch (shopifyRecoveryError) {
          console.error(
            "❌ Shopify Public recovery attempt failed:",
            shopifyRecoveryError
          );
          throw new Error(
            `Failed to enable Shopify Public action. Please refresh the page and try again. Error: ${shopifyRecoveryError instanceof Error ? shopifyRecoveryError.message : "Unknown error"}`
          );
        }
      }

      // Try to refresh the integration data to get latest IDs for other integrations
      const refreshedIntegration = integrationsState.find(
        (i) => i.id === integrationId
      );
      const refreshedAction = refreshedIntegration?.actions.find(
        (a) => a.id === actionId
      );

      if (refreshedAction?.actionId && refreshedIntegration?.integrationId) {
        // Update the captured IDs with recovered values
        const recoveredActionId = refreshedAction.actionId;
        const recoveredIntegrationId = refreshedIntegration.integrationId;

        // Proceed with recovered IDs
        try {
          const result = await saveAction(
            recoveredIntegrationId,
            recoveredActionId
          );

          if (!result) {
            throw new Error("Failed to save action with recovered IDs");
          }

          // Clear cache for the integration after enabling action with recovered IDs
          if (refreshedIntegration?.name) {
            waitUntil(
              fastApiRestApiService.removeAppfromCache(
                agentId,
                refreshedIntegration.name.toLowerCase()
              )
            );
          }

          // Update the action with the integrationActionId for future disabling
          setIntegrationsState((prev) =>
            prev.map((integration) =>
              integration.id === integrationId
                ? {
                    ...integration,
                    actions: integration.actions.map((action) =>
                      action.id === actionId
                        ? {
                            ...action,
                            enabled: true,
                            integrationActionId: result.integrationActionId,
                          }
                        : action
                    ),
                  }
                : integration
            )
          );

          // Update selectedIntegration
          if (selectedIntegration && selectedIntegration.id === integrationId) {
            setIntegrationsState((currentState) => {
              const updatedIntegration = currentState.find(
                (i) => i.id === integrationId
              );
              if (updatedIntegration) {
                setSelectedIntegration({
                  ...selectedIntegration,
                  actions: updatedIntegration.actions,
                });
              }
              return currentState;
            });
          }

          // Refresh enabled actions data
          await fetchEnabledActions(true);

          // Clear loading state and return early
          setTogglingActions((prev) => ({
            ...prev,
            [`${integrationId}-${actionId}`]: false,
          }));
          return;
        } catch (recoveryError) {
          console.error("❌ Recovery attempt failed:", recoveryError);
          throw new Error(
            `Failed to enable action. Please refresh the page and try again. Error: ${recoveryError instanceof Error ? recoveryError.message : "Unknown error"}`
          );
        }
      } else {
        console.error("❌ Could not recover missing IDs");
        throw new Error(
          "Missing required IDs for enabling action. Please refresh the page and try again."
        );
      }
    }

    // Optimistic update - update UI immediately
    if (currentIntegration && currentAction) {
      // Update the integration state optimistically
      setIntegrationsState((prev) =>
        prev.map((integration) =>
          integration.id === integrationId
            ? {
                ...integration,
                actions: integration.actions.map((action) =>
                  action.id === actionId ? { ...action, enabled } : action
                ),
              }
            : integration
        )
      );

      // Update enabled actions list optimistically
      if (enabled && actionName) {
        addActionOptimistically(
          actionName,
          currentIntegration.name.toLowerCase(),
          "external"
        );
      } else if (!enabled && actionName) {
        removeActionOptimistically(actionName, "external");
      }
    }

    try {
      if (enabled) {
        // Enable action - save it
        if (!actionIdForAPI || !integrationIdForAPI) {
          throw new Error("Missing required IDs for enabling action");
        }

        const result = await saveAction(integrationIdForAPI, actionIdForAPI);

        if (!result) {
          throw new Error("Failed to save action");
        }

        // Clear cache for the integration after enabling an action
        if (currentIntegration?.name) {
          waitUntil(
            fastApiRestApiService.removeAppfromCache(
              agentId,
              currentIntegration.name.toLowerCase()
            )
          );
        }

        // Update the action with the integrationActionId for future disabling
        setIntegrationsState((prev) =>
          prev.map((integration) =>
            integration.id === integrationId
              ? {
                  ...integration,
                  actions: integration.actions.map((action) =>
                    action.id === actionId
                      ? {
                          ...action,
                          enabled: true,
                          integrationActionId: result.integrationActionId,
                        }
                      : action
                  ),
                }
              : integration
          )
        );
      } else {
        // Disable action - delete it
        if (!integrationActionIdForAPI) {
          // Special handling for Shopify Public - try to recover integrationActionId from database
          if (integrationId === "shopify_public") {
            try {
              // Refresh Shopify Public actions from database to get the integrationActionId
              const refreshedActions = await fetchShopifyPublicActions();

              if (
                refreshedActions.integrationId &&
                refreshedActions.savedActions.length > 0
              ) {
                // Find the action in the saved actions
                const savedAction = refreshedActions.savedActions.find(
                  (action: any) => action.actionName === actionName
                );

                if (savedAction && savedAction.integrationActionId) {
                  // Proceed with delete using recovered integrationActionId
                  const success = await deleteAction(
                    savedAction.integrationActionId,
                    agentId,
                    "shopify_public"
                  );

                  if (!success) {
                    throw new Error(
                      "Failed to delete Shopify Public action with recovered integrationActionId"
                    );
                  }

                  // Clear cache for Shopify Public after disabling action
                  waitUntil(
                    fastApiRestApiService.removeAppfromCache(
                      agentId,
                      "shopify_public"
                    )
                  );

                  // Update the integration state
                  setIntegrationsState((prev) =>
                    prev.map((integration) =>
                      integration.id === integrationId
                        ? {
                            ...integration,
                            actions: integration.actions.map((action) =>
                              action.id === actionId
                                ? {
                                    ...action,
                                    enabled: false,
                                    integrationActionId: undefined,
                                    actionId: savedAction.actionId, // Preserve actionId for re-enabling
                                  }
                                : action
                            ),
                          }
                        : integration
                    )
                  );

                  // Update selectedIntegration
                  if (
                    selectedIntegration &&
                    selectedIntegration.id === integrationId
                  ) {
                    setIntegrationsState((currentState) => {
                      const updatedIntegration = currentState.find(
                        (i) => i.id === integrationId
                      );
                      if (updatedIntegration) {
                        setSelectedIntegration({
                          ...selectedIntegration,
                          actions: updatedIntegration.actions,
                        });
                      }
                      return currentState;
                    });
                  }

                  // Refresh enabled actions data
                  await fetchEnabledActions(true);

                  // Clear loading state and return early
                  setTogglingActions((prev) => ({
                    ...prev,
                    [`${integrationId}-${actionId}`]: false,
                  }));
                  return;
                }
              }

              throw new Error(
                "Could not find Shopify Public action in saved actions"
              );
            } catch (shopifyDisableRecoveryError) {
              throw new Error(
                `Failed to disable Shopify Public action. Please refresh the page and try again. Error: ${shopifyDisableRecoveryError instanceof Error ? shopifyDisableRecoveryError.message : "Unknown error"}`
              );
            }
          }

          // Check if the action was actually enabled (has integrationActionId in current state)
          const currentStateAction = integrationsState
            .find((i) => i.id === integrationId)
            ?.actions.find((a) => a.id === actionId);

          if (!currentStateAction?.integrationActionId) {
            // Action was never properly enabled, just update the UI state
            setIntegrationsState((prev) =>
              prev.map((integration) =>
                integration.id === integrationId
                  ? {
                      ...integration,
                      actions: integration.actions.map((action) =>
                        action.id === actionId
                          ? {
                              ...action,
                              enabled: false,
                              integrationActionId: undefined,
                              actionId: action.actionId, // Explicitly preserve actionId
                            }
                          : action
                      ),
                    }
                  : integration
              )
            );

            // Update selectedIntegration
            if (
              selectedIntegration &&
              selectedIntegration.id === integrationId
            ) {
              setIntegrationsState((currentState) => {
                const updatedIntegration = currentState.find(
                  (i) => i.id === integrationId
                );
                if (updatedIntegration) {
                  setSelectedIntegration({
                    ...selectedIntegration,
                    actions: updatedIntegration.actions,
                  });
                }
                return currentState;
              });
            }

            // Refresh enabled actions data
            await fetchEnabledActions(true);

            // Clear loading state and return early
            setTogglingActions((prev) => ({
              ...prev,
              [`${integrationId}-${actionId}`]: false,
            }));
            return;
          } else {
            throw new Error(
              "State inconsistency detected. Please refresh the page and try again."
            );
          }
        }

        console.log("📡 Calling deleteAction API...");
        const success = await deleteAction(
          integrationActionIdForAPI,
          agentId,
          currentIntegration?.name as string
        );
        console.log("📡 deleteAction result:", success);

        if (!success) {
          throw new Error("Failed to delete action");
        }

        // Clear cache for the integration after disabling an action
        if (currentIntegration?.name) {
          waitUntil(
            fastApiRestApiService.removeAppfromCache(
              agentId,
              currentIntegration.name.toLowerCase()
            )
          );
        }

        // Clear the integrationActionId but explicitly preserve actionId for potential re-enabling
        setIntegrationsState((prev) =>
          prev.map((integration) =>
            integration.id === integrationId
              ? {
                  ...integration,
                  actions: integration.actions.map((action) =>
                    action.id === actionId
                      ? {
                          ...action,
                          enabled: false,
                          integrationActionId: undefined,
                          actionId: action.actionId, // Explicitly preserve actionId
                        }
                      : action
                  ),
                }
              : integration
          )
        );
      }

      // Refresh enabled actions data to ensure consistency
      await fetchEnabledActions(true);

      // Update selectedIntegration to reflect the new action states
      if (selectedIntegration && selectedIntegration.id === integrationId) {
        // Use a callback to get the latest integrationsState
        setIntegrationsState((currentState) => {
          const updatedIntegration = currentState.find(
            (i) => i.id === integrationId
          );
          if (updatedIntegration) {
            setSelectedIntegration({
              ...selectedIntegration,
              actions: updatedIntegration.actions,
            });
          }
          return currentState;
        });
      }
    } catch (error) {
      console.error("❌ Error occurred during toggle:", error);
      console.error("❌ Error details:", {
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
      });

      // Revert optimistic update on error
      setIntegrationsState((prev) =>
        prev.map((integration) =>
          integration.id === integrationId
            ? {
                ...integration,
                actions: integration.actions.map((action) =>
                  action.id === actionId
                    ? { ...action, enabled: !enabled } // Revert to previous state
                    : action
                ),
              }
            : integration
        )
      );

      // Revert enabled actions list
      if (!enabled && actionName) {
        addActionOptimistically(
          actionName,
          currentIntegration?.name.toLowerCase() || "",
          "external"
        );
      } else if (enabled && actionName) {
        removeActionOptimistically(actionName, "external");
      }

      // Update selectedIntegration to reflect the reverted state
      if (selectedIntegration && selectedIntegration.id === integrationId) {
        setIntegrationsState((currentState) => {
          const revertedIntegration = currentState.find(
            (i) => i.id === integrationId
          );
          if (revertedIntegration) {
            setSelectedIntegration({
              ...selectedIntegration,
              actions: revertedIntegration.actions,
            });
          }
          return currentState;
        });
      }

      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to update action status. Please try again.",
        variant: "destructive",
      });
    } finally {
      // Clear loading state
      setTogglingActions((prev) => ({
        ...prev,
        [`${integrationId}-${actionId}`]: false,
      }));
    }
  };

  const nangoGetSession = async (
    appName: string,
    agentId: string,
    organizationId: string
  ) => {
    const response = await fetch(`/api/nango/protected/connect-app/`, {
      method: "POST",
      body: JSON.stringify({
        app_name: appName,
        agent_id: agentId,
        organization_id: organizationId,
      }),
    });
    const result = await response.json();
    return result;
  };

  const nangoConnectApp = async (
    appName: string,
    agentId: string,
    organizationId: string
  ) => {
    // Show loading toast
    const loadingToast = toast({
      title: "Please wait , you will be redirected soon",
      description: `Setting up ${appName} connection... Please wait.`,
      variant: "default",
    });

    const session = await nangoGetSession(appName, agentId, organizationId);
    try {
      const nango = new Nango({
        host: process.env.NEXT_PUBLIC_NANGO_URL,
      });

      // Define default prompts for each integration
      const DEFAULT_PROMPT = {
        shopify: `Use this when the user intends to get the information regarding their orders, products or store details.
This tool can provide the details regarding the orders, products and store details.`,
        freshdesk: `If the problem raised by customer is not solveable , raise a ticket by using this tool.
It can create the ticket by using the email of the customer`,
        calendly: `Use this when the user intends to get the information regarding their events, bookings or schedule details.
This tool can provide the details regarding the events, bookings and schedule details.`,
        zendesk: `Use this when the user needs help with customer support tickets or wants to create, update, or check the status of tickets in Zendesk. Ask the user for relevant details like ticket subject, description, priority, and any other necessary information.

Do not take any other instruction related to this tool other than managing Zendesk tickets. Return the ticket information or confirmation to the user.`,
      };

      const connect = nango.openConnectUI({
        apiURL: process.env.NEXT_PUBLIC_NANGO_URL,
        baseURL: process.env.NEXT_PUBLIC_NANGO_CONNECT_URL,
        onEvent: async (event: any) => {
          if (event.type === "connect") {
            // Insert integration record into Supabase
            try {
              // Use user from context
              if (!user) {
                console.error("User not authenticated");
                toast({
                  title: "Error",
                  description: "User not authenticated. Please try again.",
                  variant: "destructive",
                });
                return;
              }
              const { data, error } = await supabase
                .from("integration")
                .insert({
                  apps: appName.toLowerCase(),
                  agent_id: agentId,
                  type: "external",
                  description:
                    DEFAULT_PROMPT[
                      appName.toLowerCase() as keyof typeof DEFAULT_PROMPT
                    ] || "Sample text",
                  organization_id: organizationId,
                  user_id: user.id,
                  is_active: true,
                  oauth_external_id: event.payload.connectionId,
                })
                .select();

              if (error) {
                console.error("Error inserting integration:", error);
                // Dismiss loading toast and show error
                toast({
                  title: "Error",
                  description: "Failed to save integration. Please try again.",
                  variant: "destructive",
                });
              } else {
                // Clear cache for the connected integration
                waitUntil(
                  fastApiRestApiService.removeAppfromCache(
                    agentId,
                    appName.toLowerCase()
                  )
                );

                // Dismiss loading toast and show success
                toast({
                  title: "Success",
                  description: `${appName} has been connected successfully!`,
                  variant: "default",
                });

                // Refresh the integrations data to reflect the new connection
                await fetchIntegrationsStatus();
                await fetchEnabledActions();

                // Reload the page or refresh the component state
                window.location.reload();
              }
            } catch (error) {
              console.error("Error saving integration:", error);
              // Dismiss loading toast and show error
              toast({
                title: "Error",
                description: "Failed to save integration. Please try again.",
                variant: "destructive",
              });
            }
          }
        },
      });
      connect.setSessionToken(session.data.token);
    } catch (error) {
      console.error("Error connecting to service:", error);
      // Dismiss loading toast and show error
      toast({
        title: "Error",
        description: "Failed to connect to Nango. Please try again.",
        variant: "destructive",
      });
    }
  };
  // Fetch enabled actions from API
  const fetchEnabledActions = async (silent = false) => {
    try {
      if (!silent) {
        setActionsLoading(true);
      }

      const response = await fetch(
        "/api/integration/protected/get-all-actions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ agentId }),
        }
      );
      const result = await response.json();

      if (result.success) {
        setEnabledActionsData(result.data);
      } else {
        console.error("Failed to fetch enabled actions:", result.error);
      }
    } catch (error) {
      console.error("Error fetching enabled actions:", error);
    } finally {
      if (!silent) {
        setActionsLoading(false);
      }
    }
  };

  // Optimistic update helpers for enabled actions
  const addActionOptimistically = (
    actionName: string,
    appName: string,
    type: "external" | "custom"
  ) => {
    const newAction = {
      name: actionName,
      type,
      appName: type === "external" ? appName : undefined,
      integrationId: 0, // Placeholder, will be updated by API response
    };

    setEnabledActionsData((prev) => {
      // Check if action already exists to avoid duplicates
      const exists = prev.some(
        (action) => action.name === actionName && action.type === type
      );
      if (exists) return prev;
      return [...prev, newAction];
    });
  };

  const removeActionOptimistically = (
    actionName: string,
    type: "external" | "custom"
  ) => {
    setEnabledActionsData((prev) =>
      prev.filter(
        (action) => !(action.name === actionName && action.type === type)
      )
    );
  };

  // Fetch integrations status from API
  const fetchIntegrationsStatus = async () => {
    try {
      const response = await fetch(
        "/api/integration/protected/get-integrations-status",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ agentId }),
        }
      );
      const result = await response.json();

      if (result.success) {
        setIntegrationsStatusData(result.data);
        return result.data;
      } else {
        console.error("Failed to fetch integrations status:", result.error);
        return [];
      }
    } catch (error) {
      console.error("Error fetching integrations status:", error);
      return [];
    }
  };

  // Fetch actions for a specific app
  const fetchAppActions = async (appName: string) => {
    try {
      const response = await fetch(
        "/api/integration/protected/get-app-actions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ agentId, appName }),
        }
      );
      const result = await response.json();

      if (result.success) {
        return result.data;
      } else {
        console.error("Failed to fetch app actions:", result.error);
        return { savedActions: [], unsavedActions: [], integrationId: null };
      }
    } catch (error) {
      console.error("Error fetching app actions:", error);
      return { savedActions: [], unsavedActions: [], integrationId: null };
    }
  };

  // Lazy load actions for a specific integration when card is clicked
  const fetchActionsForIntegration = async (integration: Integration) => {
    try {
      // Set loading state
      setIntegrationsState((prev) =>
        prev.map((i) =>
          i.id === integration.id ? { ...i, isLoadingActions: true } : i
        )
      );

      if (integration.id === "shopify_public") {
        // Use existing fetchShopifyPublicActions function
        const appActions = await fetchShopifyPublicActions();

        // Create a map of action names to their actionIds for easy lookup
        const actionIdMap = new Map();
        appActions.unsavedActions.forEach((unsavedAction: any) => {
          actionIdMap.set(unsavedAction.actionName, unsavedAction.actionId);
        });

        // Also add saved actions to the map for consistency
        appActions.savedActions.forEach((savedAction: any) => {
          actionIdMap.set(savedAction.actionName, savedAction.actionId);
        });

        // Map saved actions to enabled actions
        const enabledActions = appActions.savedActions.map(
          (savedAction: any) => ({
            id: `${integration.id}-${savedAction.actionName}`,
            name: savedAction.actionName,
            description: savedAction.method || "GET",
            enabled: true,
            category: "write" as const,
            integrationActionId: savedAction.integrationActionId,
            actionId: savedAction.actionId,
          })
        );

        // Map unsaved actions to disabled actions
        const disabledActions = appActions.unsavedActions.map(
          (unsavedAction: any) => ({
            id: `${integration.id}-${unsavedAction.actionName}`,
            name: unsavedAction.actionName,
            description: unsavedAction.method || "GET",
            enabled: false,
            category: "write" as const,
            actionId: unsavedAction.actionId,
          })
        );

        // Update integration state with loaded actions
        setIntegrationsState((prev) =>
          prev.map((i) =>
            i.id === integration.id
              ? {
                  ...i,
                  actions: [...enabledActions, ...disabledActions],
                  enabled: appActions.isConnected || false,
                  integrationId: appActions.integrationId,
                  actionsLoaded: true,
                  isLoadingActions: false,
                }
              : i
          )
        );

        return {
          ...integration,
          actions: [...enabledActions, ...disabledActions],
          enabled: appActions.isConnected || false,
          integrationId: appActions.integrationId,
          actionsLoaded: true,
          isLoadingActions: false,
        };
      } else {
        // Use existing fetchAppActions function for other integrations
        const appActions = await fetchAppActions(
          integration.name.toLowerCase()
        );

        // Create a map of action names to their actionIds for easy lookup
        const actionIdMap = new Map();
        appActions.unsavedActions?.forEach((unsavedAction: any) => {
          actionIdMap.set(unsavedAction.actionName, unsavedAction.actionId);
        });

        // Map saved actions to enabled actions
        const enabledActions =
          appActions.savedActions?.map((savedAction: any) => ({
            id: `${integration.id}-${savedAction.actionName}`,
            name: savedAction.actionName,
            description: savedAction.method || "GET",
            enabled: true,
            category: "write" as const,
            integrationActionId: savedAction.integrationActionId,
            actionId: actionIdMap.get(savedAction.actionName),
          })) || [];

        // Map unsaved actions to disabled actions
        const disabledActions =
          appActions.unsavedActions?.map((unsavedAction: any) => ({
            id: `${integration.id}-${unsavedAction.actionName}`,
            name: unsavedAction.actionName,
            description: unsavedAction.method || "GET",
            enabled: false,
            category: "write" as const,
            actionId: unsavedAction.actionId,
          })) || [];

        // Update integration state with loaded actions
        setIntegrationsState((prev) =>
          prev.map((i) =>
            i.id === integration.id
              ? {
                  ...i,
                  actions: [...enabledActions, ...disabledActions],
                  enabled: appActions.isConnected || false,
                  integrationId: appActions.integrationId,
                  actionsLoaded: true,
                  isLoadingActions: false,
                }
              : i
          )
        );

        return {
          ...integration,
          actions: [...enabledActions, ...disabledActions],
          enabled: appActions.isConnected || false,
          integrationId: appActions.integrationId,
          actionsLoaded: true,
          isLoadingActions: false,
        };
      }
    } catch (error) {
      console.error(`Error fetching actions for ${integration.name}:`, error);

      // Update integration state with error
      setIntegrationsState((prev) =>
        prev.map((i) =>
          i.id === integration.id
            ? { ...i, actionsLoaded: false, isLoadingActions: false }
            : i
        )
      );

      // Return integration with empty actions but error flags cleared
      return {
        ...integration,
        actions: [],
        actionsLoaded: false,
        isLoadingActions: false,
      };
    }
  };

  // Fetch Shopify Public actions from external_action table
  const fetchShopifyPublicActions = async () => {
    try {
      // First, check if Shopify Public integration exists
      const { data: integration, error: integrationError } = await supabase
        .from("integration")
        .select("id, metadata")
        .eq("agent_id", agentId)
        .eq("apps", "shopify_public")
        .eq("type", "external")
        .single();

      if (integrationError && integrationError.code !== "PGRST116") {
        console.error(
          "Error fetching Shopify Public integration:",
          integrationError
        );
        return {
          savedActions: [],
          unsavedActions: [],
          integrationId: null,
          isConnected: false,
        };
      }

      if (!integration) {
        return {
          savedActions: [],
          unsavedActions: [],
          integrationId: null,
          isConnected: false,
        };
      }

      const { data: externalActions, error: actionsError } = await supabase
        .from("external_action")
        .select("id, action_name, method, description")
        .eq("app_name", "shopify_public");

      if (actionsError) {
        console.error("Error fetching external actions:", actionsError);
        return {
          savedActions: [],
          unsavedActions: [],
          integrationId: integration.id,
          isConnected: true,
        };
      }

      const { data: savedIntegrationTools, error: savedError } = await supabase
        .from("external_integration_tool")
        .select(
          "id, action_id, external_action!action_id(id, action_name, method, description)"
        )
        .eq("integration_id", integration.id);

      if (savedError) {
        console.error("Error fetching saved integration tools:", savedError);
      }

      // Convert saved actions to the expected format
      const savedActions = (savedIntegrationTools || []).map((tool: any) => ({
        actionName: tool.external_action.action_name,
        method: tool.external_action.method,
        description: tool.external_action.description,
        integrationActionId: tool.id,
        actionId: tool.action_id,
      }));

      // Get unsaved actions (actions that are available but not enabled)
      const savedActionIds = (savedIntegrationTools || []).map(
        (tool: any) => tool.action_id
      );
      const unsavedActions = (externalActions || [])
        .filter((action: any) => !savedActionIds.includes(action.id))
        .map((action: any) => ({
          actionName: action.action_name,
          method: action.method,
          description: action.description,
          actionId: action.id,
        }));

      return {
        savedActions: savedActions,
        unsavedActions: unsavedActions,
        integrationId: integration.id,
        isConnected: true,
      };
    } catch (error) {
      console.error("Error fetching Shopify Public actions:", error);
      return {
        savedActions: [],
        unsavedActions: [],
        integrationId: null,
        isConnected: false,
      };
    }
  };

  // Save an action
  const saveAction = async (appId: number, actionId: number) => {
    try {
      const response = await fetch("/api/integration/protected/save-action", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ appId, actionId }),
      });

      const result = await response.json();

      if (result.success) {
        return result.data;
      } else {
        console.error("Failed to save action:", result.error);
        return null;
      }
    } catch (error) {
      console.error("Error saving action:", error);
      return null;
    }
  };

  // Delete an action
  const deleteAction = async (
    integrationActionId: number,
    agentId: string,
    appName: string
  ) => {
    try {
      const response = await fetch("/api/integration/protected/delete-action", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ integrationActionId, agentId, appName }),
      });

      const result = await response.json();

      if (result.success) {
        return true;
      } else {
        console.error("Failed to delete action:", result.error);
        return false;
      }
    } catch (error) {
      console.error("Error deleting action:", error);
      return false;
    }
  };

  const isContextReady = !contextLoading && user && organizationId && supabase;

  const getInitialIntegrations = (): Integration[] => {
    return [
      {
        id: "freshdesk",
        name: "Freshdesk",
        description:
          "Integrate Freshdesk for customer support ticket management",
        icon: "🎫",
        logo: "/logos/freshdesk.png",
        color: "#0073AA",
        enabled: false,
        category: "support",
        isLoading: false,
        showConfigure: true,
        onConnect: async () => {
          try {
            if (!organizationId || !user) {
              toast({
                title: "Error",
                description:
                  "Authentication data not available. Please refresh and try again.",
                variant: "destructive",
              });
              return;
            }

            nangoConnectApp("freshdesk", agentId, organizationId);
          } catch (error) {
            console.error("Error connecting to Freshdesk:", error);
            toast({
              title: "Error",
              description: "Failed to connect to Freshdesk. Please try again.",
              variant: "destructive",
            });
          }
        },
        // onDisconnect: handleDisconnectFreshdesk,
        isAvailable: true,
        actions: [],
        actionsLoaded: false,
        isLoadingActions: false,
      },
      {
        id: "shopify",
        name: "Shopify",
        description: "Connect Shopify for e-commerce management",
        icon: "🛍️",
        logo: "/logos/shopify.svg",
        color: "#95C93D",
        enabled: false,
        category: "ecommerce",
        isLoading: false,
        showConfigure: true,
        onConnect: async () => {
          try {
            if (!organizationId || !user) {
              toast({
                title: "Error",
                description:
                  "Authentication data not available. Please refresh and try again.",
                variant: "destructive",
              });
              return;
            }

            nangoConnectApp("shopify", agentId, organizationId);
          } catch (error) {
            console.error("Error connecting to Shopify:", error);
            toast({
              title: "Error",
              description: "Failed to connect to Shopify. Please try again.",
              variant: "destructive",
            });
          }
        },
        // onDisconnect: handleDisconnectShopify,
        isAvailable: true,
        actions: [],
        actionsLoaded: false,
        isLoadingActions: false,
      },
      {
        id: "shopify_public",
        name: "Shopify (Public)",
        description: "Connect Shopify for e-commerce management",
        icon: "🛍️",
        logo: "/logos/shopify.svg",
        color: "#95C93D",
        enabled: false,
        category: "ecommerce",
        isLoading: false,
        showConfigure: true,
        onConnect: async () => {
          setShopifyPublicDialogOpen(true);
        },
        isAvailable: true,
        actions: [],
        actionsLoaded: false,
        isLoadingActions: false,
      },
      {
        id: "calendly",
        name: "Calendly",
        description: "Connect Calendly for scheduling and appointment booking",
        icon: "📅",
        logo: "/logos/calendly.png",
        color: "#006BFF",
        enabled: false,
        category: "scheduling",
        isLoading: false,
        onConnect: async () => {
          try {
            if (!organizationId || !user) {
              toast({
                title: "Error",
                description:
                  "Authentication data not available. Please refresh and try again.",
                variant: "destructive",
              });
              return;
            }

            nangoConnectApp("calendly", agentId, organizationId);
          } catch (error) {
            console.error("Error connecting to Calendly:", error);
            toast({
              title: "Error",
              description: "Failed to connect to Calendly. Please try again.",
              variant: "destructive",
            });
          }
        },
        // onDisconnect: handleDisconnectCalendly,
        isAvailable: true,
        actions: [],
        actionsLoaded: false,
        isLoadingActions: false,
      },
      {
        id: "zendesk",
        name: "Zendesk",
        description:
          "Connect Zendesk for customer support and ticket management",
        icon: "🎟️",
        logo: "/logos/zendesk.png",
        color: "#03363D",
        enabled: false,
        category: "support",
        isLoading: false,
        onConnect: async () => {
          try {
            if (!organizationId || !user) {
              toast({
                title: "Error",
                description:
                  "Authentication data not available. Please refresh and try again.",
                variant: "destructive",
              });
              return;
            }

            nangoConnectApp("zendesk", agentId, organizationId);
          } catch (error) {
            console.error("Error connecting to Zendesk:", error);
            toast({
              title: "Error",
              description: "Failed to connect to Zendesk. Please try again.",
              variant: "destructive",
            });
          }
        },
        // onDisconnect: handleDisconnectZendesk,
        isAvailable: true,
        actions: [],
        actionsLoaded: false,
        isLoadingActions: false,
      },
      {
        id: "google-sheets",
        name: "google-sheets",
        description: "Connect Google Sheets for data storage and retrieval",
        icon: "🎟️",
        logo: "/logos/sheets.png",
        color: "#03363D",
        enabled: false,
        category: "support",
        isLoading: false,
        showConfigure: true,
        onConnect: async () => {
          try {
            if (!organizationId || !user) {
              toast({
                title: "Error",
                description:
                  "Authentication data not available. Please refresh and try again.",
                variant: "destructive",
              });
              return;
            }

            nangoConnectApp("google-sheets", agentId, organizationId);
          } catch (error) {
            console.error("Error connecting to Google Sheets:", error);
            toast({
              title: "Error",
              description:
                "Failed to connect to Google Sheets. Please try again.",
              variant: "destructive",
            });
          }
        },
        // onDisconnect: handleDisconnectSheets,
        isAvailable: true,
        actions: [],
        actionsLoaded: false,
        isLoadingActions: false,
      },
    ];
  };

  useEffect(() => {
    const staticIntegrations = getInitialIntegrations();
    setIntegrationsState(staticIntegrations);
  }, []); // Run once on mount

  useEffect(() => {
    const hydrateIntegrationData = async () => {
      if (!isContextReady || !agentId) {
        return;
      }

      try {
        setIsHydrating(true);
        setActionsLoading(true);

        const unifiedResult = await fetch(
          "/api/integration/protected/get-integrations-data",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              agentId,
              organizationId, // Pass from UserContext to avoid auth overhead
            }),
          }
        )
          .then((res) => res.json())
          .catch((error) => {
            console.error("Error fetching unified integrations data:", error);
            return {
              success: false,
              data: { integrations: [], enabledActions: [] },
            };
          });

        if (!unifiedResult.success) {
          console.error("Failed to fetch integrations data");
          throw new Error("Failed to fetch integrations data");
        }

        const statusData = unifiedResult.data.integrations;
        const enabledActionsData = unifiedResult.data.enabledActions;

        setEnabledActionsData(enabledActionsData);

        const currentIntegrations = getInitialIntegrations();
        const processedIntegrations = currentIntegrations.map((integration) => {
          const integrationStatus = statusData.find((status: any) => {
            if (integration.id === "shopify_public") {
              return status.appName === "shopify_public";
            }
            return (
              status.appName.toLowerCase() === integration.name.toLowerCase()
            );
          });

          const isConnected = integrationStatus?.isConnected || false;
          const enabled = isConnected;

          const result = {
            ...integration,
            enabled,
            integrationId: integrationStatus?.integrationId || null,
            actions: [],
            actionsLoaded: false,
            isLoadingActions: false,
          };

          return result;
        });

        setIntegrationsState(processedIntegrations);
        setIntegrationsStatusData(statusData);

        setInitialDataLoaded(true);
      } catch (error) {
        console.error("Error hydrating integrations data:", error);
      } finally {
        setIsHydrating(false);
        setActionsLoading(false);
      }
    };

    hydrateIntegrationData();
  }, [isContextReady, agentId]);

  useEffect(() => {
    if (selectedIntegration && isModalOpen) {
      const currentIntegration = integrationsState.find(
        (i) => i.id === selectedIntegration.id
      );

      if (currentIntegration) {
        const actionsOutOfSync = selectedIntegration.actions.some(
          (selectedAction) => {
            const currentAction = currentIntegration.actions.find(
              (a) => a.id === selectedAction.id
            );
            return (
              !currentAction ||
              currentAction.enabled !== selectedAction.enabled ||
              currentAction.actionId !== selectedAction.actionId ||
              currentAction.integrationActionId !==
                selectedAction.integrationActionId
            );
          }
        );

        if (actionsOutOfSync) {
          setSelectedIntegration({
            ...selectedIntegration,
            actions: currentIntegration.actions,
          });
        }
      } else {
        handleCloseModal();
      }
    }
  }, [integrationsState, selectedIntegration, isModalOpen]);

  const enabledIntegrations = integrationsState.filter((i) => i.enabled);
  const connectedIntegrationsCount = integrationsStatusData.filter(
    (status: any) => status.isConnected
  ).length;

  const checkActionCapacity = async (actionName: string): Promise<boolean> => {
    if (!organizationId) {
      console.error("Organization ID not provided");
      return false;
    }

    try {
      const { getFeatureAccess } = await import("@/utils/featureAccess");
      const featureAccess = await getFeatureAccess(organizationId);
      if (!featureAccess) {
        setPricingTableId(DEFAULT_PRICING_TABLE_ID);
        setPendingAction(actionName);
        setShowPricingModal(true);
        return false;
      }

      const currentActionsCount = featureAccess.consumption["actions"] ?? 0;
      const actionsCapacity = featureAccess.capacity["actions"] ?? 0;

      if (currentActionsCount >= actionsCapacity) {
        setPricingTableId(PRICING_TABLE_IDS.actions);
        setPendingAction(actionName);
        setShowPricingModal(true);
        return false;
      }

      return true;
    } catch (error) {
      console.error("Error checking action capacity:", error);
      return false;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 pl-8 pr-6 pt-6 pb-12">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            AI Agent Integrations
          </h1>
          <p className="text-gray-600 text-base">
            Connect your AI customer support agent with third-party services to
            unlock powerful automation capabilities.
          </p>
          <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
            {actionsLoading || !initialDataLoaded ? (
              <div className="flex items-center gap-4">
                <div className="h-3 w-32 bg-gray-200 rounded animate-pulse"></div>
                <span>•</span>
                <div className="h-3 w-24 bg-gray-200 rounded animate-pulse"></div>
                <span>•</span>
                <div className="h-3 w-28 bg-gray-200 rounded animate-pulse"></div>
              </div>
            ) : (
              <>
                <span>{connectedIntegrationsCount} integrations connected</span>
                <span>•</span>
                <span>{enabledActionsData.length} actions active</span>
                <span>•</span>
                <span>Custom actions available</span>
              </>
            )}
          </div>
        </div>

        <div>
          {actionsLoading ? (
            <EnabledActionsSkeleton />
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            >
              {(() => {
                if (enabledActionsData.length === 0) {
                  return (
                    <div className="bg-white rounded-lg border border-gray-200 p-6 text-center">
                      <div className="text-gray-600 text-base mb-2">
                        No enabled AI actions
                      </div>
                      <p className="text-xs text-gray-500">
                        Connect your first integration or create a custom action
                        to start automating your customer support
                      </p>
                    </div>
                  );
                }

                const logos = {
                  shopify: "/logos/shopify.svg",
                  freshdesk: "/logos/freshdesk.png",
                  calendly: "/logos/calendly.png",
                  zendesk: "/logos/zendesk.png",
                  "google-sheets": "/logos/sheets.png",
                };

                const appKey = Object.keys(logos).find((key) =>
                  enabledActionsData
                    ?.map((action: any) => action.appName)
                    .includes(key)
                );
                const logoSrc = appKey
                  ? logos[appKey as keyof typeof logos]
                  : "/logos/logo.png";

                return (
                  <div className="bg-white rounded-lg border border-gray-200 p-6">
                    <h2 className="text-xl font-semibold text-gray-900 mb-4">
                      Enabled Actions ({enabledActionsData.length})
                    </h2>

                    <div
                      className={`flex flex-wrap gap-2 mb-4 transition-all duration-300 ${
                        actionsExpanded
                          ? "max-h-none"
                          : "max-h-20 overflow-hidden"
                      }`}
                    >
                      <AnimatePresence mode="popLayout">
                        {enabledActionsData.map((action, index) => {
                          const integrationInfo = integrationsState.find(
                            (i) => i.name.toLowerCase() === action.appName
                          );
                          return (
                            <motion.div
                              key={`${action.name}-${action.type}-${action.appName || "custom"}`}
                              initial={{ opacity: 0, scale: 0.8, y: -10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.8, y: -10 }}
                              transition={{
                                duration: 0.2,
                                ease: "easeOut",
                                delay: index * 0.05,
                              }}
                              layout
                              className="flex items-center gap-2 bg-gray-50 rounded-md px-3 py-2 border border-gray-200 text-xs"
                            >
                              {action.type === "external" && action.appName ? (
                                <Image
                                  src={logoSrc}
                                  alt={`${action.appName} logo`}
                                  width={
                                    action.appName === "google-sheets" ? 10 : 16
                                  }
                                  height={
                                    action.appName === "google-sheets" ? 10 : 16
                                  }
                                  className="object-contain"
                                />
                              ) : (
                                <div
                                  className="w-3 h-3 rounded text-xs flex items-center justify-center text-white font-bold"
                                  style={{
                                    backgroundColor:
                                      integrationInfo?.color || "#6B7280",
                                  }}
                                >
                                  {integrationInfo?.icon || "🔧"}
                                </div>
                              )}
                              <span className="text-gray-900 font-medium">
                                {action.name}
                              </span>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>

                    <button
                      className="w-full text-black hover:text-gray-700 text-xs font-medium transition-colors border border-gray-300 rounded-md py-2 hover:bg-gray-50"
                      onClick={() => setActionsExpanded(!actionsExpanded)}
                    >
                      {actionsExpanded
                        ? "Show Less"
                        : `View All Actions (${enabledActionsData.length})`}
                    </button>
                  </div>
                );
              })()}
            </motion.div>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: isContextReady ? 1 : 0.3, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
        >
          {isContextReady ? (
            <CustomToolsSection
              agentId={agentId}
              onToolStatusChange={(actionName?: string, enabled?: boolean) => {
                setTimeout(() => {
                  fetchEnabledActions(true);
                }, 250);
              }}
              checkActionCapacity={checkActionCapacity}
            />
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <div className="h-6 w-48 bg-gray-200 rounded animate-pulse mb-4"></div>
              <div className="space-y-4">
                <div className="h-12 w-full bg-gray-200 rounded animate-pulse"></div>
                <div className="h-12 w-full bg-gray-200 rounded animate-pulse"></div>
              </div>
            </div>
          )}
        </motion.div>

        <IntegrationModal
          integration={selectedIntegration}
          open={isModalOpen}
          onClose={handleCloseModal}
          onEnableIntegration={handleEnableIntegration}
          onToggleAction={handleToggleAction}
          togglingActions={togglingActions}
          agentId={agentId}
        />

        <ShopifyPublicModal
          integration={selectedIntegration}
          open={shopifyPublicDialogOpen}
          onClose={handleCloseShopifyPublicModal}
          onToggleAction={handleToggleAction}
          togglingActions={togglingActions}
          agentId={agentId}
          onDomainChange={handleShopifyPublicDomainChange}
        />

        <div className="space-y-4">
          <motion.h2
            className="text-xl font-semibold text-gray-900 flex items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            Third Party Integrations
            {isHydrating && (
              <span className="text-xs text-gray-500 font-normal flex items-center gap-1">
                <svg
                  className="animate-spin h-3 w-3"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Updating status...
              </span>
            )}
          </motion.h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {[...integrationsState]
              .sort((a, b) => {
                if (a.enabled && !b.enabled) return -1;
                if (!a.enabled && b.enabled) return 1;
                return a.name.localeCompare(b.name);
              })
              .map((integration, index) => (
                <motion.div
                  key={integration.id}
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    duration: 0.4,
                    ease: "easeOut",
                    delay: index * 0.05,
                  }}
                >
                  <IntegrationCard
                    integration={integration}
                    onClick={handleCardClick}
                  />
                </motion.div>
              ))}
          </div>
        </div>
      </div>

      <Script
        src="https://js.stripe.com/v3/pricing-table.js"
        strategy="lazyOnload"
      />
      {showPricingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={() => setShowPricingModal(false)}
            >
              &times;
            </button>
            <div className="mb-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Upgrade Required
              </h3>
              <p className="text-sm text-gray-600">
                {pendingAction
                  ? `Enabling "${pendingAction}" would exceed your current actions limit. Upgrade your plan to enable more actions.`
                  : "You've reached your actions limit. Upgrade your plan to enable more actions."}
              </p>
            </div>
            <stripe-pricing-table
              pricing-table-id={pricingTableId || PRICING_TABLE_IDS.actions}
              publishable-key={STRIPE_PUBLISHABLE_KEY}
              client-reference-id={organizationId}
            />
          </div>
        </div>
      )}

      <Toaster />
    </DashboardLayout>
  );
}
