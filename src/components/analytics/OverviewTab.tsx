import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useState } from "react";

interface SubtagData {
  name: string;
  conversations: number;
  percentage: number;
}

interface TagData {
  tagName: string;
  conversations: number;
  percentage: number;
  subtags: SubtagData[];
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
  tagsData: TagData[];
  isLoading: boolean;
  error: string | null;
}

interface OverviewTabProps {
  analytics: ProcessedAnalytics;
}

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

export const OverviewTab = ({ analytics }: OverviewTabProps) => {
  const [expandedTags, setExpandedTags] = useState<Set<string>>(new Set());

  const toggleTag = (tagName: string) => {
    const newExpandedTags = new Set(expandedTags);
    if (newExpandedTags.has(tagName)) {
      newExpandedTags.delete(tagName);
    } else {
      newExpandedTags.add(tagName);
    }
    setExpandedTags(newExpandedTags);
  };

  if (analytics.isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="lg:col-span-2">
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border shadow-none">
            <CardContent className="flex items-center justify-center h-64">
              <div className="text-slate-600">Loading conversation trends...</div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (analytics.error) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="lg:col-span-2">
          <Card className="bg-gradient-to-r from-red-50 to-pink-50 border shadow-none">
            <CardContent className="flex items-center justify-center h-64">
              <div className="text-red-600">Error loading analytics: {analytics.error}</div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Conversation Trends */}
      <Card className="lg:col-span-2 bg-gradient-to-r from-blue-50 to-indigo-50 border shadow-none ">
        <CardHeader>
          <CardTitle className="text-slate-900">Conversation Resolution Trends</CardTitle>
          <CardDescription>Daily breakdown of how conversations are being resolved</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analytics.dailyTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} />
              <XAxis 
                dataKey="date" 
                stroke="#64748b" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <RechartsTooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }} 
              />
              {/* Showing all days to maintain even distribution on x-axis */}
              <Line 
                type="monotone" 
                dataKey="aiResolved" 
                stroke="#10b981" 
                strokeWidth={2}
                dot={{ fill: '#ffffff', stroke: '#10b981', strokeWidth: 2, r: 4 }}
                activeDot={{ 
                  r: 6, 
                  fill: '#10b981', 
                  stroke: '#ffffff', 
                  strokeWidth: 3,
                  filter: 'drop-shadow(0 2px 4px rgba(16, 185, 129, 0.3))'
                }}
                name="AI Resolved"
              />
              <Line 
                type="monotone" 
                dataKey="humanHandoff" 
                stroke="#f59e0b" 
                strokeWidth={2}
                dot={{ fill: '#ffffff', stroke: '#f59e0b', strokeWidth: 2, r: 4 }}
                activeDot={{ 
                  r: 6, 
                  fill: '#f59e0b', 
                  stroke: '#ffffff', 
                  strokeWidth: 3,
                  filter: 'drop-shadow(0 2px 4px rgba(245, 158, 11, 0.3))'
                }}
                name="Human Handoff"
              />
              <Line 
                type="monotone" 
                dataKey="humanTakeover" 
                stroke="#ef4444" 
                strokeWidth={2}
                dot={{ fill: '#ffffff', stroke: '#ef4444', strokeWidth: 2, r: 4 }}
                activeDot={{ 
                  r: 6, 
                  fill: '#ef4444', 
                  stroke: '#ffffff', 
                  strokeWidth: 3,
                  filter: 'drop-shadow(0 2px 4px rgba(239, 68, 68, 0.3))'
                }}
                name="Human Takeover"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Resolution Distribution */}
      <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border shadow-none">
        <CardHeader>
          <CardTitle className="text-slate-900">Resolution Distribution</CardTitle>
          <CardDescription>How conversations are currently being resolved</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={analytics.resolutionDistribution}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {analytics.resolutionDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <RechartsTooltip 
                formatter={(value) => [`${value}%`, 'Percentage']}
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }} 
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {analytics.resolutionDistribution.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-slate-600">{item.name}</span>
                </div>
                <span className="text-sm font-medium text-slate-900">{item.value}%</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Key Performance Metrics */}
      <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border shadow-none">
        <CardHeader>
          <CardTitle className="text-slate-900">Key Performance Metrics</CardTitle>
          <CardDescription>Critical indicators for support effectiveness</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-slate-600">AI Self-Resolution Rate</span>
              <span className="text-sm font-medium text-slate-900">
                {analytics.aiResolutionRate}%
              </span>
            </div>
            <Progress 
              value={analytics.aiResolutionRate} 
              className="h-2" 
            />
            <p className="text-xs text-slate-500 mt-1">Conversations solved without human intervention</p>
          </div>
          
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-slate-600">Total Conversations</span>
              <span className="text-sm font-medium text-slate-900">{analytics.totalConversations}</span>
            </div>
            <Progress value={100} className="h-2 text-blue-600" />
            <p className="text-xs text-slate-500 mt-1">Total conversations in selected period</p>
          </div>
          
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-slate-600">Average Response Time</span>
              <span className="text-sm font-medium text-slate-900">{analytics.avgResponseTime}</span>
            </div>
            <Progress value={100} className="h-2 text-green-600" />
            <p className="text-xs text-slate-500 mt-1">Average response time across all conversations</p>
          </div>
          
          
        </CardContent>
      </Card>

      
    </div>
  );
};



