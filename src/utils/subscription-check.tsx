"use client";

import { redirect } from "next/navigation";
import { createClient } from "../../supabase/client";
import { useEffect, useState } from "react";
import { getFeatureAccess } from "./featureAccess";
import Script from "next/script";
import { PRICING_TABLE_IDS, STRIPE_PUBLISHABLE_KEY, DEFAULT_PRICING_TABLE_ID } from "@/utils/pricing-tables";

interface SubscriptionCheckProps {
  children: React.ReactNode;
  redirectTo?: string;
  bypassCheck?: boolean;
  requiredFeature?: {
    name: keyof typeof PRICING_TABLE_IDS;
    minLimit?: number;
  };
  organizationId?: string;
}

export function SubscriptionCheck({
  children,
  redirectTo = "/dashboard/subscription",
  bypassCheck = true,
  requiredFeature,
  organizationId,
}: SubscriptionCheckProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [pricingTableId, setPricingTableId] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    async function checkAccess() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          redirect("/sign-in");
          return;
        }

        if (bypassCheck) {
          setHasAccess(true);
          setIsLoading(false);
          return;
        }

        // If no specific feature is required, just check subscription status (legacy)
        if (!requiredFeature) {
          setHasAccess(true);
          setIsLoading(false);
          return;
        }

        // If organizationId is provided, first check subscription-organization table
        if (organizationId) {
          // Check if organization has any subscription
          const { data: subscriptionData, error: subscriptionError } = await supabase
            .from('subscription_organization')
            .select('organization_id')
            .eq('organization_id', organizationId)
            .single();

          if (subscriptionError || !subscriptionData) {
            // No subscription found, show default pricing table
            setPricingTableId(DEFAULT_PRICING_TABLE_ID);
            setHasAccess(false);
            setIsLoading(false);
            setShowModal(true);
            return;
          }

          // Organization has subscription, proceed with feature access check
          const featureAccess = await getFeatureAccess(organizationId);
          if (!featureAccess) {
            setPricingTableId(PRICING_TABLE_IDS[requiredFeature.name]);
            setHasAccess(false);
            setIsLoading(false);
            setShowModal(true);
            return;
          }

          let access = false;

          if (requiredFeature.name === "agents") {
            access = featureAccess.canCreateAgent;
          } else if (requiredFeature.name === "conversations") {
            access = featureAccess.canCreateConversation;
          } else if (requiredFeature.name === "actions") {
            access = featureAccess.canCreateCustomTool;
          }

          setPricingTableId(PRICING_TABLE_IDS[requiredFeature.name]);
          console.log("PRICING_TABLE_IDS", PRICING_TABLE_IDS);
          setHasAccess(access);
          setIsLoading(false);
          if (!access) setShowModal(true);
          return;
        }

        // Fallback: deny access
        setHasAccess(false);
        setIsLoading(false);
      } catch (error) {
        console.error('Error in access check:', error);
        setHasAccess(false);
        setIsLoading(false);
      }
    }

    checkAccess();
  }, [bypassCheck, requiredFeature, organizationId, supabase]);

  if (isLoading) {
    return null; // Or a loading spinner if you prefer
  }

  return (
    <>
      <Script 
        src="https://js.stripe.com/v3/pricing-table.js"
        strategy="lazyOnload"
      />
      {!hasAccess && showModal && requiredFeature && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-4xl w-full relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
              onClick={() => setShowModal(false)}
            >
              &times;
            </button>
            <stripe-pricing-table
              pricing-table-id={pricingTableId || PRICING_TABLE_IDS[requiredFeature.name]}
              publishable-key={STRIPE_PUBLISHABLE_KEY}
              client-reference-id={organizationId}
            />
          </div>
        </div>
      )}
      {children}
    </>
  );
}
