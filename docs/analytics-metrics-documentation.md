# Analytics Metrics Documentation

This document explains how each metric in the analytics dashboard is calculated, providing transparency into the data processing logic and ensuring consistent understanding across the system.

## Data Sources

The analytics system uses two primary data sources:

1. **Agent Summary** (`get_agent_summary` RPC): Provides high-level aggregate data
2. **Conversation Summary** (`get_conversation_summary` RPC): Provides detailed conversation-level data

**Note**: The conversation summary is used as the primary source of truth for all calculations to ensure consistency.

## Conversation Categorization Logic

All conversations are categorized into four types based on the `handoff` field and `is_closed` status:

```typescript
const categorizeConversation = (conversation) => {
  // Only count closed conversations as resolved
  if (!conversation.is_closed) {
    return 'inProgress';
  }
  
  // For closed conversations, use handoff field to categorize
  if (conversation.handoff === 'ai_handoff') {
    return 'humanHandoff';
  } else if (conversation.handoff === 'human_take_over') {
    return 'humanTakeover';
  } else if (conversation.handoff === 'ai-in-progress' || 
             conversation.handoff === 'none' || 
             !conversation.handoff) {
    return 'aiResolved';
  }
  
  // Default for other closed conversations
  return 'aiResolved';
};
```

**Important**: Only closed conversations are counted in resolution metrics. Open/in-progress conversations are excluded from AI resolved, human handoff, and human takeover counts.

## Key Metrics Cards

### 1. Total Conversations
**Calculation**: `conversationSummary.length`

**Source**: Count of all conversations in conversation summary data

**Logic**: Sum of **all** conversations in the selected date range, including both open and closed conversations.

### 2. AI Resolution Rate
**Calculation**: `(aiResolved / totalConversations) * 100`

**Source**: Derived from conversation categorization

**Logic**: Percentage of **all** conversations that were resolved by AI without human intervention (includes both open and closed conversations in denominator, but only closed AI-resolved conversations in numerator)

### 3. Human Handoffs
**Calculation**: Count of **closed** conversations where `handoff === 'ai_handoff'`

**Source**: Conversation summary data

**Logic**: Number of closed conversations where AI explicitly handed off to humans

### 4. Average Response Time
**Calculation**: 
```typescript
const avgResponseTime = conversationsWithBlendedTime > 0 
  ? totalBlendedResponseTime / conversationsWithBlendedTime 
  : 0;
```

**Source**: `avg_response_time_blended` field from conversation summary

**Logic**: Average of all response times (both AI and human) across all conversations

## AI Metrics Tab Cards

### 1. AI Conversations
**Calculation**: `aiResolved + aiInProgress`

**Source**: Conversation summary data after categorization

**Logic**: Total number of conversations being handled by AI - includes both ongoing AI conversations and completed AI resolutions

### 2. Average Messages per AI Chat
**Calculation**: `totalAiMessages / totalAiConversations`

**Source**: `messages_per_conversation` field from AI conversations only

**Logic**: Average number of messages across AI conversations (both ongoing and resolved) in the date range

### 3. Average AI Resolution Time
**Calculation**: 
```typescript
const aiConversationsWithResolutionTime = conversations.filter(
  c => c.resolved_at && 
       c.avg_human_response_time == null && 
       c.total_resolution_time
);
const avgAiResolutionTime = totalAiResolutionTime / aiConversationsWithResolutionTime.length;
```

**Source**: `total_resolution_time` field from AI-only conversations

**Logic**: Average time to resolve conversations that were handled exclusively by AI

## Overview Tab Metrics

### 1. AI Self-Resolution Rate
**Calculation**: Same as AI Resolution Rate (`(aiResolved / totalConversations) * 100`)

**Source**: Derived from conversation categorization

**Logic**: Percentage of **all** conversations resolved without human intervention

