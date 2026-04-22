"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import {
  UserCircle,
  Sparkles,
  LogOut,
  MessageSquare,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import Image from "next/image";
import {
  CustomerDetails,
  SubscriptionStatus,
} from "@/app/dashboard/subscription/page";
import { FeatureCapacity } from "@/app/dashboard/subscription/page";
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "./ui/tooltip";
import Script from "next/script";
import {
  STRIPE_PUBLISHABLE_KEY,
  DEFAULT_PRICING_TABLE_ID,
} from "@/utils/pricing-tables";
import { UserStatus } from "@/types/supabase";
import { useToast } from "@/hooks/use-toast";
import { ChevronDown } from "lucide-react";
import { useUser } from "../app/context/UserContext";
import { useUserStatus } from "@/contexts/UserStatusContext";
import { UserStatusSelector } from "./ui/user-status-selector";
import { cn } from "@/lib/utils";


export default function DashboardNavbar() {

  const { user, supabase } = useUser();
  const { userStatus, updateUserStatus, isLoading: isStatusLoading } = useUserStatus();

  if(user === null) {
    return null;
  }
  
  const router = useRouter();
  const pathname = usePathname();
  const [comingSoonOpen, setComingSoonOpen] = useState(false);
  const [modalContent, setModalContent] = useState({
    title: "",
    description: "",
  });
  const [customerId, setCustomerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscriptionStatus, setSubscriptionStatus] =
    useState<SubscriptionStatus | null>(null);
  const [featureCapacity, setFeatureCapacity] =
    useState<FeatureCapacity | null>(null);
  const [featureConsumption, setFeatureConsumption] =
    useState<FeatureCapacity | null>(null);
  const [customerDetails, setCustomerDetails] =
    useState<CustomerDetails | null>(null);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [subscriptionId, setSubscriptionId] = useState<string | null>(null);
  const [isStatusSelectorOpen, setIsStatusSelectorOpen] = useState(false);
  const isActive = (path: string) => {
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  // Status configuration for button display
  const statusConfig = {
    available: { color: "#10B981", label: "Available" },
    offline: { color: "#6B7280", label: "Offline" },
    busy: { color: "#F59E0B", label: "Busy" },
    onBreak: { color: "#F59E0B", label: "On Break" },
    unavailable: { color: "#6B7280", label: "Unavailable" },
  };

  const currentStatusConfig = statusConfig[userStatus as keyof typeof statusConfig] || statusConfig.offline;

  const fetchSubscriptionData = async () => {
    try {

      if (!user?.user_metadata?.organization_id) return;

      const { data: subscriptionStatusData } = await supabase
        .from("subscriptions")
        .select("status")
        .eq("organization_id", user?.user_metadata?.organization_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();
      setSubscriptionStatus(subscriptionStatusData);

      const { data: featureCapacityData } = await supabase
        .from("subscription_organization")
        .select("feature_capacity, feature_consumption, subscription_id")
        .eq("organization_id", user?.user_metadata?.organization_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (featureCapacityData?.feature_capacity) {
        setFeatureCapacity(featureCapacityData.feature_capacity);
        setFeatureConsumption(featureCapacityData.feature_consumption);
      }

      setSubscriptionId(featureCapacityData?.subscription_id);
      const { data: subscriptionData, error: subscriptionError } =
        await supabase
          .from("subscriptions")
          .select("customer_id, created_at")
          .eq("organization_id", user?.user_metadata?.organization_id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

      if (subscriptionData?.customer_id) {
        setCustomerId(subscriptionData.customer_id);

        const baseUrl =
          process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
        const customerResponse = await fetch(
          `${baseUrl}/api/stripe/protected/customer-details`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              customerId: subscriptionData.customer_id,
            }),
          }
        );
        const customerDetails = await customerResponse.json();
        setCustomerDetails(customerDetails);
      } else {
        setCustomerDetails(null);
      }
    } catch (error) {
      console.error("Error fetching subscription data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getNavItems = () => {
    const allNavItems = [
      {
        href: "/dashboard/agents",
        label: "Agents",
        roles: ["owner", "admin"],
      },
      {
        href: "/dashboard/user-management/users",
        label: "Team",
        roles: ["owner", "admin"],
      },
      {
        href: "/dashboard/subscription",
        label: "Subscription",
        roles: ["owner", "admin"],
      },
      {
        href: "/dashboard/consolidated-inbox",
        label: "Inbox",
        roles: ["owner", "admin", "member", "agent"],
      },
      {
        href: "/dashboard/human-analytics",
        label: "Human Analytics",
        roles: ["owner", "admin"],
      }
    ];

    return allNavItems.filter((item) => item.roles.includes(user.user_metadata?.role));
  };

  const navItems = getNavItems();

  useEffect(() => {
    fetchSubscriptionData();
  }, []);

  return (
    <>
      <Script
        src="https://js.stripe.com/v3/pricing-table.js"
        strategy="lazyOnload"
      />
      <nav
        className={`w-full border-b border-gray-200 bg-white sticky top-0 z-50 ${user.user_metadata?.role === "agent" ? "py-3" : "pt-3"}`}
      >
        <div className="container mx-auto px-4 flex justify-between items-center">
          <div
            className="flex items-center space-x-2 w-fit"
            onClick={() => router.push("/")}
            style={{ cursor: "pointer" }}
          >
            <Image
              src="/Website/squaredLogo.webp"
              alt="RevSmith"
              height={60}
              width={60}
            />
          </div>
          <div className="flex gap-2 items-center">
            <div className="flex items-center gap-2">
              <div className="p-2 relative">
                <Button
                  variant="ghost"
                  className="w-full flex justify-between gap-2 items-center p-2 h-auto hover:bg-muted/50"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsStatusSelectorOpen(!isStatusSelectorOpen);
                  }}
                  disabled={isStatusLoading}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: currentStatusConfig.color,
                      }}
                    />
                    <span className="text-xs font-medium">{currentStatusConfig.label}</span>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-3 w-3 transition-transform duration-200",
                      isStatusSelectorOpen && "rotate-180"
                    )}
                  />
                </Button>

                {isStatusSelectorOpen && (
                  <UserStatusSelector
                    onClose={() => setIsStatusSelectorOpen(false)}
                    size="md"
                  />
                )}
              </div>

              {user.user_metadata?.role === "owner" && (
                <div className="flex items-center gap-2">
                  {loading ? (
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  ) : subscriptionId === null ? (
                    <div className="flex items-center justify-center gap-2">
                      <p className="text-sm text-bold text-orange-500 font-bold bg-orange-500/10 border border-orange-400 rounded-md px-2 py-1">
                        Free
                      </p>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => setShowPricingModal(true)}
                      >
                        Upgrade
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-green-500 font-bold bg-green-500/10 border border-green-500 rounded-md px-2 py-1">
                      Paid
                    </p>
                  )}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <div className="flex items-center gap-2">
                          <div className="p-1 bg-gray-200 rounded-lg text-black group-hover:scale-110 transition-transform duration-200">
                            <MessageSquare className="h-4 w-4" />
                          </div>
                          <div>
                            {loading ? (
                              <div>
                                <Loader2 className="h-4 w-4 animate-spin" />
                              </div>
                            ) : (
                              <p className="text-sm text-black">
                                {featureConsumption?.conversations}/
                                {featureCapacity?.conversations.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Messages</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full ml-2 hover:bg-gray-100 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border-2 border-primary/20 shadow-sm">
                    <UserCircle className="h-6 w-6 text-primary" />
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-fit p-2">
                <div className="flex flex-col space-y-1 p-2 mb-2 bg-muted/50 rounded-md">
                  <p className="font-medium text-sm text-center">
                    {user.user_metadata?.full_name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user.email}
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuSeparator />
                <DropdownMenuItem className="flex justify-center">
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => setShowPricingModal(true)}
                  >
                    Upgrade Plan
                  </Button>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={async () => {
                    await supabase.auth.signOut();
                    router.push("/");
                  }}
                  className="cursor-pointer flex justify-center items-center gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        {user.user_metadata?.role !== "agent" && (
          <div className="container mx-auto px-4 flex justify-center">
            <div className="flex items-center gap-8">
              <div className="flex items-center">
                {!user.user_metadata?.role ? (
                  <>
                  </>
                ) : (
                  navItems.map((item, index) => (
                    <Link key={index} href={item.href}>
                      <Button
                        variant="ghost"
                        className={`px-4 ${isActive(item.href) ? "border-b-2 border-primary rounded-none" : ""}`}
                      >
                        {item.label}
                      </Button>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {showPricingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-5xl w-full relative min-h-[500px]">
            <button
              className="absolute top-2 right-5 text-gray-500 hover:text-gray-700 text-2xl"
              onClick={() => setShowPricingModal(false)}
            >
              &times;
            </button>
            <stripe-pricing-table
              pricing-table-id={DEFAULT_PRICING_TABLE_ID}
              publishable-key={STRIPE_PUBLISHABLE_KEY}
              client-reference-id={user.user_metadata?.organization_id}
            />
          </div>
        </div>
      )}

      <Dialog open={comingSoonOpen} onOpenChange={setComingSoonOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-yellow-500" />
              {modalContent.title}
            </DialogTitle>
            <DialogDescription>{modalContent.description}</DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-4">
            <div className="text-5xl">🚀</div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
