'use client'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analytics/AIMetricsTabs";
import { OverviewTab } from "@/components/analytics/OverviewTab";
import { ConversationAnalysisTab } from "@/components/analytics/ConversationAnalysisTab";
import { DashboardHeader } from "@/components/analytics/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useState } from "react";
import { useAnalytics } from "@/hooks/use-analytics";
import { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";
import { motion } from "framer-motion";

const Index = () => {
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  // Get agent ID from URL
  const agentId = typeof window !== 'undefined' ? window.location.pathname.split("/")[3] : '';
  
  // Use the centralized analytics hook
  const analytics = useAnalytics(agentId, dateRange);

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
  <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
         
         <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
         >
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{analytics.totalConversations}</div>
            </CardContent>
          </Card>
          </motion.div>
          <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
         >
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{analytics.aiResolutionRate}%</div>
            </CardContent>
          </Card>
          </motion.div>
          <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
         >
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{analytics.avgResponseTime}</div>
            </CardContent>
          </Card>
          </motion.div>
          <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
         >
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{analytics.humanHandoff}</div>
            </CardContent>
          </Card>
          </motion.div>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-3 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="w-full data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="w-full data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                <TabsTrigger 
                  value="conversation-analysis" 
                  className="w-full data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Conversation Analysis
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >

                <OverviewTab 
                  analytics={analytics}
                  />
                  </motion.div>
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >

                <AIMetricsTab 
                  analytics={analytics}
                  />

                  </motion.div>
              </TabsContent>
              
              <TabsContent value="conversation-analysis" className="mt-6">
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >

                <ConversationAnalysisTab 
                  analytics={analytics}
                />
                </motion.div>
              </TabsContent>
              
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