### 2. Human Escalation Rate
**Calculation**: `((humanHandoff + humanTakeover) / totalConversations) * 100`

**Source**: Derived from conversation categorization

**Logic**: Percentage of **all** conversations that required human assistance

## Charts and Visualizations

### 1. Daily Conversation Trends (Line Chart)
**Data Structure**:
```typescript
{
  date: "MMM DD",
  aiResolved: number,
  humanHandoff: number,
  humanTakeover: number
}
```

**Calculation**:
- Group **closed** conversations by `resolved_at` date
- Count each conversation type per day
- Sort chronologically
- **Note**: Only closed conversations are included in this chart

### 2. Resolution Distribution (Pie Chart)
**Data Structure**:
```typescript
{
  name: "AI Resolved" | "Human Handoff" | "Human Takeover",
  value: percentage,
  color: string
}
```

**Calculation**:
- Calculate percentage of each conversation type against **all** conversations
- Round to 1 decimal place: `Math.round((count / totalConversations) * 100 * 10) / 10`
- **Note**: Denomintor includes all conversations, but only closed conversations contribute to the resolution counts

### 3. AI Conversation Volume & Performance (Bar Chart)
**Data Structure**:
```typescript
{
  date: "MMM DD",
  aiTotal: number,
  avgMessages: number,
  avgTime: number
}
```

**Calculation**:
- Group by day
- `aiTotal`: Count of AI conversations per day (ongoing + resolved)
- `avgMessages`: Average messages per conversation per day (includes ongoing AI conversations)
- `avgTime`: Average resolution time per day (in seconds, closed conversations only)

### 4. Response Time Analysis (Area Chart)
**Data Structure**:
```typescript
{
  hour: "HH:00",
  firstResponse: number,
  avgResponse: number
}
```

**Calculation**:
- Group AI conversations (both ongoing and resolved) by hour
- For resolved conversations: use hour of `resolved_at`
- For ongoing conversations: use current hour
- Calculate average AI response time per hour
- Convert time strings to seconds for calculation
- Both `firstResponse` and `avgResponse` currently show the same value (average AI response time)
- **Note**: Includes both ongoing and resolved AI conversations with response times

