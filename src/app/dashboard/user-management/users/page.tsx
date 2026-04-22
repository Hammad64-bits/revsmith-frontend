'use client'
import DashboardLayout from "@/components/dashboard-layout";
import { SubscriptionCheck } from "@/utils/subscription-check";
import { createClient } from "../../../../../supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InviteUserForm } from "./components/InviteUserFrom";
import { useEffect, useState, Suspense } from "react";
import Loader from "@/components/styling/Loader";
import { Toaster } from "@/components/ui/toaster";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import UsersTable from "./components/UsersTable";
import HumanAnalyticsSection from "@/app/dashboard/user-management/users/analytics-human/HumanAnalyticsSection";
import ActivityTable from "./components/ActivityTable";
import TeamActivityStats from "./components/TeamActivityStats";
import { useUser } from "@/app/context/UserContext";
import { useSearchParams, usePathname } from "next/navigation";


function UsersPageContent() {
  const { user, supabase, loading: userLoading } = useUser();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [usersByOrg, setUsersByOrg] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCurrentUserOwner, setIsCurrentUserOwner] = useState(false);
  const [isCurrentUserAdmin, setIsCurrentUserAdmin] = useState(false);
  const [userActivity, setUserActivity] = useState<any[]>([]);

  // Tab state management - use local state for instant updates
  const validTabs = ['teams', 'users', 'performance'] as const;
  const [activeTab, setActiveTab] = useState<string>(() => {
    // Initialize from URL on mount
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      return tabParam && validTabs.includes(tabParam as any) ? tabParam : 'teams';
    }
    return 'teams';
  });

  // Sync local state with URL changes (e.g., browser back/forward)
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const newTab = tabParam && validTabs.includes(tabParam as any) ? tabParam : 'teams';
    if (newTab !== activeTab) {
      setActiveTab(newTab);
    }
  }, [searchParams, activeTab]);


  const fetchData = async () => {
    try {
      // Check if user is available
      if (!user) {
        console.error('User not available for data fetching');
        setLoading(false);
        return;
      }

      // Get current user
      setCurrentUser(user);

      if (user?.user_metadata.role === 'owner') {
        setIsCurrentUserOwner(true);
        setIsCurrentUserAdmin(false);
      } else if (user?.user_metadata.role === 'admin') {
        setIsCurrentUserOwner(false);
        setIsCurrentUserAdmin(true);
      } else {
        setIsCurrentUserOwner(false);
        setIsCurrentUserAdmin(false);
      }

      // Get users by organization
      const { data: orgUsers, error: usersByOrgError } = await supabase.rpc('get_users_by_org_id');
      const { data: userActivity, error: userActivityError } = await supabase.from('users').select('*').eq('organization_id', user?.user_metadata.organization_id);

      if (orgUsers) {
        setUsersByOrg(orgUsers);
      }
      if (userActivity) {
        // Get latest status log timestamps for each user via API (requires service role)
        const userIds = userActivity.map((u: any) => u.id).filter(Boolean);
        if (userIds.length > 0) {
          try {
            const response = await fetch('/api/user/protected/status-logs', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ userIds }),
            });

            if (response.ok) {
              const { statusLogs } = await response.json();
              
              // Add statusChangedAt to each user object
              const userActivityWithStatus = userActivity.map((u: any) => ({
                ...u,
                statusChangedAt: statusLogs[u.id] || null
              }));
              
              // Debug: Log to verify data
              if (process.env.NODE_ENV === 'development') {
                const usersWithStatus = userActivityWithStatus.filter((u: any) => u.statusChangedAt);
                console.log('Users with statusChangedAt:', usersWithStatus.length);
              }
              
              setUserActivity(userActivityWithStatus);
            } else {
              const errorData = await response.json();
              console.error('Error fetching status logs:', errorData.error);
              setUserActivity(userActivity.map((u: any) => ({ ...u, statusChangedAt: null })));
            }
          } catch (error) {
            console.error('Error fetching status logs:', error);
            setUserActivity(userActivity.map((u: any) => ({ ...u, statusChangedAt: null })));
          }
        } else {
          setUserActivity(userActivity);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshUsersList = async () => {
    try {
      // Get users by organization (only refresh the users list, not the current user)
      const { data: orgUsers, error: usersByOrgError } = await supabase.rpc('get_users_by_org_id');
      if (orgUsers) {
        setUsersByOrg(orgUsers);
      }
    } catch (error) {
      console.error('Error refreshing users list:', error);
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      const supabaseClient = createClient();

      // Update user role in the database
      const { error } = await supabaseClient
        .from('users')
        .update({ role: newRole })
        .eq('id', userId)
        .eq('organization_id', currentUser?.user_metadata.organization_id);

      await fetch(`/api/user/protected/update-metadata`, {
        method: 'POST',
        body: JSON.stringify({ userId, role: newRole }),
      });

      if (error) {
        console.error('Error updating user role:', error);
        return false;
      }

      // Refresh the users list to show updated role
      await refreshUsersList();
      return true;
    } catch (error) {
      console.error('Error updating user role:', error);
      return false;
    }
  };

  const updateUserStatus = async (userId: string, newStatus: string) => {
    try {
      // Get organization ID and current admin's user ID
      const organizationId = currentUser?.user_metadata?.organization_id;
      const changedBy = currentUser?.id;

      if (!organizationId || !changedBy) {
        console.error('Missing organization ID or admin user ID');
        return false;
      }

      // Call the update-status endpoint with admin's ID as changedBy
      const response = await fetch('/api/user/protected/update-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: userId,
          status: newStatus,
          organizationId: organizationId,
          changedBy: changedBy
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Error updating user status:', errorData.error);
        return false;
      }

      // Refresh the user activity data to show updated status
      const { data: userActivity, error: userActivityError } = await supabase.from('users').select('*').eq('organization_id', user?.user_metadata.organization_id);
      if (userActivity) {
        // Refresh status log timestamps via API (requires service role)
        const userIds = userActivity.map((u: any) => u.id).filter(Boolean);
        if (userIds.length > 0) {
          try {
            const response = await fetch('/api/user/protected/status-logs', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ userIds }),
            });

            if (response.ok) {
              const { statusLogs } = await response.json();
              
              const userActivityWithStatus = userActivity.map((u: any) => ({
                ...u,
                statusChangedAt: statusLogs[u.id] || null
              }));
              setUserActivity(userActivityWithStatus);
            } else {
              const errorData = await response.json();
              console.error('Error fetching status logs:', errorData.error);
              setUserActivity(userActivity.map((u: any) => ({ ...u, statusChangedAt: null })));
            }
          } catch (error) {
            console.error('Error fetching status logs:', error);
            setUserActivity(userActivity.map((u: any) => ({ ...u, statusChangedAt: null })));
          }
        } else {
          setUserActivity(userActivity);
        }
      }

      return true;
    } catch (error) {
      console.error('Error updating user status:', error);
      return false;
    }
  };

  const updateUserMaxConversations = async (userId: string, newMaxConversations: number) => {
    try {
      const supabaseClient = createClient();

      // Update user max conversations count in the database
      const { error } = await supabaseClient
        .from('users')
        .update({ max_conversations_count: newMaxConversations })
        .eq('id', userId)
        .eq('organization_id', currentUser?.user_metadata.organization_id);

      if (error) {
        console.error('Error updating user max conversations:', error);
        return false;
      }

      // Refresh the user activity data to show updated max conversations
      const { data: userActivity, error: userActivityError } = await supabase.from('users').select('*').eq('organization_id', user?.user_metadata.organization_id);
      if (userActivity) {
        setUserActivity(userActivity);
      }

      return true;
    } catch (error) {
      console.error('Error updating user max conversations:', error);
      return false;
    }
  };

  // Handle tab change - update local state immediately and sync URL asynchronously
  const handleTabChange = (value: string) => {
    // Update local state immediately for instant UI feedback
    setActiveTab(value);
    
    // Update URL without triggering router navigation (faster)
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (value === 'teams') {
        // Remove tab param if it's the default
        params.delete('tab');
      } else {
        params.set('tab', value);
      }
      const newQuery = params.toString();
      const newUrl = newQuery ? `${pathname}?${newQuery}` : pathname;
      window.history.replaceState(null, '', newUrl);
    }
  };

  useEffect(() => {
    // Only fetch data when user is available and context is not loading
    if (user && !userLoading) {
      fetchData();
    }
  }, [user, userLoading]);

  // Pagination logic
  const totalItems = usersByOrg.length;
  let totalOwners = 0;
  let totalAdmins = 0;
  let totalAgents = 0;
  let totalUnconfirmed = 0;
  for(let user of usersByOrg){
    if(user.email_confirmed_at) {
      if(user.role === 'owner') totalOwners++;
      if(user.role === 'admin') totalAdmins++;
      if(user.role === 'agent') totalAgents++;
    } else {
      totalUnconfirmed++;
    }
  }


  if (loading || userLoading) {
    return (
      <SubscriptionCheck bypassCheck={true}>
        <DashboardLayout>
          <Loader title="Loading your users" subtitle="Please wait while we fetch your data..." />
        </DashboardLayout>
      </SubscriptionCheck>
    );
  }

  return (
    <SubscriptionCheck bypassCheck={true}>
      <DashboardLayout>
        <div className="w-full">
          <div className="container max-w-5xl mx-auto px-4 py-8 flex flex-col gap-8">

            {/* Users List */}
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: 0.05 }}
              className="w-full"
            >
              <Card className="shadow-none overflow-visible">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div className="flex flex-col gap-0">
                      <CardTitle>Team Members</CardTitle>
                      <CardDescription>
                      Manage your users and View their perfomance
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-4 " >
                      <InviteUserForm orgUsers={usersByOrg} onInviteSuccess={refreshUsersList} disabled={!(isCurrentUserOwner || isCurrentUserAdmin)} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="overflow-visible">
                  <Tabs value={activeTab} onValueChange={handleTabChange} className="overflow-visible">
                    <TabsList className="overflow-visible">
                      <TabsTrigger value="teams">Team Activity</TabsTrigger>
                      <TabsTrigger value="users">Team Roles</TabsTrigger>
                      <TabsTrigger value="performance">Perfomance</TabsTrigger>
                    </TabsList>
                    <TabsContent value="users" className="overflow-visible">
                      <UsersTable users={usersByOrg} isCurrentUserOwner={isCurrentUserOwner} isCurrentUserAdmin={isCurrentUserAdmin} updateUserRole={updateUserRole} />
                    </TabsContent>
                    <TabsContent value="teams" className="overflow-visible">
                      <TeamActivityStats />
                      <ActivityTable users={userActivity.filter(user => user.role !== 'owner' && user.role !== 'admin')} isCurrentUserOwner={isCurrentUserOwner} isCurrentUserAdmin={isCurrentUserAdmin} updateUserRole={updateUserRole} updateUserStatus={updateUserStatus} updateUserMaxConversations={updateUserMaxConversations} />
                    </TabsContent>
                    <TabsContent value="performance" className="overflow-visible">
                      <HumanAnalyticsSection />
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
              {/* Human Analytics Section */}
              {/* <div className="mt-8">
                <HumanAnalyticsSection />
              </div> */}
            </motion.div>
          </div>

        </div>
        <Toaster />
      </DashboardLayout>
    </SubscriptionCheck>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={
      <SubscriptionCheck bypassCheck={true}>
        <DashboardLayout>
          <Loader title="Loading your users" subtitle="Please wait while we fetch your data..." />
        </DashboardLayout>
      </SubscriptionCheck>
    }>
      <UsersPageContent />
    </Suspense>
  );
}
