"use client"

import DashboardLayout from "@/components/dashboard-layout";
import { createClient } from "../../../../supabase/client";
import { redirect } from "next/navigation";
import { useEffect, useState } from "react";
import Script from "next/script";
import { User } from '@supabase/supabase-js';
import { DEFAULT_PRICING_TABLE_ID } from "@/utils/pricing-tables";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Users, Bot, Wrench, MessageSquare } from "lucide-react";
import Loader from "@/components/styling/Loader";
import { motion } from "framer-motion";
// import { StripePricingTable } from "@stripe/stripe-js";

export interface CustomerDetails {
  id: string;
  email: string;
  name: string;
  currency: string;
  address: {
    country: string | null;
    city: string | null;
    line1: string | null;
    line2: string | null;
    postal_code: string | null;
    state: string | null;
  };
  created: number;
  delinquent: boolean;
  description: string | null;
  phone: string | null;
}

export interface SubscriptionStatus {
  status: string;
}

export interface FeatureCapacity {
  users: number;
  agents: number;
  actions: number;
  conversations: number;
}

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'stripe-pricing-table': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          'pricing-table-id': string;
          'publishable-key': string;
        },
        HTMLElement
      >;
    }
  }
}

export default function SubscriptionPage() {
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus | null>(null);
  const [featureCapacity, setFeatureCapacity] = useState<FeatureCapacity | null>(null);
  const [featureConsumption, setFeatureConsumption] = useState<FeatureCapacity| null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClient();

        // Get user data
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          redirect("/sign-in");
        }
        setUser(user);
        setUserEmail(user.email || null);
        setOrganizationId(user?.user_metadata?.organization_id);

        // Fetch subscription status from subscriptions table
        const { data: subscriptionStatusData } = await supabase
          .from('subscriptions')
          .select('status')
          .eq('organization_id', user?.user_metadata?.organization_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        setSubscriptionStatus(subscriptionStatusData);

        // Fetch feature capacity from subscription_organization table
        const { data: featureCapacityData } = await supabase
          .from('subscription_organization')
          .select('feature_capacity, feature_consumption')
          .eq('organization_id', user?.user_metadata?.organization_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (featureCapacityData?.feature_capacity) {
          
          setFeatureCapacity(featureCapacityData.feature_capacity);
          setFeatureConsumption(featureCapacityData.feature_consumption);
        }

        // Fetch subscription data
        const { data: subscriptionData, error: subscriptionError } = await supabase
          .from("subscriptions")
          .select("customer_id, created_at")
          .eq("organization_id", user?.user_metadata?.organization_id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (subscriptionData?.customer_id) {
          setCustomerId(subscriptionData.customer_id);

          // Fetch customer details if we have a customer ID
          const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
          const customerResponse = await fetch(`${baseUrl}/api/stripe/protected/customer-details`, {
            method: "POST",
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ customerId: subscriptionData.customer_id }),
          });
          const customerDetails = await customerResponse.json();
          setCustomerDetails(customerDetails);

          if(customerDetails){
            let customSubs = await fetch(`${baseUrl}/api/stripe/protected/customer-subscriptions`, {
              method: "POST",
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ customerId: subscriptionData.customer_id }),
            });
            let customSubsData = await customSubs.json();
         
          }
        } else {
          setCustomerDetails(null);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []); // Empty dependency array means this runs once on mount

  const handleManageSubscription = () => {
    if (userEmail) {
      const portalUrl = `${process.env.NEXT_PUBLIC_CUSTOMER_PORTAL}?prefilled_email=${encodeURIComponent(userEmail)}`;
      window.location.href = portalUrl;
    }
  };

  if (loading) {
    return <DashboardLayout>
      <Loader title="Loading your subscription" subtitle="Please wait while we fetch your data..." />
    </DashboardLayout>;
  }

  // Check if required values are available
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  if (!publishableKey) {
    return <DashboardLayout><div>Error: Stripe publishable key not configured</div></DashboardLayout>;
  }

  if (!organizationId) {
    return <DashboardLayout><div>Error: Organization ID not found</div></DashboardLayout>;
  }

  if (!DEFAULT_PRICING_TABLE_ID) {
    return <DashboardLayout><div>Error: Pricing table ID not configured</div></DashboardLayout>;
  }


  return (
    <DashboardLayout>
      <Script
        src="https://js.stripe.com/v3/pricing-table.js"
        strategy="afterInteractive"
      />
      <div className="max-w-6xl mx-auto space-y-8 p-6">
        {/* Header Section */}
        <div>

          <h1 className="text-2xl font-semibold tracking-tight">Subscription</h1>
          <p className="text-muted-foreground">
            Manage your organization's subscription and billing details
          </p>

        </div>


<motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 }}
                    className="w-full"
                  >
        <div>

        
        {/* Customer Info & Status Card */}
        <Card className="hover:bg-gray-50/80 transition-all hover:shadow-md shadow-none">
          {/* <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full -translate-y-16 translate-x-16 opacity-50"></div> */}
          <CardHeader className="relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-black rounded-full flex items-center justify-center text-white font-bold text-lg">
                  {customerDetails?.name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div>
                  <CardTitle className="text-xl">{customerDetails?.name || 'Organization'}</CardTitle>
                  <CardDescription className="text-sm">{customerDetails?.email || user?.email}</CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {subscriptionStatus?.status ? (
                  <div className={`px-4 py-2 rounded-full ${subscriptionStatus.status === 'active'
                      ? ' text-black border border-green-400'
                      : ' text-black border border-amber-400'
                    } text-sm font-semibold flex items-center gap-2`}>
                    <div className={`w-2 h-2 rounded-full ${subscriptionStatus.status === 'active' ? 'bg-green-500' : 'bg-amber-500'
                      } animate-pulse`}></div>
                    {subscriptionStatus.status.charAt(0).toUpperCase() + subscriptionStatus.status.slice(1)}
                  </div>
                ) : (
                  <div className="px-4 py-2 rounded-full bg-gray-100 text-gray-700 border border-gray-200 text-sm font-semibold flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                    No Active Subscription
                  </div>
                )}
                {userEmail && (
                  <Button
                    onClick={handleManageSubscription}
                    className="gap-2 bg-black text-white border-0 shadow-lg hover:shadow-xl transition-all duration-200"
                  >
                    <Shield className="h-4 w-4" />
                    Manage Billing
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Feature Capacity Cards */}
        {featureCapacity && (
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-2">Your Plan Limits</h2>
              <p className="text-muted-foreground">Current usage and available capacity</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card 
             className="hover:bg-gray-50/80 transition-all hover:shadow-md shadow-none">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-black rounded-xl text-white group-hover:scale-110 transition-transform duration-200">
                      <Users className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-black">
                        {featureConsumption?.users}/
                        {featureCapacity.users}</p>
                      <p className="text-sm text-black font-medium">Team Members</p>
                      <p className="text-xs text-muted-foreground">Available seats</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:bg-gray-50/80 transition-all hover:shadow-md shadow-none">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-black rounded-xl text-white group-hover:scale-110 transition-transform duration-200">
                      <Bot className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-black">
                        {featureConsumption?.agents}/
                        {featureCapacity.agents}</p>
                      <p className="text-sm text-black font-medium">AI Agents</p>
                      <p className="text-xs text-muted-foreground">Bot instances</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:bg-gray-50/80 transition-all hover:shadow-md shadow-none">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-black rounded-xl text-white group-hover:scale-110 transition-transform duration-200">
                      <Wrench className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-black">
                        {featureConsumption?.actions}/
                        {featureCapacity.actions}</p>
                      <p className="text-sm text-black font-medium">Actions</p>
                      <p className="text-xs text-muted-foreground">Automation tools</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:bg-gray-50/80 transition-all hover:shadow-md shadow-none">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-black rounded-xl text-white group-hover:scale-110 transition-transform duration-200">
                      <MessageSquare className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-black">
                        {featureConsumption?.conversations}/
                        {featureCapacity.conversations.toLocaleString()}
                      </p>
                      <p className="text-sm text-black font-medium">Conversations</p>
                      <p className="text-xs text-muted-foreground">Monthly limit</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Pricing Table - Full Width */}
        {(!subscriptionStatus?.status || subscriptionStatus.status !== 'active') && (
          <Card className="shadow-xl border-0 bg-gradient-to-br from-white to-gray-50/30 overflow-hidden">
            <CardHeader className="text-center bg-gradient-to-r from-blue-600 to-purple-600 text-white">
              <CardTitle className="text-2xl">Upgrade Your Plan</CardTitle>
              <CardDescription className="text-blue-100">
                Choose the perfect plan for your organization's needs
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="w-full">
                <stripe-pricing-table
                  pricing-table-id={DEFAULT_PRICING_TABLE_ID}
                  publishable-key={publishableKey}
                  client-reference-id={organizationId}
                  className="w-full"
                />
              </div>
            </CardContent>
          </Card>
        )}
        </div>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}