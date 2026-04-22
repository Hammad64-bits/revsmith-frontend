import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, } from "recharts";
import { Bot, Clock, MessageCircle, ArrowRight, TrendingUp, Users } from "lucide-react";


interface DayData {
  date: string;
  aiResolved: number;
  humanHandoff: number;
  humanTakeover: number;
  aiInProgress: number;
  aiTotal: number;
  conversations: number;
  avgMessages: number;
  avgTime: number;
}

interface ResponseTimeData {
  hour: string;
  firstResponse: number;
  avgResponse: number;
}

interface HandoffData {
  week: string;
  handoffs: number;
  takeovers: number;
  total: number;
}

interface ResolutionData {
  name: string;
  value: number;
  color: string;
}

interface ProcessedAnalytics {
  totalConversations: number;
  aiResolved: number;
  humanHandoff: number;
  humanTakeover: number;
  aiInProgress: number;
  totalAiConversations: number;
  aiResolutionRate: number;
  avgResponseTime: string;
  avgAiResponseTime: string;
  avgHumanResponseTime: string;
  avgAiResolutionTime: string;
  avgMessagesPerConversation: number;
  avgAiMessagesPerConversation: number;
  humanEscalationRate: number;
  dailyTrends: DayData[];
  responseTimeByHour: ResponseTimeData[];
  handoffData: HandoffData[];
  resolutionDistribution: ResolutionData[];
  sentimentData: SentimentData[];
  conversationTimeSeriesData: ConversationTimeSeriesData[];
  isLoading: boolean;
  error: string | null;
}

interface SentimentData {
  name: string;
  value: number;
  color: string;
}

interface ConversationTimeSeriesData {
  date: string;
  total: number;
  positive: number;
  negative: number;
  neutral: number;
}

interface AIMetricsTabProps {
  analytics: ProcessedAnalytics;
}

export const AIMetricsTab = ({ analytics }: AIMetricsTabProps) => {

  if (analytics.isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border shadow-none">
            <CardContent className="flex items-center justify-center h-32">
              <div className="text-slate-600">Loading AI metrics...</div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (analytics.error) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-r from-red-50 to-pink-50 border shadow-none">
            <CardContent className="flex items-center justify-center h-32">
              <div className="text-red-600">Error loading AI metrics: {analytics.error}</div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* AI Performance Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">AI Conversations</CardTitle>
            <Bot className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{analytics.totalAiConversations}</div>
            <p className="text-xs text-slate-600">{analytics.aiResolved} resolved, {analytics.aiInProgress} ongoing</p>
            <div className="mt-2 text-sm text-green-600 font-medium">
              {analytics.aiResolutionRate}% completion rate
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Avg Messages per AI Chat</CardTitle>
            <MessageCircle className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{analytics.avgAiMessagesPerConversation}</div>
            <p className="text-xs text-slate-600">Messages per AI conversation</p>
            <div className="mt-2 text-sm text-green-600 font-medium">Ongoing + resolved AI chats</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Avg AI Resolution Time</CardTitle>
            <Clock className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">{analytics.avgAiResolutionTime}</div>
            <p className="text-xs text-slate-600">For AI-only conversations</p>
            <div className="mt-2 text-sm text-green-600 font-medium">Based on current data</div>
          </CardContent>
        </Card>
      </div>
      {/* Daily Conversation Volume */}
      <Card className="bg-gradient-to-r from-slate-50 to-gray-50 border shadow-none">
        <CardHeader>
          <CardTitle className="text-slate-900">AI Conversation Volume & Performance</CardTitle>
          <CardDescription>Daily conversation volume with average messages and resolution time</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={analytics.dailyTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }} 
              />
              <Bar 
                dataKey="aiTotal" 
                fill="#3b82f6" 
                radius={[4, 4, 0, 0]}
                name="AI Conversations (Ongoing + Resolved)"
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Handoff & Takeover Trends */}
        <Card className="bg-gradient-to-r from-orange-50 to-red-50 border shadow-none">
          <CardHeader>
            <CardTitle className="text-slate-900">Handoffs & Takeovers</CardTitle>
            <CardDescription>Weekly trends of AI handoffs vs human takeovers</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.handoffData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="week" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }} 
                />
                <Bar 
                  dataKey="handoffs" 
                  fill="#f59e0b" 
                  radius={[2, 2, 0, 0]}
                  name="AI Handoffs"
                />
                <Bar 
                  dataKey="takeovers" 
                  fill="#ef4444" 
                  radius={[2, 2, 0, 0]}
                  name="Human Takeovers"
                />
              </BarChart>
            </ResponsiveContainer>
            
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-orange-100 rounded-lg">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <ArrowRight className="h-4 w-4 text-orange-600" />
                  <span className="text-sm font-medium text-orange-800">Handoffs</span>
                </div>
                <div className="text-lg font-bold text-orange-900">
                  {analytics.handoffData.reduce((sum, week) => sum + week.handoffs, 0)}
                </div>
                <div className="text-xs text-orange-700">This period</div>
              </div>
              
              <div className="text-center p-3 bg-red-100 rounded-lg">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Users className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-800">Takeovers</span>
                </div>
                <div className="text-lg font-bold text-red-900">
                  {analytics.handoffData.reduce((sum, week) => sum + week.takeovers, 0)}
                </div>
                <div className="text-xs text-red-700">This period</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-indigo-50 to-blue-50 border shadow-none">
          <CardHeader>
            <CardTitle className="text-slate-900">Response Time Analysis</CardTitle>
            <CardDescription>First message response times throughout the day</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={analytics.responseTimeByHour}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hour" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip 
                  formatter={(value, name) => {
                    // Only show the first response time value
                    if (name === 'First Response Time') {
                      return [`${value}s`, name];
                    }
                    return [null, null]; // Hide other values
                  }}
                  contentStyle={{ 
                    backgroundColor: 'white', 
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="firstResponse" 
                  stackId="1" 
                  stroke="#6366f1" 
                  fill="#6366f1" 
                  fillOpacity={0.6}
                  name="First Response Time"
                />
                <Area 
                  type="monotone" 
                  dataKey="avgResponse" 
                  stackId="2" 
                  stroke="#8b5cf6" 
                  fill="#8b5cf6" 
                  fillOpacity={0.4}
                  name="Avg Response Time"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};


