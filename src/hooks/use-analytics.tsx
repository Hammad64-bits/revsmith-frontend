import { useEffect, useState } from 'react';
import { AnalyticsRepository, AgentSummaryData, ConversationSummaryData } from '@/client-side-logic/models/analytics.repository';
import { DateRangeValue } from '@/components/ui/date-range-picker';
import { format, parseISO } from 'date-fns';

interface ConversationSummary {
  conversation_id: string;
  created_at: string;
  resolved_at: string | null;
  is_closed: boolean;
  handoff: string;
  messages_per_conversation: number;
  avg_response_time_blended: string;
  avg_human_response_time: string | null;
  avg_ai_response_time: string;
  total_resolution_time: string;
  sentiment?: string;
}

interface AgentSummary {
  conversation_count_total: number;
  ai_resolved: number;
  conversation_human_handoff: number;
  conversation_human_takeover: number;
  positive?: number;
  negative?: number;
  neutral?: number;
}

// Sentiment data interface
interface SentimentData {
  name: string;
  value: number;
  color: string;
}

// Conversation summary time series data
interface ConversationTimeSeriesData {
  date: string;
  total: number;
  positive: number;
  negative: number;
  neutral: number;
  sortDate: Date;
}

interface ProcessedAnalytics {
  // Core metrics
  totalConversations: number;
  aiResolved: number;
  humanHandoff: number;
  humanTakeover: number;
  aiInProgress: number;
  totalAiConversations: number; // aiResolved + aiInProgress
  aiResolutionRate: number;
  
  // Response times
  avgResponseTime: string;
  avgAiResponseTime: string;
  avgHumanResponseTime: string;
  avgAiResolutionTime: string;
  
  // Calculated metrics
  avgMessagesPerConversation: number;
  avgAiMessagesPerConversation: number;
  humanEscalationRate: number;
  
  // Chart data
  dailyTrends: DayData[];
  responseTimeByHour: ResponseTimeData[];
  handoffData: HandoffData[];
  resolutionDistribution: ResolutionData[];
  
  // New sentiment and time series data
  sentimentData: SentimentData[];
  conversationTimeSeriesData: ConversationTimeSeriesData[];
  
  // Tags data
  tagsData: TagData[];
  
  // Loading state
  isLoading: boolean;
  error: string | null;
}

interface TagsSummaryData {
  tag_name: string;
  subtags: string;
  conversations: number;
}

