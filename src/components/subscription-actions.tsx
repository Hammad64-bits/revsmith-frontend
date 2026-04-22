"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { createClient } from "../../supabase/client";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

interface SubscriptionActionsProps {
  isSubscribed: boolean;
  priceId?: string;
  buttonText: string;
  variant?: "default" | "outline" | "destructive";
  className?: string;
}

export function SubscriptionActions({
  isSubscribed,
  priceId,
  buttonText,
  variant = "default",
  className,
}: SubscriptionActionsProps) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleSubscriptionAction = async () => {
    try {
      setLoading(true);

      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/sign-in");
        return;
      }

      if (isSubscribed) {
        // Handle cancellation or plan change
        router.push("/dashboard/subscription/manage");
        return;
      }

      // Create checkout session for new subscription
      if (priceId) {
        const { data, error } = await supabase.functions.invoke(
          "supabase-functions-create-checkout",
          {
            body: {
              price_id: priceId,
              user_id: user.id,
              return_url: window.location.origin + "/dashboard/subscription",
            },
            headers: {
              "X-Customer-Email": user.email || "",
            },
          },
        );

        if (error) {
          console.error("Error creating checkout session:", error);
          return;
        }

        // Redirect to Stripe Checkout
        if (data?.url) {
          window.location.href = data.url;
        }
      }
    } catch (error) {
      console.error("Subscription action error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant={variant}
      className={className}
      onClick={handleSubscriptionAction}
      disabled={loading}
    >
      {loading ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        buttonText
      )}
    </Button>
  );
}
