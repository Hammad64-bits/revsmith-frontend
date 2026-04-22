import DashboardLayout from "@/components/dashboard-layout";
import { createClient } from "../../../../supabase/server";
import { redirect } from "next/navigation";
import { SubscriptionCheck } from "@/utils/subscription-check";
import { UserPlus, Users, Building, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SupabaseOrganization } from "../../../../supabase/supabase-helper";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default async function UserManagement() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  try {
    if (user) {
      const org = await new SupabaseOrganization().getCurrentOrganizationByUserId(user.id);
    }
    else {
      console.log("No user found");
    }
  } catch (error) {
    console.error("No organization found for user");
  }
  

  if (!user) {
    return redirect("/sign-in");
  }

  // Fetch user count
  const { count: userCount } = await supabase
    .from("users")
    .select("*", { count: "exact", head: true });

  // Fetch organization count
  const { count: orgCount } = await supabase
    .from("organizations")
    .select("*", { count: "exact", head: true });

  return (
    <SubscriptionCheck bypassCheck={true}>
      <DashboardLayout>
        <div className="w-full">
          <div className="container max-w-5xl mx-auto px-4 py-8 flex flex-col gap-8">
            {/* Header Section */}
            <header className="flex flex-col gap-4">
              <h1 className="text-3xl font-bold">
                User & Organization Management
              </h1>
              <p className="text-muted-foreground">
                Manage users, roles, and organizational structure
              </p>
            </header>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    <span>Users</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{userCount || 0}</div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Total registered users
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building className="h-5 w-5 text-primary" />
                    <span>Organizations</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">{orgCount || 0}</div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Active organizations
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Shield className="h-5 w-5 text-primary" />
                    <span>Roles</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {/* <div className="text-3xl font-bold">{roleCount || 0}</div> */}
                  <p className="text-sm text-muted-foreground mt-1">
                    Custom roles defined
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Action Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5" />
                    <span>Manage Users</span>
                  </CardTitle>
                  <CardDescription>Add and edit team members</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Invite new users and manage existing team members
                  </p>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" asChild>
                    <a href="/dashboard/user-management/users">Manage Users</a>
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building className="h-5 w-5" />
                    <span>Organizations</span>
                  </CardTitle>
                  <CardDescription>
                    Manage organizational structure
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Create and manage organizations and departments
                  </p>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" asChild>
                    <a href="/dashboard/user-management/organizations">
                      Manage Organizations
                    </a>
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    <span>Roles & Permissions</span>
                  </CardTitle>
                  <CardDescription>Configure access controls</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Define roles and set granular permissions
                  </p>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" asChild>
                    <a href="/dashboard/user-management/roles">
                      Configure Roles
                    </a>
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    <span>Team Settings</span>
                  </CardTitle>
                  <CardDescription>Configure team preferences</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Set up team-wide settings and defaults
                  </p>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" variant="outline">
                    Team Settings
                  </Button>
                </CardFooter>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>
                  Latest user and organization changes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-md border">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <UserPlus className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">New user joined</p>
                      <p className="text-xs text-muted-foreground">
                        {user.email} joined the platform
                      </p>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date().toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 rounded-md border">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <Building className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        Organization created
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Default organization was created
                      </p>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date().toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    </SubscriptionCheck>
  );
}