interface DayData {
  date: string;
  aiResolved: number;
  humanHandoff: number;
  humanTakeover: number;
  aiInProgress: number;
  aiTotal: number; // aiResolved + aiInProgress for AI volume chart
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

// Tag data interfaces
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

// Utility functions
const timeStringToSeconds = (timeString: string): number => {
  if (!timeString) return 0;
  
  const parts = timeString.split(':');
  if (parts.length < 3) return 0;
  
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  const secondsWithMicro = parseFloat(parts[2]);
  
  return hours * 3600 + minutes * 60 + secondsWithMicro;
};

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

const categorizeConversation = (conversation: ConversationSummary): 'aiResolved' | 'humanHandoff' | 'humanTakeover' | 'inProgress' => {
  // Only count closed conversations as resolved
  if (!conversation.is_closed) {
    return 'inProgress';
  }
  
  // For closed conversations, use handoff field to categorize
  if (conversation.handoff === 'ai_handoff') {
    return 'humanHandoff';
  } else if (conversation.handoff === 'human_take_over') {
    return 'humanTakeover';
  } else if (conversation.handoff === 'ai-in-progress' || conversation.handoff === 'none' || !conversation.handoff) {
    return 'aiResolved';
  }
  
  // Default for other closed conversations
  return 'aiResolved';
};

export const useAnalytics = (agentId: string, dateRange: DateRangeValue): ProcessedAnalytics => {
  const [analytics, setAnalytics] = useState<ProcessedAnalytics>({
    totalConversations: 0,
    aiResolved: 0,
    humanHandoff: 0,
    humanTakeover: 0,
    aiInProgress: 0,
    totalAiConversations: 0,
    aiResolutionRate: 0,
    avgResponseTime: '0s',
    avgAiResponseTime: '0s',
    avgHumanResponseTime: '0s',
    avgAiResolutionTime: '0s',
    avgMessagesPerConversation: 0,
    avgAiMessagesPerConversation: 0,
    humanEscalationRate: 0,
    dailyTrends: [],
    responseTimeByHour: [],
    handoffData: [],
    resolutionDistribution: [],
    sentimentData: [],
    conversationTimeSeriesData: [],
    tagsData: [],
    isLoading: true,
    error: null,
  });

  const fetchAnalytics = async () => {
    if (!agentId || !dateRange.startDate || !dateRange.endDate) {
      return;
    }

    setAnalytics(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const analyticsRepository = new AnalyticsRepository();
      
      // Format dates as local date strings to avoid timezone conversion
      const formatLocalDate = (date: Date, isEndDate: boolean = false): string => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        
        // For end date, include the entire day by setting time to 23:59:59.999
        const time = isEndDate ? '23:59:59.999Z' : '00:00:00.000Z';
        return `${year}-${month}-${day}T${time}`;
      };

      const startDateString = formatLocalDate(dateRange.startDate, false);
      const endDateString = formatLocalDate(dateRange.endDate, true);
      
      // Fetch both data sources
      const [agentSummary, conversationSummaryRaw, tagsSummary] = await Promise.all([
        analyticsRepository.getAgentSummary(
          agentId,
          startDateString,
          endDateString
        ),
        analyticsRepository.getConversationSummary(
          agentId,
          startDateString,
          endDateString
        ),
        analyticsRepository.getTagsSummary(
          agentId,
          startDateString,
          endDateString
        )
      ]);

      // Normalize conversation summary to array
      let conversationSummary: ConversationSummary[] = [];
      if (Array.isArray(conversationSummaryRaw)) {
        conversationSummary = conversationSummaryRaw.map((item: any) => ({
          ...item,
          sentiment: item.sentiment || 'neutral'
        }));
      } else if (conversationSummaryRaw && typeof conversationSummaryRaw === 'object') {
        const data = (conversationSummaryRaw as any).data;
        if (Array.isArray(data)) {
          conversationSummary = data.map((item: any) => ({
            ...item,
            sentiment: item.sentiment || 'neutral'
          }));
        } else {
          conversationSummary = [{
            ...(conversationSummaryRaw as any),
            sentiment: (conversationSummaryRaw as any).sentiment || 'neutral'
          }];
        }
      }

      let tagsSummaryData: TagsSummaryData[] = [];
      if (tagsSummary) {
        tagsSummaryData = tagsSummary;
      }

      // Process sentiment data from agent summary
      const sentimentData: SentimentData[] = [];
      if (agentSummary) {
        const totalSentiments = (agentSummary.positive || 0) + (agentSummary.negative || 0) + (agentSummary.neutral || 0);
        
        if (totalSentiments > 0) {
          if (agentSummary.positive > 0) {
            sentimentData.push({
              name: 'Positive',
              value: Math.round(((agentSummary.positive / totalSentiments) * 100) * 10) / 10,
              color: '#10b981'
            });
          }
          if (agentSummary.negative > 0) {
            sentimentData.push({
              name: 'Negative',
              value: Math.round(((agentSummary.negative / totalSentiments) * 100) * 10) / 10,
              color: '#ef4444'
            });
          }
          if (agentSummary.neutral > 0) {
            sentimentData.push({
              name: 'Neutral',
              value: Math.round(((agentSummary.neutral / totalSentiments) * 100) * 10) / 10,
              color: '#6b7280'
            });
          }
        }
      }

      // Process conversation time series data by grouping conversations by date
      const dateMap = new Map<string, {
        total: number;
        positive: number;
        negative: number;
        neutral: number;
      }>();

      conversationSummary.forEach((conversation) => {
        const conversationDate = conversation.created_at 
          ? parseISO(conversation.created_at)
          : new Date();
        const dayKey = format(conversationDate, 'yyyy-MM-dd');

        if (!dateMap.has(dayKey)) {
          dateMap.set(dayKey, {
            total: 0,
            positive: 0,
            negative: 0,
            neutral: 0
          });
        }

        const dayData = dateMap.get(dayKey)!;
        dayData.total++;
        
        const sentiment = conversation.sentiment?.toLowerCase() || 'neutral';
        if (sentiment === 'positive') {
          dayData.positive++;
        } else if (sentiment === 'negative') {
          dayData.negative++;
        } else {
          dayData.neutral++;
        }
      });

      const conversationTimeSeriesData: ConversationTimeSeriesData[] = Array.from(dateMap.entries())
        .map(([dayKey, data]) => ({
          date: format(parseISO(dayKey), 'MMM dd'),
          total: data.total,
          positive: data.positive,
          negative: data.negative,
          neutral: data.neutral,
          sortDate: parseISO(dayKey)
        }))
        .sort((a, b) => a.sortDate.getTime() - b.sortDate.getTime());

      // Process core metrics - Use conversation summary as source of truth
      let aiResolved = 0;
      let humanHandoff = 0;
      let humanTakeover = 0;
      let aiInProgress = 0; // Track ongoing AI conversations
      let totalMessages = 0;
      let totalAiMessages = 0; // Track messages for AI conversations only
      let totalBlendedResponseTime = 0;
      let totalAiResponseTime = 0;
      let totalHumanResponseTime = 0;
      let totalAiResolutionTime = 0;
      let conversationsWithBlendedTime = 0;
      let conversationsWithAiTime = 0;
      let conversationsWithHumanTime = 0;
      let aiConversationsWithResolutionTime = 0;
      let totalClosedConversations = 0;

      // Group data by day for trends
      const dayMap = new Map<string, {
        aiResolved: number;
        humanHandoff: number;
        humanTakeover: number;
        aiInProgress: number;
        messages: number;
        resolutionTime: number;
      }>();

      // Group data by hour for response times
      const hourMap = new Map<string, {
        avgResponse: number;
        count: number;
      }>();

      // Group data by week for handoffs
      const weekMap = new Map<string, {
        handoffs: number;
        takeovers: number;
      }>();

      conversationSummary.forEach((conversation) => {
        const category = categorizeConversation(conversation);
        
        // Count by category
        if (category === 'aiResolved') {
          aiResolved++;
        } else if (category === 'humanHandoff') {
          humanHandoff++;
        } else if (category === 'humanTakeover') {
          humanTakeover++;
        } else if (category === 'inProgress') {
          aiInProgress++; // Count ongoing AI conversations
        }

        // Group by day for ALL conversations
        const conversationDate = conversation.created_at 
          ? parseISO(conversation.created_at)
          : new Date();
        const dayKey = format(conversationDate, 'yyyy-MM-dd');

        if (!dayMap.has(dayKey)) {
          dayMap.set(dayKey, {
            aiResolved: 0,
            humanHandoff: 0,
            humanTakeover: 0,
            aiInProgress: 0,
            messages: 0,
            resolutionTime: 0,
          });
        }

        const dayData = dayMap.get(dayKey)!;
        if (category === 'aiResolved') {
          dayData.aiResolved++;
        } else if (category === 'humanHandoff') {
          dayData.humanHandoff++;
        } else if (category === 'humanTakeover') {
          dayData.humanTakeover++;
        } else if (category === 'inProgress') {
          dayData.aiInProgress++;
        }
        dayData.messages += conversation.messages_per_conversation || 0;
        
        if (conversation.total_resolution_time) {
          dayData.resolutionTime += timeStringToSeconds(conversation.total_resolution_time);
        }

        // Group by hour for AI conversations (both ongoing and resolved)
        if ((category === 'aiResolved' || category === 'inProgress') && conversation.avg_ai_response_time) {
          // For ongoing conversations, use current hour; for resolved, use resolved hour
          const hour = conversation.resolved_at 
            ? format(parseISO(conversation.resolved_at), 'HH:00')
            : format(new Date(), 'HH:00');
          
          if (!hourMap.has(hour)) {
            hourMap.set(hour, { avgResponse: 0, count: 0 });
          }
          const hourData = hourMap.get(hour)!;
          hourData.avgResponse += timeStringToSeconds(conversation.avg_ai_response_time);
          hourData.count++;
        }

        // Group by week (only for closed conversations)
        if (conversation.resolved_at) {
          const week = `W${Math.ceil(parseISO(conversation.resolved_at).getDate() / 7)}`;
          if (!weekMap.has(week)) {
            weekMap.set(week, { handoffs: 0, takeovers: 0 });
          }
          const weekData = weekMap.get(week)!;
          if (category === 'humanHandoff') {
            weekData.handoffs++;
          } else if (category === 'humanTakeover') {
            weekData.takeovers++;
          }
        }

        // Include all conversations (closed and open) for overall statistics
        totalMessages += conversation.messages_per_conversation || 0;

        // Track AI conversation messages separately
        if (category === 'aiResolved' || category === 'inProgress') {
          totalAiMessages += conversation.messages_per_conversation || 0;
        }

        // Process response times for all conversations
        if (conversation.avg_response_time_blended) {
          totalBlendedResponseTime += timeStringToSeconds(conversation.avg_response_time_blended);
          conversationsWithBlendedTime++;
        }

        if (conversation.avg_ai_response_time) {
          totalAiResponseTime += timeStringToSeconds(conversation.avg_ai_response_time);
          conversationsWithAiTime++;
        }

        if (conversation.avg_human_response_time) {
          totalHumanResponseTime += timeStringToSeconds(conversation.avg_human_response_time);
          conversationsWithHumanTime++;
        }

        // AI resolution time (only for AI-resolved conversations)
        if (category === 'aiResolved' && conversation.total_resolution_time) {
          totalAiResolutionTime += timeStringToSeconds(conversation.total_resolution_time);
          aiConversationsWithResolutionTime++;
        }
      });

      // Total conversations = ALL conversations (open + closed)
      const totalConversations = conversationSummary.length;
      
      // Total closed conversations only  
      totalClosedConversations = aiResolved + humanHandoff + humanTakeover;

      // Calculate averages
      const avgResponseTime = conversationsWithBlendedTime > 0 
        ? totalBlendedResponseTime / conversationsWithBlendedTime 
        : 0;
      
      const avgAiResponseTime = conversationsWithAiTime > 0 
        ? totalAiResponseTime / conversationsWithAiTime 
        : 0;
      
      const avgHumanResponseTime = conversationsWithHumanTime > 0 
        ? totalHumanResponseTime / conversationsWithHumanTime 
        : 0;
      
      const avgAiResolutionTime = aiConversationsWithResolutionTime > 0 
        ? totalAiResolutionTime / aiConversationsWithResolutionTime 
        : 0;

      // Total AI conversations = resolved + in progress
      const totalAiConversations = aiResolved + aiInProgress;

      const avgMessagesPerConversation = totalConversations > 0 
        ? Math.round((totalMessages / totalConversations) * 10) / 10 
        : 0;

      // Average messages per AI conversation
    
      const avgAiMessagesPerConversation = totalAiConversations > 0 
        ? Math.round((totalAiMessages / totalAiConversations) * 10) / 10 
        : 0;

      // AI Resolution Rate = AI resolved out of ALL conversations
      const aiResolutionRate = totalClosedConversations > 0 
        ? Math.round((aiResolved / totalClosedConversations) * 100 * 10) / 10 
        : 0;

      // Human Escalation Rate = (handoffs + takeovers) out of ALL conversations
      const humanEscalationRate = totalConversations > 0 
        ? Math.round(((humanHandoff + humanTakeover) / totalConversations) * 100 * 10) / 10 
        : 0;

      // Process tags data
      const processTagsData = (rawTagsData: TagsSummaryData[], totalConversations: number): TagData[] => {
        if (!rawTagsData || rawTagsData.length === 0) {
          return [];
        }

        // Group by tag_name
        const tagGroups = new Map<string, TagsSummaryData[]>();
        rawTagsData.forEach(item => {
          const tagName = item.tag_name;
          if (!tagGroups.has(tagName)) {
            tagGroups.set(tagName, []);
          }
          tagGroups.get(tagName)!.push(item);
        });

        // Convert to TagData structure
        const tagsData: TagData[] = Array.from(tagGroups.entries()).map(([tagName, items]) => {
          // Sum conversations for this tag
          const tagConversations = items.reduce((sum, item) => sum + item.conversations, 0);
          
          // Calculate tag percentage against ALL conversations
          const tagPercentage = totalConversations > 0 
            ? Math.round((tagConversations / totalConversations) * 100 * 10) / 10 
            : 0;

          // Create subtags
          const subtags: SubtagData[] = items.map(item => ({
            name: item.subtags,
            conversations: item.conversations,
            percentage: totalConversations > 0 
              ? Math.round((item.conversations / totalConversations) * 100 * 10) / 10 
              : 0
          }));

          // Sort subtags by conversations (descending)
          subtags.sort((a, b) => b.conversations - a.conversations);

          return {
            tagName,
            conversations: tagConversations,
            percentage: tagPercentage,
            subtags
          };
        });

        // Sort tags by conversations (descending)
        tagsData.sort((a, b) => b.conversations - a.conversations);

        return tagsData;
      };

      // Process tags data with total conversations
      const tagsData = processTagsData(tagsSummaryData, totalConversations);

      // Convert maps to arrays for charts
      const dailyTrends: DayData[] = Array.from(dayMap.entries())
        .map(([dayKey, data]) => {
          const totalClosed = data.aiResolved + data.humanHandoff + data.humanTakeover;
          const totalAll = totalClosed + data.aiInProgress;
          return {
            date: format(parseISO(dayKey), 'MMM dd'),
            aiResolved: data.aiResolved,
            humanHandoff: data.humanHandoff,
            humanTakeover: data.humanTakeover,
            aiInProgress: data.aiInProgress,
            aiTotal: data.aiResolved + data.aiInProgress,
            conversations: totalClosed, // Keep this as closed conversations for trend analysis
            avgMessages: totalAll > 0 
              ? Math.round((data.messages / totalAll) * 10) / 10 
              : 0,
            avgTime: totalClosed > 0 
              ? Math.round(data.resolutionTime / totalClosed) 
              : 0,
            sortDate: parseISO(dayKey)
          };
        })
        .sort((a, b) => a.sortDate.getTime() - b.sortDate.getTime())
        .map(({ sortDate, ...rest }) => rest);

      const responseTimeByHour: ResponseTimeData[] = Array.from(hourMap.entries())
        .map(([hour, data]) => ({
          hour,
          firstResponse: data.count > 0 ? Math.round((data.avgResponse / data.count) * 10) / 10 : 0,
          avgResponse: data.count > 0 ? Math.round((data.avgResponse / data.count) * 10) / 10 : 0,
        }))
        .sort((a, b) => a.hour.localeCompare(b.hour));

      const handoffData: HandoffData[] = Array.from(weekMap.entries())
        .map(([week, data]) => ({
          week,
          handoffs: data.handoffs,
          takeovers: data.takeovers,
          total: data.handoffs + data.takeovers,
        }))
        .sort((a, b) => a.week.localeCompare(b.week));

      const resolutionDistribution: ResolutionData[] = [
        {
          name: 'AI Resolved',
          value: aiResolutionRate,
          color: '#10b981',
        },
        {
          name: 'Human Handoff',
          value: totalClosedConversations > 0 ? Math.round((humanHandoff / totalClosedConversations) * 100 * 10) / 10 : 0,
          color: '#f59e0b',
        },
        {
          name: 'Human Takeover',
          value: totalClosedConversations > 0 ? Math.round((humanTakeover / totalClosedConversations) * 100 * 10) / 10 : 0,
          color: '#ef4444',
        },
      ];

      setAnalytics({
        totalConversations, // ALL conversations (open + closed)
        aiResolved,
        humanHandoff,
        humanTakeover,
        aiInProgress,
        totalAiConversations,
        aiResolutionRate,
        avgResponseTime: secondsToHumanReadable(avgResponseTime),
        avgAiResponseTime: secondsToHumanReadable(avgAiResponseTime),
        avgHumanResponseTime: secondsToHumanReadable(avgHumanResponseTime),
        avgAiResolutionTime: secondsToHumanReadable(avgAiResolutionTime),
        avgMessagesPerConversation,
        avgAiMessagesPerConversation,
        humanEscalationRate,
        dailyTrends,
        responseTimeByHour,
        handoffData,
        resolutionDistribution,
        sentimentData,
        conversationTimeSeriesData,
        tagsData,
        isLoading: false,
        error: null,
      });

    } catch (error) {
      console.error('Error fetching analytics:', error);
      setAnalytics(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'An error occurred',
      }));
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [agentId, dateRange]);

  return analytics;
}; 