import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../ui/card";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "../ui/tooltip";
import { InfoIcon } from "lucide-react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";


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
    sentimentData: SentimentData[];
    conversationTimeSeriesData: ConversationTimeSeriesData[];
    isLoading: boolean;
    error: string | null;
    tagsData: TagData[];
}

interface ConversationAnalysisTabProps {
    analytics: ProcessedAnalytics;
}


export const ConversationAnalysisTab = ({ analytics }: ConversationAnalysisTabProps) => {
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
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Response Time Analysis */}

                <Card className="bg-gradient-to-r from-emerald-50 to-teal-50 border shadow-none">
                    <CardHeader>
                        <CardTitle className="text-slate-900">Sentiment Analysis</CardTitle>
                        <CardDescription>Customer sentiment distribution across conversations</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {analytics.sentimentData.length > 0 ? (
                            <>
                                <ResponsiveContainer width="100%" height={250}>
                                    <PieChart>
                                        <Pie
                                            data={analytics.sentimentData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {analytics.sentimentData.map((entry, index) => (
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
                                    {analytics.sentimentData.map((item) => (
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
                            </>
                        ) : (
                            <div className="flex items-center justify-center h-64">
                                <div className="text-center text-slate-500">
                                    <div className="text-lg font-medium mb-2">No sentiment data available</div>
                                    <div className="text-sm">Sentiment analysis data will appear here when available</div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>


                {/* Conversation Summary Time Series */}
                <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border shadow-none">
                    <CardHeader>
                        <CardTitle className="text-slate-900">User Sentiment Trend</CardTitle>
                        <CardDescription>Daily conversation volume with sentiment breakdown</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {analytics.conversationTimeSeriesData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={350}>
                                <LineChart data={analytics.conversationTimeSeriesData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="date" stroke="#64748b" />
                                    <YAxis stroke="#64748b" />
                                    <RechartsTooltip
                                        contentStyle={{
                                            backgroundColor: 'white',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                        }}
                                        formatter={(value, name) => {
                                            const displayName = name === 'positive' ? 'Positive' :
                                                name === 'negative' ? 'Negative' :
                                                    name === 'neutral' ? 'Neutral' : name;
                                            return [value, displayName];
                                        }}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="positive"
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
                                        name="positive"
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="neutral"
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
                                        name="neutral"
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="negative"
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
                                        name="negative"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-80">
                                <div className="text-center text-slate-500">
                                    <div className="text-lg font-medium mb-2">No conversation data available</div>
                                    <div className="text-sm">Conversation timeline will appear here when data is available</div>
                                </div>
                            </div>
                        )}
                    </CardContent>

                </Card>
            </div>
            <Card className="lg:col-span-2 bg-gradient-to-r from-orange-50 to-amber-50 border shadow-none">
                <CardHeader className="flex-row justify-between w-full">
                    <div className="flex flex-col gap-3">
                    <CardTitle className="flex items-center text-slate-900">
                        
                            Conversation Tags
                       
                        
                    </CardTitle>
                    <CardDescription>Tag distribution across all conversations</CardDescription>
                    </div>
                    <div>
                    <span >
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger className="text-slate-500">
                                        Percentage
                                    </TooltipTrigger>
                                    <TooltipContent className="text-wrap max-w-sm">
                                        <p>
                                            {/* Percentage of conversations tagged as (Not neccecarily adds up to 100%) */}
                                            Contact reasons as a percentage of total conversations. <br /> *since a conversation can have multiple tags, the sum of all tags may not add up to 100%*
                                        </p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                    </span>
                    </div>
                </CardHeader>
                <CardContent>
                    {analytics.tagsData && analytics.tagsData.length > 0 ? (
                        <div className="space-y-3">
                            {analytics.tagsData.map((tag) => (
                                <div key={tag.tagName} className="border border-slate-200 rounded-lg bg-white">
                                    <button
                                        onClick={() => toggleTag(tag.tagName)}
                                        className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors duration-200 rounded-lg"
                                    >
                                        <div className="flex items-center gap-3">
                                            {expandedTags.has(tag.tagName) ? (
                                                <ChevronDown className="w-4 h-4 text-slate-500" />
                                            ) : (
                                                <ChevronRight className="w-4 h-4 text-slate-500" />
                                            )}
                                            <span className="font-medium text-slate-900">{tag.tagName}</span>
                                            <span className="text-sm text-slate-500">({tag.conversations} conversations)</span>
                                        </div>
                                        <span className="text-sm font-semibold text-slate-900">{tag.percentage}%</span>
                                    </button>

                                    {expandedTags.has(tag.tagName) && (
                                        <div className="px-4 pb-4">
                                            <div className="pl-7 space-y-2 border-l-2 border-slate-200 ml-2">
                                                {tag.subtags.map((subtag, index) => (
                                                    <div key={index} className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-md">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-2 h-2 rounded-full bg-slate-400"></div>
                                                            <span className="text-sm text-slate-700">{subtag.name}</span>
                                                            <span className="text-xs text-slate-500">({subtag.conversations})</span>
                                                        </div>
                                                        <span className="text-sm font-medium text-slate-900">{subtag.percentage}%</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <div className="text-slate-500">No tag data available</div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};