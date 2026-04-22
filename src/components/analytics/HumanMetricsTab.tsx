import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { User, Clock, CheckCircle, Star, MessageSquare } from "lucide-react";

const agentPerformance = [
  { name: "Sarah Chen", conversations: 156, avgResponseTime: 45, satisfaction: 4.8, resolutionRate: 92 },
  { name: "Mike Rodriguez", conversations: 142, avgResponseTime: 38, satisfaction: 4.7, resolutionRate: 89 },
  { name: "Emma Thompson", conversations: 134, avgResponseTime: 52, satisfaction: 4.6, resolutionRate: 87 },
  { name: "David Kim", conversations: 128, avgResponseTime: 41, satisfaction: 4.9, resolutionRate: 94 },
  { name: "Lisa Wang", conversations: 119, avgResponseTime: 47, satisfaction: 4.5, resolutionRate: 85 },
];

const dailyMetrics = [
  { day: "Mon", avgResponseTime: 42, conversations: 89, handoffs: 23 },
  { day: "Tue", avgResponseTime: 38, conversations: 95, handoffs: 28 },
  { day: "Wed", avgResponseTime: 45, conversations: 87, handoffs: 21 },
  { day: "Thu", avgResponseTime: 51, conversations: 102, handoffs: 31 },
  { day: "Fri", avgResponseTime: 48, conversations: 98, handoffs: 26 },
  { day: "Sat", avgResponseTime: 35, conversations: 67, handoffs: 18 },
  { day: "Sun", avgResponseTime: 33, conversations: 54, handoffs: 15 },
];

const workloadDistribution = [
  { agent: "Sarah", morning: 45, afternoon: 67, evening: 44 },
  { agent: "Mike", morning: 42, afternoon: 58, evening: 42 },
  { agent: "Emma", morning: 38, afternoon: 54, evening: 42 },
  { agent: "David", morning: 41, afternoon: 52, evening: 35 },
  { agent: "Lisa", morning: 35, afternoon: 49, evening: 35 },
];

export const HumanMetricsTab = () => {
  return (
    <div className="space-y-6">
      {/* Human Support Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Active Agents</CardTitle>
            <User className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">8</div>
            <p className="text-xs text-slate-600">Online now</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Avg Response Time</CardTitle>
            <Clock className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">43s</div>
            <p className="text-xs text-green-600">↓ 5s from last week</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Resolution Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">89.2%</div>
            <p className="text-xs text-green-600">↑ 1.8% from last week</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border shadow-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">Satisfaction Score</CardTitle>
            <Star className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">4.7</div>
            <p className="text-xs text-slate-600">Out of 5.0</p>
          </CardContent>
        </Card>
      </div>

      {/* Daily Performance Metrics */}
      <Card className="bg-gradient-to-r from-slate-50 to-gray-50 border shadow-none">
        <CardHeader>
          <CardTitle className="text-slate-900">Daily Human Agent Performance</CardTitle>
          <CardDescription>Response times and conversation volume by day</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={dailyMetrics}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="day" stroke="#64748b" />
              <YAxis yAxisId="left" stroke="#64748b" />
              <YAxis yAxisId="right" orientation="right" stroke="#64748b" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'white', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                }} 
              />
              <Bar 
                yAxisId="right"
                dataKey="conversations" 
                fill="#3b82f6" 
                fillOpacity={0.6}
                radius={[2, 2, 0, 0]}
                name="Conversations"
              />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="avgResponseTime" 
                stroke="#ef4444" 
                strokeWidth={3}
                dot={{ fill: '#ef4444', strokeWidth: 2, r: 6 }}
                name="Avg Response Time (s)"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Individual Agent Performance */}
        <Card className="bg-gradient-to-r from-indigo-50 to-purple-50 border shadow-none">
          <CardHeader>
            <CardTitle className="text-slate-900">Agent Performance</CardTitle>
            <CardDescription>Individual metrics for each support agent</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {agentPerformance.map((agent, index) => (
                <div key={agent.name} className="p-4 bg-white rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                        {agent.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <h4 className="font-medium text-slate-900">{agent.name}</h4>
                        <p className="text-xs text-slate-500">{agent.conversations} conversations</p>
                      </div>
                    </div>
                    <Badge variant={agent.satisfaction >= 4.7 ? "default" : "secondary"}>
                      ⭐ {agent.satisfaction}
                    </Badge>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-600">Response Time</span>
                      <div className="font-medium text-slate-900">{agent.avgResponseTime}s</div>
                    </div>
                    <div>
                      <span className="text-slate-600">Resolution Rate</span>
                      <div className="font-medium text-slate-900">{agent.resolutionRate}%</div>
                    </div>
                  </div>
                  
                  <div className="mt-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Performance Score</span>
                      <span className="text-slate-900">{agent.resolutionRate}%</span>
                    </div>
                    <Progress value={agent.resolutionRate} className="h-2" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Workload Distribution */}
        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border shadow-none">
          <CardHeader>
            <CardTitle className="text-slate-900">Workload Distribution</CardTitle>
            <CardDescription>Conversation volume by time of day and agent</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={workloadDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="agent" stroke="#64748b" />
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
                  dataKey="morning" 
                  stackId="a" 
                  fill="#fbbf24" 
                  name="Morning (6AM-12PM)"
                />
                <Bar 
                  dataKey="afternoon" 
                  stackId="a" 
                  fill="#f59e0b" 
                  name="Afternoon (12PM-6PM)"
                />
                <Bar 
                  dataKey="evening" 
                  stackId="a" 
                  fill="#d97706" 
                  name="Evening (6PM-12AM)"
                />
              </BarChart>
            </ResponsiveContainer>
            
            <div className="mt-4 flex justify-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-400 rounded"></div>
                <span className="text-slate-600">Morning</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded"></div>
                <span className="text-slate-600">Afternoon</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-600 rounded"></div>
                <span className="text-slate-600">Evening</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};



