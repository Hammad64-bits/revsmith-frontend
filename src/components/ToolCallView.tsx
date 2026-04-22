"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Code, 
  Copy, 
  Database, 
  ExternalLink,
  Settings,
  Zap,
  Loader2,
  CheckCircle,
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  Terminal
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "../../supabase/client";

interface ToolCall {
  id: number;
  tool_name: string;
  request: any;
  response: any;
  created_at: string;
}

interface ToolCallViewProps {
  messageId: string;
  isLatestMessage?: boolean;
  className?: string;
}

const ToolCallView: React.FC<ToolCallViewProps> = ({ 
  messageId, 
  isLatestMessage = false,
  className = ""
}) => {
  const [toolCalls, setToolCalls] = useState<ToolCall[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState<{
    [toolId: number]: boolean;
  }>({});

  // Fetch tool calls for this message
  useEffect(() => {
    const fetchToolCalls = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Check if messageId is a valid UUID (not a temporary ID)
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(messageId)) {
          console.log('Skipping tool call fetch for temporary message ID:', messageId);
          setToolCalls([]);
          setLoading(false);
          return;
        }

        const supabase = createClient();
        const { data, error: fetchError } = await supabase
          .from('conversation_detail_tool_call')
          .select('id, tool_name, request, response, created_at')
          .eq('conversation_detail_id', messageId)
          .order('created_at', { ascending: true });

        if (fetchError) {
          console.error('Error fetching tool calls:', fetchError);
          setError('Failed to load tool calls');
        } else {
          setToolCalls(data || []);
        }
      } catch (err) {
        console.error('Error fetching tool calls:', err);
        setError('Failed to load tool calls');
      } finally {
        setLoading(false);
      }
    };

    fetchToolCalls();
  }, [messageId]);

  // Auto-expand the latest tool call if it's the latest message
  useEffect(() => {
    if (isLatestMessage && toolCalls && toolCalls.length > 0) {
      const latestTool = toolCalls[toolCalls.length - 1];
      setShowDetails({
        [latestTool.id]: true
      });
    }
  }, [toolCalls, isLatestMessage]);

  const toggleDetails = (toolId: number) => {
    setShowDetails(prev => ({
      ...prev,
      [toolId]: !prev[toolId]
    }));
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // You could add a toast notification here
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const formatJson = (data: any): string => {
    try {
      if (typeof data === 'string') {
        try {
          const parsed = JSON.parse(data);
          return formatForUser(parsed);
        } catch (parseError) {
          return data;
        }
      }
      
      if (typeof data === 'object' && data !== null) {
        return formatForUser(data);
      }
      
      return String(data);
    } catch {
      return String(data);
    }
  };

  const formatForUser = (obj: any): string => {
    if (typeof obj !== 'object' || obj === null) {
      return String(obj);
    }

    const lines: string[] = [];
    
    for (const [key, value] of Object.entries(obj)) {
      if (key === 'reason') {
        // Special handling for reason field
        lines.push(`📋 Purpose: ${value}`);
      } else if (key === 'query') {
        lines.push(`🔍 Search: "${value}"`);
      } else if (key === 'url') {
        lines.push(`🌐 Website: ${value}`);
      } else if (key === 'function') {
        lines.push(`⚙️ Function: ${value}`);
      } else if (key === 'prompt') {
        lines.push(`💬 Prompt: "${value}"`);
      } else if (key === 'text') {
        lines.push(`📝 Text: "${value}"`);
      } else if (key === 'message') {
        lines.push(`💭 Message: "${value}"`);
      } else if (key === 'data') {
        if (typeof value === 'string') {
          lines.push(`📊 Data: "${value}"`);
        } else {
          lines.push(`📊 Data: ${JSON.stringify(value, null, 2)}`);
        }
      } else if (key === 'body') {
        if (typeof value === 'string') {
          lines.push(`📄 Body: "${value}"`);
        } else {
          lines.push(`📄 Body: ${JSON.stringify(value, null, 2)}`);
        }
      } else if (key === 'params' || key === 'arguments') {
        if (typeof value === 'object' && value !== null) {
          const count = Object.keys(value).length;
          lines.push(`⚙️ ${key === 'params' ? 'Parameters' : 'Arguments'}: ${count} item${count !== 1 ? 's' : ''}`);
          for (const [paramKey, paramValue] of Object.entries(value)) {
            lines.push(`  • ${paramKey}: ${paramValue}`);
          }
        } else {
          lines.push(`⚙️ ${key === 'params' ? 'Parameters' : 'Arguments'}: ${value}`);
        }
      } else if (Array.isArray(value)) {
        lines.push(`📋 ${key}: ${value.length} item${value.length !== 1 ? 's' : ''}`);
        value.forEach((item, index) => {
          if (typeof item === 'object' && item !== null) {
            lines.push(`  ${index + 1}. ${JSON.stringify(item, null, 2)}`);
          } else {
            lines.push(`  ${index + 1}. ${item}`);
          }
        });
      } else if (typeof value === 'object' && value !== null) {
        lines.push(`📋 ${key}:`);
        const nestedLines = formatForUser(value).split('\n');
        nestedLines.forEach(line => {
          if (line.trim()) {
            lines.push(`  ${line}`);
          }
        });
      } else {
        // Convert key to user-friendly format
        const friendlyKey = key
          .replace(/([A-Z])/g, ' $1') // Add space before capital letters
          .replace(/^./, str => str.toUpperCase()) // Capitalize first letter
          .replace(/_/g, ' '); // Replace underscores with spaces
        
        lines.push(`📋 ${friendlyKey}: ${value}`);
      }
    }
    
    return lines.join('\n');
  };

  const getToolIcon = (toolName: string) => {
    const name = toolName.toLowerCase();
    if (name.includes('api') || name.includes('http')) return <ExternalLink className="h-4 w-4" />;
    if (name.includes('database') || name.includes('db')) return <Database className="h-4 w-4" />;
    if (name.includes('code') || name.includes('function')) return <Code className="h-4 w-4" />;
    return <Settings className="h-4 w-4" />;
  };

  const getToolStatus = (toolCall: ToolCall) => {
    if (toolCall.response) {
      return { status: 'success', icon: <CheckCircle className="h-4 w-4 text-green-500" />, text: 'Completed' };
    }
    return { status: 'pending', icon: <Clock className="h-4 w-4 text-yellow-500" />, text: 'Pending' };
  };

  const getToolSummary = (toolCall: ToolCall) => {
    try {
      if (toolCall.request) {
        const request = typeof toolCall.request === 'string' ? JSON.parse(toolCall.request) : toolCall.request;
        
        // Special handling for reason field
        if (request.reason) {
          return `Purpose: ${request.reason}`;
        }
        
        if (request.query) return `Search: "${request.query.substring(0, 50)}${request.query.length > 50 ? '...' : ''}"`;
        if (request.url) return `Website: ${request.url}`;
        if (request.function) return `Function: ${request.function}`;
        if (request.prompt) return `Prompt: "${request.prompt.substring(0, 50)}${request.prompt.length > 50 ? '...' : ''}"`;
        if (request.text) return `Text: "${request.text.substring(0, 50)}${request.text.length > 50 ? '...' : ''}"`;
        if (request.message) return `Message: "${request.message.substring(0, 50)}${request.message.length > 50 ? '...' : ''}"`;
        if (request.data) return `Data: ${typeof request.data === 'string' ? request.data.substring(0, 50) : 'Object'}`;
        if (request.body) return `Body: ${typeof request.body === 'string' ? request.body.substring(0, 50) : 'Object'}`;
        if (request.params) return `Parameters: ${Object.keys(request.params).length} items`;
        if (request.arguments) return `Arguments: ${Object.keys(request.arguments).length} items`;
      }
      return `Action executed`;
    } catch {
      return `Action executed`;
    }
  };

  if (loading) {
    return (
      <div className={`mt-3 ${className}`}>
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>Loading actions...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`mt-3 ${className}`}>
        <div className="flex items-center gap-2 text-xs text-red-500 dark:text-red-400">
          <AlertCircle className="h-3 w-3" />
          <span>Error loading actions: {error}</span>
        </div>
      </div>
    );
  }

  if (toolCalls.length === 0) {
    return null;
  }

  return (
    <div className={`mt-3 ${className}`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          <Terminal className="h-4 w-4 text-blue-500" />
          <span>AI Actions</span>
        </div>
      </div>
      
      {/* Tool Calls List */}
      <div className="space-y-3">
        {toolCalls.map((toolCall, index) => {
          const status = getToolStatus(toolCall);
          const summary = getToolSummary(toolCall);
          const showToolDetails = showDetails[toolCall.id];

          return (
            <motion.div
              key={toolCall.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: index * 0.1 }}
              className="bg-white dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-700/50 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
            >
              {/* Tool Header */}
              <div className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                          {getToolIcon(toolCall.tool_name)}
                        </div>
                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {toolCall.tool_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {status.icon}
                        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                          {status.text}
                        </span>
                      </div>
                      {isLatestMessage && index === toolCalls.length - 1 && (
                        <span className="px-2 py-1 text-xs bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 rounded-full font-medium">
                          Latest
                        </span>
                      )}
                    </div>
                    
                    <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed mb-3">
                      {summary}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                        {new Date(toolCall.created_at).toLocaleTimeString([], { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                      
                      <button
                        onClick={() => toggleDetails(toolCall.id)}
                        className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors font-medium"
                      >
                        {showToolDetails ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Hide details
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Show details
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tool Details */}
              <AnimatePresence>
                {showToolDetails && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-gray-100 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-900/30"
                  >
                    <div className="p-4 space-y-4">
                      {/* Request */}
                      {toolCall.request && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                              Request Details
                            </h4>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 hover:bg-gray-200 dark:hover:bg-gray-700"
                              onClick={() => copyToClipboard(formatJson(toolCall.request))}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 overflow-x-auto">
                            <pre className="text-xs text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-wrap">
                              {formatJson(toolCall.request)}
                            </pre>
                          </div>
                        </div>
                      )}

                      {/* Response */}
                      {toolCall.response && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                              Response Details
                            </h4>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 hover:bg-gray-200 dark:hover:bg-gray-700"
                              onClick={() => copyToClipboard(formatJson(toolCall.response))}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 overflow-x-auto">
                            <pre className="text-xs text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-wrap">
                              {formatJson(toolCall.response)}
                            </pre>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default ToolCallView; 