### 5. Handoffs & Takeovers (Bar Chart)
**Data Structure**:
2```typescript
{
  week: "W1", "W2", etc.,
  handoffs: number,
  takeovers: number,
  total: number
}2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;



2'use client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AIMetricsTab } from "@/components/analyticsV2/AIMetricsTabs";
import { HumanMetricsTab } from "@/components/analyticsV2/HumanMetricsTab";
import { OverviewTab } from "@/components/analyticsV2/OverviewTab";
import { DashboardHeader } from "@/components/analyticsV2/DashboardHeader";
import { Bot, Users, TrendingUp, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { AnalyticsRepository } from "@/client-side-logic/models/analytics.repository";
import { useParams } from "next/navigation";
import DateRangePicker, { DateRangeValue } from "@/components/ui/date-range-picker";
import { addDays } from "date-fns";

// Utility function to convert seconds to human-readable format
const formatTimeToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${seconds.toFixed(2)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = (seconds % 60).toFixed(2);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};

const Index = () => {

  const [conversationCount, setConversationCount] = useState(0);
  const [aiResolutionRate, setAiResolutionRate] = useState(0);
  const [humanHandoffs, setHumanHandoffs] = useState(0);
  const [avgResponseTime, setAvgResponseTime] = useState('0s');
  const [dateRange, setDateRange] = useState<DateRangeValue>({
    startDate: addDays(new Date(), -30),
    endDate: new Date(),
    key: "selection",
  });

  const getConversationCount = async () => {
    const agentId = window.location.pathname.split("/")[3];
    const analyticsRepository = new AnalyticsRepository();
    
    // Use the selected date range from the date picker
    const fromDate = dateRange.startDate.toISOString();
    const toDate = dateRange.endDate.toISOString();
    
    const agentSummary = await analyticsRepository.getAgentSummary(agentId as string, fromDate, toDate);
    const conversationSummary = await analyticsRepository.getConversationSummary(agentId as string, fromDate, toDate);
    if (agentSummary) {
      setConversationCount(agentSummary?.conversation_count_total ?? 0);
      setAiResolutionRate(agentSummary?.ai_resolved ?? 0);
      setHumanHandoffs(agentSummary?.conversation_human_handoff ?? 0);
    }

    const conversationSummaryArr = Array.isArray(conversationSummary)
      ? conversationSummary
      : (conversationSummary?.data ?? []);


    let totalSeconds = 0;
    let count = 0;
    conversationSummaryArr.forEach((c: any) => {
      console.log('avg_response_time_blended:', c.avg_response_time_blended);
      if (c.avg_response_time_blended) {
        const parts = c.avg_response_time_blended.split(':');
        if (parts.length === 3) {
          const hours = parseInt(parts[0], 10);
          const minutes = parseInt(parts[1], 10);
          const secondsWithMicro = parseFloat(parts[2]);
          const responseTimeSeconds = hours * 3600 + minutes * 60 + secondsWithMicro;
          console.log('Parsed seconds:', responseTimeSeconds);
          totalSeconds += responseTimeSeconds;
          count++;
        }
      }
    });
    console.log('Total response time seconds:', totalSeconds, 'Count:', count);
    const avgSeconds = count > 0 ? totalSeconds / count : 0;
    console.log('Average response time seconds:', avgSeconds);

    setAvgResponseTime(
      formatTimeToHumanReadable(avgSeconds) || '0s'
    );
  }

  useEffect(() => {
    getConversationCount();
  }, [dateRange]); // Re-fetch data when date range changes

  const handleDateRangeChange = (range: DateRangeValue) => {
    setDateRange(range);
  };

  const handlePresetRange = (days: number) => {
    const endDate = new Date();
    const startDate = addDays(endDate, -days);
    setDateRange({ startDate, endDate, key: "selection" });
  };

  return (
    // <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
    <div className="min-h-screen">
      <div className="container mx-auto px-6 py-8">
        <DashboardHeader dateRange={dateRange} onDateRangeChange={handleDateRangeChange} />
        
        {/* Date Range Picker */}
        {/* Removed: The date range picker is now in the header */}
        
        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{conversationCount}</div>
              <p className="text-xs text-green-600 font-medium">↑ 12.3% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">AI Resolution Rate</CardTitle>
              <Bot className="h-4 w-4 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{aiResolutionRate}%</div>
              <p className="text-xs text-green-600 font-medium">↑ 5.2% from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{avgResponseTime}</div>
              <p className="text-xs text-green-600 font-medium">↓ 0.3s from last month</p>
            </CardContent>
          </Card>
          
          {/* <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"> */}
          <Card className="bg-white border shadow-none hover:shadow-md transition-all duration-300 hover:scale-105">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">Human Handoffs</CardTitle>
              <Users className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{humanHandoffs}</div>
              <p className="text-xs text-orange-600 font-medium">↓ 8.1% from last month</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Tabs */}
        <Card className="bg-white border-none shadow-none">
          <CardContent className="p-6">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-slate-100 rounded-lg p-1">
                <TabsTrigger 
                  value="overview" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="ai-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  AI Metrics
                </TabsTrigger>
                {/* <TabsTrigger 
                  value="human-metrics" 
                  className="data-[state=active]:bg-white data-[state=active]:shadow-sm transition-all"
                >
                  Human Metrics
                </TabsTrigger> */}
              </TabsList>
              
              <TabsContent value="overview" className="mt-6">
                <OverviewTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              <TabsContent value="ai-metrics" className="mt-6">
                <AIMetricsTab 
                  dateRange={dateRange} 
                  agentId={window.location.pathname.split("/")[3]} 
                />
              </TabsContent>
              
              {/* <TabsContent value="human-metrics" className="mt-6">
                <HumanMetricsTab />
              </TabsContent> */}
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;




```

