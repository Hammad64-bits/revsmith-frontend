"use client";

import { createClient } from "../../supabase/client";
import { useEffect, useState } from "react";
import { getFeatureAccess } from "./featureAccess";
import Script from "next/script";
import { PRICING_TABLE_IDS, STRIPE_PUBLISHABLE_KEY, DEFAULT_PRICING_TABLE_ID } from "@/utils/pricing-tables";

interface ActionsSubscriptionCheckProps {
  children: React.ReactNode | ((context: { checkActionCapacity: (actionName: string) => Promise<boolean>; handleActionEnable: (actionName: string) => Promise<boolean> }) => React.ReactNode);
  organizationId?: string;
  onActionEnableAttempt?: (actionName: string) => Promise<boolean>;
}

export function ActionsSubscriptionCheck({
  children,
  organizationId,
  onActionEnableAttempt,
}: ActionsSubscriptionCheckProps) {
  const [showModal, setShowModal] = useState(false);
  const [pricingTableId, setPricingTableId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const supabase = createClient();

  // Function to check if enabling an action would exceed capacity
  const checkActionCapacity = async (actionName: string): Promise<boolean> => {
    if (!organizationId) {
      console.error('Organization ID not provided');
      return false;
    }

    try {
      const featureAccess = await getFeatureAccess(organizationId);
      if (!featureAccess) {
        // No subscription found, show pricing table
        setPricingTableId(DEFAULT_PRICING_TABLE_ID);
        setPendingAction(actionName);
        setShowModal(true);
        return false;
      }

      // Check if enabling this action would exceed the actions capacity
      const currentActionsCount = featureAccess.consumption["actions"] ?? 0;
      const actionsCapacity = featureAccess.capacity["actions"] ?? 0;

      if (currentActionsCount >= actionsCapacity) {
        // Would exceed capacity, show pricing table
        setPricingTableId(PRICING_TABLE_IDS.actions);
        setPendingAction(actionName);
        setShowModal(true);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error checking action capacity:', error);
      return false;
    }
  };

  // Enhanced action enable handler that checks capacity
  const handleActionEnable = async (actionName: string): Promise<boolean> => {
    const hasCapacity = await checkActionCapacity(actionName);
    
    if (hasCapacity && onActionEnableAttempt) {
      return await onActionEnableAttempt(actionName);
    }
    
    return false;
  };

  // Create a context or prop that can be passed to child components
  const subscriptionContext = {
    checkActionCapacity,
    handleActionEnable,
  };

  return (
    <>
      <Script 
        src="https://js.stripe.com/v3/pricing-table.js"
        strategy="lazyOnload"
      />
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={() => setShowModal(false)}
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
                  : "You've reached your actions limit. Upgrade your plan to enable more actions."
                }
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
      {/* Pass the subscription context to children */}
      {typeof children === 'function' 
        ? children(subscriptionContext)
        : children
      }
    </>
  );
} 