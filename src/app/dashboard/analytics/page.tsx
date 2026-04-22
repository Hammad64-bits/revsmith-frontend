import DashboardLayout from "@/components/dashboard-layout";
import { createClient } from "../../../../supabase/server";
import { redirect } from "next/navigation";
import { SubscriptionCheck } from "@/utils/subscription-check";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  PieChart,
  LineChart,
  Users,
  MessageSquare,
  Clock,
  CheckCircle,
  XCircle,
  Filter,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AnalyticsCustomizer from "@/components/analytics-customizer";

export default async function AnalyticsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return redirect("/sign-in");
  }

  return (
    <SubscriptionCheck bypassCheck={true}>
      <DashboardLayout>
        <div className="w-full">
          <div className="container mx-auto px-4 py-8 flex flex-col gap-8">
            {/* Header Section */}
            <header className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Analytics Dashboard</h1>
                <AnalyticsCustomizer />
              </div>
              <p className="text-muted-foreground">
                Track and analyze your customer support performance metrics
              </p>
            </header>

            {/* Time Period Selector */}
            <div className="flex justify-between items-center">
              <Tabs defaultValue="30days" className="w-[400px]">
                <TabsList>
                  <TabsTrigger value="7days">7 Days</TabsTrigger>
                  <TabsTrigger value="30days">30 Days</TabsTrigger>
                  <TabsTrigger value="90days">90 Days</TabsTrigger>
                  <TabsTrigger value="custom">Custom</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1"
                >
                  <Filter className="h-4 w-4" />
                  <span>Filters</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-1"
                >
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </Button>
              </div>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Total Conversations
                      </p>
                      <p className="text-2xl font-bold">1,248</p>
                      <p className="text-xs text-green-500 flex items-center gap-1">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M18 15L12 9L6 15"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>12% from last period</span>
                      </p>
                    </div>
                    <div className="p-2 bg-primary/10 rounded-full">
                      <MessageSquare className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Avg. Response Time
                      </p>
                      <p className="text-2xl font-bold">2.4 min</p>
                      <p className="text-xs text-green-500 flex items-center gap-1">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M18 15L12 9L6 15"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>8% from last period</span>
                      </p>
                    </div>
                    <div className="p-2 bg-primary/10 rounded-full">
                      <Clock className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Resolution Rate
                      </p>
                      <p className="text-2xl font-bold">87%</p>
                      <p className="text-xs text-green-500 flex items-center gap-1">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M18 15L12 9L6 15"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>5% from last period</span>
                      </p>
                    </div>
                    <div className="p-2 bg-primary/10 rounded-full">
                      <CheckCircle className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Customer Satisfaction
                      </p>
                      <p className="text-2xl font-bold">4.8/5</p>
                      <p className="text-xs text-green-500 flex items-center gap-1">
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            d="M18 15L12 9L6 15"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        <span>3% from last period</span>
                      </p>
                    </div>
                    <div className="p-2 bg-primary/10 rounded-full">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Conversation Volume</CardTitle>
                  <CardDescription>
                    Daily conversation count over time
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] flex items-center justify-center">
                    <div className="w-full h-full flex items-end justify-between px-2">
                      {Array.from({ length: 30 }).map((_, i) => {
                        const height = 30 + Math.random() * 200;
                        return (
                          <div key={i} className="relative group">
                            <div
                              className="w-5 bg-primary/80 hover:bg-primary transition-colors rounded-t"
                              style={{ height: `${height}px` }}
                            ></div>
                            <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                              {Math.floor(height / 3)} conversations
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Resolution Categories</CardTitle>
                  <CardDescription>
                    Distribution of conversation topics
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] flex items-center justify-center">
                    <div className="relative w-64 h-64">
                      <div className="absolute inset-0 rounded-full border-8 border-primary/20"></div>
                      <div
                        className="absolute inset-0 rounded-full border-8 border-transparent border-t-primary animate-spin"
                        style={{ animationDuration: "3s" }}
                      ></div>
                      <div className="absolute inset-8 rounded-full border-8 border-primary/30"></div>
                      <div
                        className="absolute inset-8 rounded-full border-8 border-transparent border-t-primary/70 animate-spin"
                        style={{
                          animationDuration: "2.5s",
                          animationDirection: "reverse",
                        }}
                      ></div>
                      <div className="absolute inset-16 rounded-full border-8 border-primary/40"></div>
                      <div
                        className="absolute inset-16 rounded-full border-8 border-transparent border-t-primary/90 animate-spin"
                        style={{ animationDuration: "2s" }}
                      ></div>
                      <div className="absolute inset-0 flex items-center justify-center flex-col">
                        <span className="text-xl font-bold">Product</span>
                        <span className="text-sm text-muted-foreground">
                          42%
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Response Time Trends</CardTitle>
                  <CardDescription>
                    Average response time by day of week
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] flex items-center justify-center">
                    <div className="w-full h-full flex items-end justify-between px-2 pt-10 relative">
                      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                        (day, i) => {
                          const height = 50 + Math.random() * 200;
                          return (
                            <div
                              key={i}
                              className="flex flex-col items-center gap-2 flex-1"
                            >
                              <div
                                className="w-full max-w-[40px] bg-primary/60 hover:bg-primary transition-colors rounded-t"
                                style={{ height: `${height}px` }}
                              ></div>
                              <span className="text-xs text-muted-foreground">
                                {day}
                              </span>
                            </div>
                          );
                        },
                      )}
                      <div className="absolute left-0 top-0 w-full border-t border-dashed border-gray-300 text-xs text-muted-foreground">
                        <span className="absolute -top-4 -left-2">5m</span>
                      </div>
                      <div className="absolute left-0 top-[100px] w-full border-t border-dashed border-gray-300 text-xs text-muted-foreground">
                        <span className="absolute -top-4 -left-2">3m</span>
                      </div>
                      <div className="absolute left-0 top-[200px] w-full border-t border-dashed border-gray-300 text-xs text-muted-foreground">
                        <span className="absolute -top-4 -left-2">1m</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Customer Satisfaction</CardTitle>
                  <CardDescription>
                    Rating distribution over time
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px] flex items-center justify-center">
                    <div className="w-full h-full flex flex-col justify-between">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        <span className="text-sm">5 Stars (68%)</span>
                        <div className="w-3 h-3 rounded-full bg-blue-500 ml-4"></div>
                        <span className="text-sm">4 Stars (22%)</span>
                        <div className="w-3 h-3 rounded-full bg-yellow-500 ml-4"></div>
                        <span className="text-sm">3 Stars (7%)</span>
                        <div className="w-3 h-3 rounded-full bg-orange-500 ml-4"></div>
                        <span className="text-sm">2 Stars (2%)</span>
                        <div className="w-3 h-3 rounded-full bg-red-500 ml-4"></div>
                        <span className="text-sm">1 Star (1%)</span>
                      </div>
                      <div className="flex-1 relative">
                        <svg viewBox="0 0 500 200" className="w-full h-full">
                          <path
                            d="M0,150 C100,100 150,50 200,50 C250,50 300,100 350,100 C400,100 450,25 500,25"
                            fill="none"
                            stroke="#22c55e"
                            strokeWidth="3"
                          />
                          <path
                            d="M0,160 C100,120 150,70 200,70 C250,70 300,120 350,120 C400,120 450,45 500,45"
                            fill="none"
                            stroke="#3b82f6"
                            strokeWidth="3"
                          />
                          <path
                            d="M0,170 C100,140 150,90 200,90 C250,90 300,140 350,140 C400,140 450,65 500,65"
                            fill="none"
                            stroke="#eab308"
                            strokeWidth="3"
                          />
                          <path
                            d="M0,180 C100,160 150,110 200,110 C250,110 300,160 350,160 C400,160 450,85 500,85"
                            fill="none"
                            stroke="#f97316"
                            strokeWidth="3"
                          />
                          <path
                            d="M0,190 C100,180 150,130 200,130 C250,130 300,180 350,180 C400,180 450,105 500,105"
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="3"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Additional Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Top Performing Agents</CardTitle>
                  <CardDescription>
                    Based on resolution rate and satisfaction
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { name: "Sarah Johnson", score: 98, conversations: 342 },
                      { name: "Michael Chen", score: 96, conversations: 287 },
                      { name: "Emma Rodriguez", score: 94, conversations: 310 },
                      { name: "David Kim", score: 91, conversations: 256 },
                    ].map((agent, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                            {agent.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium">{agent.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {agent.conversations} conversations
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-medium">{agent.score}</span>
                          <span className="text-xs text-muted-foreground">
                            /100
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Common Issues</CardTitle>
                  <CardDescription>
                    Most frequent customer inquiries
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { issue: "Product setup", count: 187, percentage: 15 },
                      {
                        issue: "Billing questions",
                        count: 143,
                        percentage: 11,
                      },
                      { issue: "Feature requests", count: 112, percentage: 9 },
                      { issue: "Account access", count: 98, percentage: 8 },
                      { issue: "Integration help", count: 76, percentage: 6 },
                    ].map((issue, i) => (
                      <div key={i}>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm">{issue.issue}</span>
                          <span className="text-sm text-muted-foreground">
                            {issue.count} ({issue.percentage}%)
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div
                            className="bg-primary rounded-full h-2"
                            style={{ width: `${issue.percentage * 5}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Chatbot Performance</CardTitle>
                  <CardDescription>AI resolution metrics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm">AI Resolution Rate</span>
                        <span className="text-sm font-medium">72%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-primary rounded-full h-2"
                          style={{ width: "72%" }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm">Human Handoff Rate</span>
                        <span className="text-sm font-medium">28%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-yellow-500 rounded-full h-2"
                          style={{ width: "28%" }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-sm">Avg. AI Response Time</span>
                        <span className="text-sm font-medium">1.2s</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className="bg-green-500 rounded-full h-2"
                          style={{ width: "92%" }}
                        ></div>
                      </div>
                    </div>

                    <div className="pt-2 border-t">
                      <p className="text-sm font-medium mb-2">
                        Top AI Fallback Reasons:
                      </p>
                      <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                        <li>Complex technical questions</li>
                        <li>Account-specific issues</li>
                        <li>Multi-step troubleshooting</li>
                        <li>Policy exceptions</li>
                      </ol>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </SubscriptionCheck>
  );
}