**Calculation**:
- Group conversations by week of month: `W${Math.ceil(day / 7)}`
- Count handoffs and takeovers per week
- `total` = `handoffs + takeovers`

## Time Conversion Utilities

### PostgreSQL Time String to Seconds
```typescript
const timeStringToSeconds = (timeString: string): number => {
  const parts = timeString.split(':');
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  const secondsWithMicro = parseFloat(parts[2]);
  
  return hours * 3600 + minutes * 60 + secondsWithMicro;
};
```

### Seconds to Human-Readable Format
```typescript
const secondsToHumanReadable = (seconds: number): string => {
  if (seconds < 60) {
    return `${Math.round(seconds)}s`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
};
```

## Data Consistency Rules

### 1. Single Source of Truth
All metrics are calculated from the conversation summary data to ensure consistency across all components.

### 2. Conversation Categorization
The same categorization logic is applied throughout the system to ensure conversations are consistently classified.

### 3. Date Handling
- Uses `resolved_at` for resolved conversations
- Falls back to current date for unresolved conversations
- All dates are converted to local format for display

### 4. Null/Undefined Handling
- Missing values default to 0
- Null response times are excluded from averages
- Empty arrays return default values

### 5. Rounding
- Percentages: Rounded to 1 decimal place
- Time values: Rounded to nearest second for display
- Message counts: Rounded to 1 decimal place

## Performance Considerations

### 1. Single Data Fetch
The `useAnalytics` hook fetches data once and processes it for all components, reducing API calls.

### 2. Efficient Processing
Data is processed in a single pass through the conversation array, grouping by different dimensions simultaneously.

### 3. Memoization
Charts and metrics are only recalculated when the date range or agent ID changes.

## Error Handling

### 1. Network Errors
If API calls fail, all metrics default to 0 and an error message is displayed.

### 2. Data Validation
Invalid or missing data is handled gracefully with fallback values.

### 3. Edge Cases
- Empty date ranges return zero values
- Conversations with missing fields are handled with defaults
- Division by zero is prevented with conditional checks

## Future Enhancements

### 1. Real-time Updates
Consider implementing WebSocket connections for real-time metric updates.

### 2. Advanced Filtering
Add filters for conversation channels, agent types, or customer segments.

### 3. Comparative Analysis
Add period-over-period comparisons and trend indicators.

### 4. Custom Metrics
Allow users to define custom metrics and calculations.

## Important Changes

### Resolution Metrics Now Only Count Closed Conversations

**Key Change**: As of the latest update, all resolution metrics (AI Resolved, Human Handoff, Human Takeover) now only count **closed** conversations. Open or in-progress conversations are excluded from these calculations.

**Why This Matters**:
- **More Accurate Metrics**: Only conversations that have actually been resolved are counted as "resolved"
- **Better Performance Tracking**: AI resolution rates reflect actual completed resolutions
- **Clearer Analytics**: Separates ongoing conversations from completed ones

**What Changed**:
- `aiResolved`, `humanHandoff`, and `humanTakeover` only count closed conversations
- Charts and visualizations only show closed conversation data for resolution metrics
- Resolution rates are calculated as closed resolutions / all conversations

**What Stayed the Same**:
- `totalConversations` includes all conversations (both open and closed)
- `avgMessagesPerConversation` uses all conversations (including open ones)
- Response time averages include all conversations with response time data

**Key Insight**: This means AI Resolution Rate = (closed AI resolutions) / (all conversations), giving you the percentage of all incoming conversations that AI successfully resolves to completion.

---

*This documentation reflects the current implementation as of the analytics system refactor. For technical questions or clarifications, refer to the `useAnalytics` hook in `/hooks/use-analytics.tsx`.* 