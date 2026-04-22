import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Send, Loader2, MessageCircle, Paperclip, Image as ImageIcon, Mic, FileAudio, Copy, MessageSquare, MessagesSquare, Headset, X } from 'lucide-react';
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import Image from 'next/image';
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { messageTypeComponents } from '@/components/widget-page/message-types-ui';
import { Message } from '@/components/widget-page/message-types-ui/types';
import { useMessageHandler } from '@/hooks/useMessageHandler';
import { useMediaHandler, MediaFile } from '@/hooks/useMediaHandler';
import { WidgetStyle } from '@/app/defaultAgent';
import { useWidgetStyles } from '@/hooks/useWidgetStyles';
import { AnimatePresence, motion } from 'framer-motion';

interface ChatWidgetProps {
  widgetStyle?: WidgetStyle;
  agentId?: string;
  knowledgeBaseId?: string;
  organizationId?: string;
  isShopifyAgent?: boolean;
  shopify_domain?: string;
  widgetUserId?: string;
  parentScreenWidth?: string;
  parentScreenHeight?: string;
  parentIsMobile?: boolean;
  isPreview?: boolean;
}


const MessageRenderer: React.FC<{ message: Message }> = ({ message }) => {

  const MessageComponent = messageTypeComponents[message.messageType || ''];

  if (!MessageComponent) {
    return null;
  }

  return <MessageComponent message={message} />;
};

export const ChatWidget: React.FC<ChatWidgetProps> = ({
  agentId = "",
  organizationId = "",
  isShopifyAgent = false,
  shopify_domain = "example.com",
  widgetUserId = "",
  parentScreenWidth = "100%",
  parentScreenHeight = "100%",
  parentIsMobile = false,
  isPreview = false,
  widgetStyle
}) => {

  const [userMessage, setUserMessage] = useState("");

  const {
    messages,
    isLoading,
    conversationStatus,
    error,
    sendMessage: sendMessageFromHook,
    fetchFingerprint
  } = useMessageHandler({
    agentId,
    organizationId,
    isShopifyAgent,
    shopify_domain,
    isPreview,
    widgetUserId
  });

  useEffect(() => {
    if (!isPreview) {
      fetchFingerprint();
    }
  }, [isPreview]);

  // Use media handler hook
  const {
    mediaFiles,
    isRecording,
    showMediaOptions,
    setShowMediaOptions,
    handleFileSelect,
    removeMediaFile,
    startRecording,
    stopRecording,
    clearMediaFiles,
    imageInputRef,
    fileInputRef
  } = useMediaHandler();

  const [showTypingIndicator, setShowTypingIndicator] = useState(false);

  useEffect(() => {
    if (isLoading) {
      // Show typing indicator after a short delay
      typingTimeoutRef.current = setTimeout(() => {
        setShowTypingIndicator(true);
      }, 500); // Reduced from 1000ms for faster response
    } else {
      // Clear any pending show timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }

      // Hide immediately when loading stops
      setShowTypingIndicator(false);
    }

    // Cleanup function
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    };
  }, [isLoading]); // Only depend on isLoading

  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // states for responsiveness
  const [isMobile, setIsMobile] = useState(parentIsMobile);
  const widgetHeight = parseInt(parentScreenHeight || '0');
  const widgetWidth = parseInt(parentScreenWidth || '0');

  // keeps track of the chat widget open state
  const [isOpen, setIsOpen] = useState(false);
  const toggleChat = () => {
    const newIsOpen = !isOpen;
    setIsOpen(newIsOpen);

    // Communicate state change to parent window (if in iframe)
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({
        type: 'WIDGET_STATE_CHANGE',
        isOpen: newIsOpen,
        chatbotId: agentId
      }, '*');
    }
  };

  // state for widget style
  const { styles, isLoadingStyles } = useWidgetStyles({
    isPreview,
    widgetStyle,
    agentId,
  });

  useEffect(() => {
    if(isShopifyAgent || isPreview){
      setIsOpen(true)
    }
  }, [isShopifyAgent]);

  // Scroll to bottom of chat widget when new messages are added
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, showTypingIndicator]);

  // Send message to agent
  const sendMessage = async (messageText?: string, mediaFiles?: MediaFile[]) => {
    if (messageText) {
      setUserMessage("");
    }
    await sendMessageFromHook(messageText, mediaFiles);
    if (mediaFiles && mediaFiles.length > 0) {
      clearMediaFiles();
    }
  };

  // Handle responsive behavior using parent window dimensions
  useEffect(() => {
    const checkParentScreenSize = () => {

      // First, try to get dimensions from props (passed via URL params)
      if (parentScreenWidth && parentScreenHeight && !isPreview) {
        const parentWidth = parseInt(parentScreenWidth);
        const parentHeight = parseInt(parentScreenHeight);

        // Use parent screen width to determine if mobile
        setIsMobile(parentWidth < 640);
        return;
      }

      // Fallback: check if parentIsMobile was explicitly passed
      if (parentIsMobile !== undefined) {
        setIsMobile(parentIsMobile);
        return;
      }

      // Last fallback: use iframe dimensions (less reliable)
      setIsMobile(window.innerWidth < 640);
    };

    // Check on mount
    checkParentScreenSize();

    // Add resize listener for iframe (less reliable but better than nothing)
    const handleResize = () => {
      if (!parentScreenWidth && !parentIsMobile) {
        setIsMobile(window.innerWidth < 640);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [parentScreenWidth, parentScreenHeight, parentIsMobile]);

  if (isShopifyAgent) {
    const formatShopName = (domain: string) => {
      return domain
        .replace(/^www\./, '')
        .replace(/\.myshopify\.com$/, '')
        .replace(/\.com$/, '')
        .split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };
    
    styles.headerText = formatShopName(shopify_domain);
  
    // favicon (Google service)
    styles.faviconUrl = `https://www.google.com/s2/favicons?domain=${shopify_domain}&sz=32`;
  }

  // Render chat widget
  return (
    <div
      className={` ${(isPreview || isShopifyAgent) ? 'flex justify-center items-center p-1' :
        `${isMobile ? 'fixed bottom-0 right-0 left-0' : 'absolute bottom-1 right-1'} z-50 flex 
        ${isOpen && isMobile ? 'w-full' : ''} ${isMobile ? 'justify-end' : ''}`
        }`}
      style={{ fontFamily: styles.fontFamily }}
    >
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
       
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
       
        @keyframes fadeOut {
          from {
            opacity: 1;
            transform: scale(1);
          }
          to {
            opacity: 0;
            transform: scale(0.95);
          }
        }
       
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
       
        .animate-fadeOut {
          animation: fadeOut 0.3s ease-in;
        }
       
        /* Smooth message transitions */
        .message-container {
          animation: fadeInUp 0.3s ease-out;
          
        }
      `}</style>

      {/* Don't show button while loading styles (unless in preview) */}
      {!isLoadingStyles && (
        <AnimatePresence>
          {!isOpen && !isPreview && (
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={toggleChat}
              className="ml-auto mr-1 flex items-center justify-center rounded-full transition-all hover:scale-102 heyYa"
              style={{ backgroundColor: styles.bubbleBgColor, width: styles.bubbleSize, height: styles.bubbleSize }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}

            >
              {styles.logoOption === "favicon" && styles.faviconBubble && (
                <img
                  src={styles.faviconUrl}
                  alt="Website favicon"
                  style={{ width: styles.bubbleIconSize, height: styles.bubbleIconSize }}
                  className="rounded-full bg-white/10 p-1"
                />
              )}
              {(styles.logoOption === "message-square") && (
                <MessageSquare className={`h-6 w-6`} color={styles.bubbleIconColor} />
              )}
              {(styles.logoOption === "message-circle") && (
                <MessageCircle className={`h-6 w-6`} color={styles.bubbleIconColor} />
              )}
              {(styles.logoOption === "messages-square") && (
                <MessagesSquare className={`h-6 w-6`} color={styles.bubbleIconColor} />
              )}
              {(styles.logoOption === "headset") && (
                <Headset className={`h-6 w-6`} color={styles.bubbleIconColor} />
              )}
            </motion.button>
          )}
        </AnimatePresence>
      )}

      {/* Don't show chat while loading styles (unless in preview) */}
      {!isLoadingStyles && isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className={`flex flex-col overflow-visibl shadow-md ${isMobile ? 'w-full' : 'rounded-xl'}`}
          style={{
            // backgroundColor: darkMode ? "#1F2937" : "white",
            height: isMobile ? widgetHeight - 100 + 'px' : styles.chatHeight,
            width: isMobile ? widgetWidth - 20 + 'px' : styles.chatWidth,
            fontFamily: styles.fontFamily,
            borderRadius: isMobile ? '0' : styles.borderRadius,
            // border: "0.5px solid #e0e0e0",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between p-4 relative"
            style={{
              backgroundColor: styles.primaryColor,
              borderTopLeftRadius: isMobile ? '0' : styles.borderRadius,
              borderTopRightRadius: isMobile ? '0' : styles.borderRadius,
              height: styles.headerHeight,
            }}
          >
            <div className="flex items-center gap-2">

              {styles.faviconUrl && (

                <img
                  src={styles.faviconUrl}
                  alt="Website favicon"
                  style={{ width: styles.logoSize, height: styles.logoSize }}
                  className="rounded-full bg-white/10 p-1"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}

                />
              )
              }
              <div className="flex flex-col">
                <h3 style={{ color: styles.headerTextColor, fontWeight: 'bold', fontSize: styles.headerTextSize }}>{styles.headerText}</h3>
              </div>
            </div>
            <div className="flex gap-2">
              {!isPreview &&
                <button
                  onClick={toggleChat}
                  className="rounded-lg p-2  transition-colors"
                  style={{ color: styles.headerTextColor }}
                >
                  <X className="h-4 w-4" style={{ color: styles.headerTextColor }} />
                </button>
              }
            </div>
          </div>

          {/* Messages */}
          <div
            className="flex-1 overflow-y-auto p-6"
            style={{
              backgroundColor: styles.chatAreaColor,
              scrollbarWidth: 'none'
            }}
          >
            {messages.length === 0 ? (
              <></>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, index) => {
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.01 }}
                    >
                      <div className="flex flex-col message-container">
                        <div className={`flex ${msg.role === "user" ? "justify-end" :
                          msg.role === 'notification' ?
                            "justify-center" :
                            "justify-start"} gap-2`}>
                          {styles.avatarEnabled && (msg.role === "ai" || msg.role === "human" || msg.role === undefined || msg.role === "AI") && (
                            <div className="flex-shrink-0">
                              {styles.faviconUrl ? (
                                <img
                                  src={styles.faviconUrl}
                                  alt="AI Agent"
                                  className="h-8 w-8 rounded-full object-cover mt-2"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    const fallback = e.currentTarget.parentElement?.querySelector('.fallback-avatar');
                                    if (fallback) {
                                      (fallback as HTMLElement).style.display = 'flex';
                                    }
                                  }}
                                />

                              ) : (
                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                                  <span className="text-xs font-medium text-primary">AI</span>
                                </div>
                              )}
                              <div className="fallback-avatar w-8 h-8 rounded-full bg-primary/10 items-center justify-center hidden">
                                <span className="text-xs font-medium text-primary">AI</span>
                              </div>
                            </div>
                          )}

                          <div className={`flex flex-col ${msg.role === 'ai' ? 'items-start max-w-[85%]' : msg.role === 'user' ? 'items-end max-w-[85%]' : msg.role === 'notification' ? 'items-center max-w-[90%]' : ''}`}>
                            {styles.avatarEnabled && (msg.role === "ai" || msg.role === "human" || msg.role === undefined || msg.role === "AI") && (
                              <div className="flex justify-start mb-1">
                                <span className="text-sm font-medium text-black dark:text-gray-400">
                                  {styles.headerText || "AI Agent"}
                                </span>
                              </div>
                            )}
                            <div className={`
                            ${msg.role === "user"
                                ? "px-3 py-1.5 rounded-full rounded-br-md shadow-sm break-words"
                                : msg.role === "notification"
                                  ? "px-3 py-2 border border-blue-100 rounded-lg mx-auto"
                                  : "px-3 py-1.5 rounded-full rounded-tl-md shadow-sm break-words"}
                            `} style={{
                                backgroundColor:
                                  msg.role === "user"
                                    ? styles.userBubbleColor
                                    : msg.role === "notification"
                                      ? "transparent"
                                      : styles.assistantBubbleColor,
                                color: msg.role === "user"
                                  ? styles.userBubbleTextColor
                                  : msg.role === "notification"
                                    ? "#1e40af"
                                    : styles.assistantBubbleTextColor,
                                borderRadius: styles.bubbleStyle === "classic"
                                  ? "0.5rem"
                                  : styles.bubbleStyle === "minimal"
                                    ? "0.75rem"
                                    : "0.75rem",
                              }}>
                              <div>
                                {msg.role === "notification" ? (
                                  <div className="flex items-center gap-2 text-sm">
                                    <MessageCircle className="h-4 w-4" />
                                    <span>{msg.content}</span>
                                  </div>
                                ) : (
                                  <div className="flex flex-col">
                                    {/* Media content */}
                                    {msg.media && (
                                      <div className="mb-3">
                                        {msg.media.type === 'image' && msg.media.fileUrl && (
                                          <MessageRenderer message={msg} />
                                        )}
                                        {msg.media.type === 'audio' && msg.media.fileUrl && (
                                          <MessageRenderer message={msg} />
                                        )}
                                      </div>
                                    )}

                                    {(() => {
                                      return msg.messageType === 'table';
                                    })() && (
                                        <div className="mb-3">
                                          {/* Render text content first if it exists */}
                                          {msg.content && msg.content !== `Sent ${msg.media?.type}` && (
                                            <div
                                              className="text-sm leading-relaxed prose prose-sm max-w-none mb-3"
                                              style={{
                                                '--tw-prose-links': '#2563eb',
                                                '--tw-prose-invert-links': '#3b82f6'
                                              } as React.CSSProperties}
                                            >
                                              <ReactMarkdown
                                                remarkPlugins={[remarkGfm]}
                                                components={{
                                                  code({ node, inline, className, children, ...props }) {
                                                    const match = /language-(\w+)/.exec(className || '');
                                                    return !inline && match ? (
                                                      <div className="relative group">
                                                        <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                          <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-6 w-6 p-0 hover:bg-zinc-800"
                                                            onClick={() => navigator.clipboard.writeText(String(children))}
                                                          >
                                                            <Copy className="h-3 w-3" />
                                                          </Button>
                                                        </div>
                                                        <SyntaxHighlighter
                                                          language={match[1]}
                                                          style={vscDarkPlus}
                                                          PreTag="div"
                                                          customStyle={{
                                                            margin: 0,
                                                            padding: '1rem',
                                                            fontSize: '0.875rem',
                                                            lineHeight: '1.5',
                                                            background: msg.role === "user" ? '#1f2937' : '#C9C9C9'
                                                          }}
                                                        >
                                                          {String(children).replace(/\n$/, '')}
                                                        </SyntaxHighlighter>
                                                      </div>
                                                    ) : (
                                                      <code className={`${msg.role === "user" ? 'bg-zinc-800 text-white' : 'bg-[#C9C9C9] text-zinc-900'} px-1.5 py-0.5 rounded text-sm font-mono`} {...props}>
                                                        {children}
                                                      </code>
                                                    );
                                                  },
                                                  table: ({ children, ...props }) => (
                                                    <div className="overflow-x-auto my-2">
                                                      <table className="w-full border-collapse" {...props}>{children}</table>
                                                    </div>
                                                  ),
                                                  th: ({ children, ...props }) => (
                                                    <th className={`border p-2 font-semibold text-left ${msg.role === "user" ? 'border-zinc-700' : 'border-border'}`} {...props}>{children}</th>
                                                  ),
                                                  td: ({ children, ...props }) => (
                                                    <td className={`border p-2 ${msg.role === "user" ? 'border-zinc-700' : 'border-border'}`} {...props}>{children}</td>
                                                  ),
                                                  blockquote: ({ children, ...props }) => (
                                                    <blockquote className={`border-l-4 pl-4 my-2 ${msg.role === "user" ? 'border-white/20' : 'border-primary/20'}`} {...props}>
                                                      {children}
                                                    </blockquote>
                                                  ),
                                                  a: ({ href, children, ...props }) => (
                                                    <a
                                                      href={href}
                                                      className={`${msg.role === "user" ? 'text-blue-300 hover:text-blue-200' : 'text-primary hover:underline'} underline`}
                                                      target="_blank"
                                                      rel="noopener noreferrer"
                                                      {...props}
                                                    >
                                                      {children}
                                                    </a>
                                                  ),
                                                  img: ({ src, alt, ...props }) => (
                                                    <img
                                                      src={src}
                                                      alt={alt}
                                                      className="rounded-lg max-w-full max-h-[200px] h-auto my-2"
                                                      {...props}
                                                    />
                                                  ),
                                                  ul: ({ children, ...props }) => (
                                                    <ul className="list-disc pl-6 space-y-1 my-2" style={{}} {...props}>{children}</ul>
                                                  ),
                                                  ol: ({ children, ...props }) => (
                                                    <ol className="list-decimal pl-6 space-y-1 my-2" style={{}} {...props}>{children}</ol>
                                                  ),
                                                  li: ({ children, ...props }) => (
                                                    <li className="mb-0.5" style={{}} {...props}>{children}</li>
                                                  ),
                                                  p: ({ children, ...props }) => (
                                                    <p className="mb-2 last:mb-0 leading-relaxed" style={{}} {...props}>{children}</p>
                                                  ),
                                                  h1: ({ children, ...props }) => (
                                                    <h1 className={`text-2xl font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : 'text-primary'}`} style={{}} {...props}>{children}</h1>
                                                  ),
                                                  h2: ({ children, ...props }) => (
                                                    <h2 className={`text-xl font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : 'text-primary/90'}`} style={{}} {...props}>{children}</h2>
                                                  ),
                                                  h3: ({ children, ...props }) => (
                                                    <h3 className={`text-lg font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : 'text-primary/80'}`} style={{}} {...props}>{children}</h3>
                                                  ),
                                                  h4: ({ children, ...props }) => (
                                                    <h4 className={`text-base font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : ''}`} style={{}} {...props}>{children}</h4>
                                                  ),
                                                  h5: ({ children, ...props }) => (
                                                    <h5 className={`text-sm font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : ''}`} style={{}} {...props}>{children}</h5>
                                                  ),
                                                  h6: ({ children, ...props }) => (
                                                    <h6 className={`text-xs font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : ''}`} style={{}} {...props}>{children}</h6>
                                                  )
                                                }}
                                              >
                                                {msg.content}
                                              </ReactMarkdown>
                                            </div>
                                          )}
                                          {/* Then render the table */}
                                          <MessageRenderer message={msg} />
                                        </div>
                                      )}

                                    {msg.content && msg.content !== `Sent ${msg.media?.type}` && !['table', 'image', 'audio'].includes(msg.messageType || '') && (
                                      <div
                                        className="text-sm leading-relaxed prose prose-sm max-w-none"
                                        style={{
                                          '--tw-prose-links': '#2563eb',
                                          '--tw-prose-invert-links': '#3b82f6'
                                        } as React.CSSProperties}
                                      >
                                        <ReactMarkdown
                                          remarkPlugins={[remarkGfm]}
                                          components={{
                                            code({ node, inline, className, children, ...props }) {
                                              const match = /language-(\w+)/.exec(className || '');
                                              return !inline && match ? (
                                                <div className="relative group">
                                                  <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <Button
                                                      variant="ghost"
                                                      size="sm"
                                                      className="h-6 w-6 p-0 hover:bg-zinc-800"
                                                      onClick={() => navigator.clipboard.writeText(String(children))}
                                                    >
                                                      <Copy className="h-3 w-3" />
                                                    </Button>
                                                  </div>
                                                  <SyntaxHighlighter
                                                    language={match[1]}
                                                    style={vscDarkPlus}
                                                    PreTag="div"
                                                    customStyle={{
                                                      margin: 0,
                                                      padding: '1rem',
                                                      fontSize: '0.875rem',
                                                      lineHeight: '1.5',
                                                      background: msg.role === "user" ? '#1f2937' : '#C9C9C9'
                                                    }}
                                                  >
                                                    {String(children).replace(/\n$/, '')}
                                                  </SyntaxHighlighter>
                                                </div>
                                              ) : (
                                                <code className={`${msg.role === "user" ? 'bg-zinc-800 text-white' : 'bg-[#C9C9C9] text-zinc-900'} px-1.5 py-0.5 rounded text-sm font-mono`} {...props}>
                                                  {children}
                                                </code>
                                              );
                                            },
                                            table: ({ children, ...props }) => (
                                              <div className="overflow-x-auto my-2">
                                                <table className="w-full border-collapse" {...props}>{children}</table>
                                              </div>
                                            ),
                                            th: ({ children, ...props }) => (
                                              <th className={`border p-2 font-semibold text-left ${msg.role === "user" ? 'border-zinc-700' : 'border-border'}`} {...props}>{children}</th>
                                            ),
                                            td: ({ children, ...props }) => (
                                              <td className={`border p-2 ${msg.role === "user" ? 'border-zinc-700' : 'border-border'}`} {...props}>{children}</td>
                                            ),
                                            blockquote: ({ children, ...props }) => (
                                              <blockquote className={`border-l-4 pl-4 my-2 ${msg.role === "user" ? 'border-white/20' : 'border-primary/20'}`} {...props}>
                                                {children}
                                              </blockquote>
                                            ),
                                            a: ({ href, children, ...props }) => (
                                              <a
                                                href={href}
                                                className={`${msg.role === "user" ? 'text-blue-300 hover:text-blue-200' : 'text-primary hover:underline'} underline`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                {...props}
                                              >
                                                {children}
                                              </a>
                                            ),
                                            img: ({ src, alt, ...props }) => (
                                              <img
                                                src={src}
                                                alt={alt}
                                                className="rounded-lg max-w-full max-h-[200px] h-auto my-2"
                                                {...props}
                                              />
                                            ),
                                            ul: ({ children, ...props }) => (
                                              <ul className="list-disc pl-6 space-y-1 my-2" style={{}} {...props}>{children}</ul>
                                            ),
                                            ol: ({ children, ...props }) => (
                                              <ol className="list-decimal pl-6 space-y-1 my-2" style={{}} {...props}>{children}</ol>
                                            ),
                                            li: ({ children, ...props }) => (
                                              <li className="mb-0.5" style={{}} {...props}>{children}</li>
                                            ),
                                            p: ({ children, ...props }) => (
                                              <p className="mb-2 last:mb-0 leading-relaxed max-w-[400px]" style={{}} {...props}>{children}</p>
                                            ),
                                            h1: ({ children, ...props }) => (
                                              <h1 className={`text-2xl font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : 'text-primary'}`} style={{}} {...props}>{children}</h1>
                                            ),
                                            h2: ({ children, ...props }) => (
                                              <h2 className={`text-xl font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : 'text-primary/90'}`} style={{}} {...props}>{children}</h2>
                                            ),
                                            h3: ({ children, ...props }) => (
                                              <h3 className={`text-lg font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : 'text-primary/80'}`} style={{}} {...props}>{children}</h3>
                                            ),
                                            h4: ({ children, ...props }) => (
                                              <h4 className={`text-base font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : ''}`} style={{}} {...props}>{children}</h4>
                                            ),
                                            h5: ({ children, ...props }) => (
                                              <h5 className={`text-sm font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : ''}`} style={{}} {...props}>{children}</h5>
                                            ),
                                            h6: ({ children, ...props }) => (
                                              <h6 className={`text-xs font-bold mb-2 mt-3 ${msg.role === "user" ? 'text-white' : ''}`} style={{}} {...props}>{children}</h6>
                                            )
                                          }}
                                        >
                                          {msg.content}
                                        </ReactMarkdown>
                                      </div>
                                    )}

                                    {msg.media && (!msg.content || msg.content === `Sent ${msg.media.type}`) && (
                                      <div className="flex items-center gap-2 text-xs opacity-70 mt-1">
                                        {msg.media.type === 'image' && <ImageIcon className="h-3 w-3" />}
                                        {msg.media.type === 'audio' && <FileAudio className="h-3 w-3" />}
                                        <span className="capitalize">{msg.media.type} message</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                                {conversationStatus === "human" && (
                                  <span className="text-xs opacity-70 mt-1.5 block">
                                    {msg.role === "user" ? "You" : "Support Agent"}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
                {conversationStatus !== "human" && (
                  <div
                    className={`flex justify-start transition-all duration-300 ease-in-out ${showTypingIndicator
                      ? 'opacity-100 translate-y-0 max-h-16'
                      : 'opacity-0 translate-y-0 max-h-0 overflow-hidden'
                      }`}
                  >

                    <div
                      className="max-w-[85%] p-3 rounded-2xl rounded-bl-none shadow-sm"
                      style={{
                        backgroundColor: styles.assistantBubbleColor,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex space-x-1">
                          <div className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ animationDelay: '0ms', backgroundColor: styles.assistantBubbleTextColor }}></div>
                          <div className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ animationDelay: '150ms', backgroundColor: styles.assistantBubbleTextColor }}></div>
                          <div className="w-1.5 h-1.5 rounded-full animate-bounce" style={{ animationDelay: '300ms', backgroundColor: styles.assistantBubbleTextColor }}></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 rounded-lg bg-red-50 border border-red-100 p-3 text-xs text-red-600"
            >
              {error}
            </motion.div>
          )}

          {/* Input */}
          <div className="border-t px-2 py-2 backdrop-blur-sm flex flex-col items-center w-full" style={{ backgroundColor: styles.widgetBottomColor }}>
            {mediaFiles.length > 0 && (
              <div className="w-full mb-3 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-medium text-gray-700">Media to send ({mediaFiles.length})</h4>
                  <button
                    onClick={clearMediaFiles}
                    className="text-xs text-red-600 hover:text-red-700 transition-colors"
                  >
                    Clear All
                  </button>
                </div>

                <div className="flex flex-wrap gap-3">
                  {mediaFiles.map((mediaFile) => (
                    <div key={mediaFile.id} className="relative group">
                      {mediaFile.type === 'image' && mediaFile.preview && (
                        <div className="relative">
                          <img
                            src={mediaFile.preview}
                            alt="Preview"
                            className="w-20 h-20 object-cover rounded-lg "
                          />
                          <button
                            onClick={() => removeMediaFile(mediaFile.id)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            ×
                          </button>
                        </div>
                      )}
                      {mediaFile.type === 'audio' && (
                        <div className="relative bg-gray-50 rounded-lg p-3 w-32 border border-gray-200">
                          <div className="flex items-center gap-2 mb-1">
                            <FileAudio className="h-4 w-4 text-gray-600" />
                            <span className="text-xs text-gray-600 font-medium">Voice message</span>
                          </div>
                          <div className="text-xs text-gray-500">
                            {Math.round(mediaFile.file.size / 1024)} KB
                          </div>
                          <button
                            onClick={() => removeMediaFile(mediaFile.id)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            ×
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                  <Button
                    onClick={() => sendMessage(undefined, mediaFiles)}
                    disabled={isLoading}
                    size="sm"
                    className="text-xs flex-1"
                    style={{ backgroundColor: styles.primaryColor }}
                  >
                    {isLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" style={{ color: styles.iconColor }} />
                    ) : (
                      <>
                        <Send className="h-3 w-3 mr-1" style={{ color: styles.iconColor }} />
                        Send Media
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {mediaFiles.length === 0 && (
              <div className="flex gap-2 items-top justify-start w-full">
                <div className="relative">
                  <Button
                    onClick={() => setShowMediaOptions(!showMediaOptions)}
                    variant="outline"
                    size="icon"
                    className="h-10 w-10 rounded-xl"
                    style={{ backgroundColor: styles.mediaClipColor }}
                    disabled={isLoading || isRecording}
                  >
                    <Paperclip className="h-4 w-4" style={{ color: styles.iconColor }} />
                  </Button>
                  {showMediaOptions && (
                    <div className="absolute bottom-full left-0 mb-2 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-10 media-options-dropdown min-w-[160px]">
                      <div className="flex flex-col gap-1">
                        <button
                          onClick={() => {
                            imageInputRef.current?.click();
                            setShowMediaOptions(false);
                          }}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-gray-50 rounded-md transition-colors text-left"
                        >
                          <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                            <ImageIcon className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <div className="font-medium text-gray-700">Image</div>
                            <div className="text-xs text-gray-500">Upload photos</div>
                          </div>
                        </button>
                        <button
                          onClick={() => {
                            fileInputRef.current?.click();
                            setShowMediaOptions(false);
                          }}
                          className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-gray-50 rounded-md transition-colors text-left"
                        >
                          <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                            <FileAudio className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <div className="font-medium text-gray-700">Audio File</div>
                            <div className="text-xs text-gray-500">Upload audio files</div>
                          </div>
                        </button>
                        <button
                          onClick={() => {
                            if (isRecording) {
                              stopRecording();
                            } else {
                              startRecording();
                            }
                            setShowMediaOptions(false);
                          }}
                          className={`flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-gray-50 rounded-md transition-colors text-left ${isRecording ? 'text-red-600 bg-red-50 border border-red-200' : ''
                            }`}
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isRecording ? 'bg-red-50' : 'bg-purple-50'
                            }`}>
                            {isRecording ? (
                              <div className="w-3 h-3 bg-red-500 rounded-sm"></div>
                            ) : (
                              <Mic className="h-4 w-4 text-purple-600" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-gray-700">
                              {isRecording ? 'Stop Recording' : 'Voice Note'}
                            </div>
                            <div className="text-xs text-gray-500">
                              {isRecording ? 'Tap to stop recording' : 'Record voice message'}
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleFileSelect(e, 'image')}
                  className="hidden"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  multiple
                  onChange={(e) => handleFileSelect(e, 'audio')}
                  className="hidden"
                />

                <Textarea
                  value={userMessage}
                  onChange={(e) => setUserMessage(e.target.value)}
                  placeholder={
                    isLoading
                      ? "Waiting for response..."
                      : conversationStatus === "human"
                        ? "Type your message to the support agent..."
                        : "Type your message..."
                  }
                  className={cn(
                    "resize-none focus-visible:ring-primary transition-all duration-200 bg-background",
                    (isLoading || isRecording) && "opacity-50 cursor-not-allowed"
                  )}
                  rows={1}
                  disabled={isLoading || isRecording}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !isLoading && !isRecording) {
                      e.preventDefault();
                      sendMessage(userMessage);
                    }
                  }}
                />
                <Button
                  size="icon"
                  className={cn(
                    "rounded-xl h-10 w-14 transition-all hover:shadow-md",
                    (isLoading || isRecording) && "opacity-50 cursor-not-allowed"
                  )}
                  style={{ backgroundColor: styles.sendButtonColor }}
                  onClick={() => sendMessage(userMessage)}
                  disabled={isLoading || !userMessage.trim() || isRecording}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" style={{ color: styles.iconColor }} />
                  ) : (
                    <Send className="h-4 w-4" style={{ color: styles.iconColor }} />
                  )}
                </Button>
              </div>
            )}

            {isRecording && (
              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-red-500 animate-pulse" />
                <span className="text-sm font-medium">Recording in progress...</span>
                <button
                  onClick={stopRecording}
                  className="ml-auto px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600 transition-colors"
                >
                  Stop
                </button>
              </div>
            )}

            <div className="mt-1 text-xs text-gray-500 flex items-center gap-1">
              <span className="">
                powered by

              </span>
              <span className="mt-1 font-bold">
                <Image
                  src="/Website/Logo-text.png"
                  alt="RevSmith Logo"
                  width={40}
                  height={30}
                />
              </span>
            </div>

            {conversationStatus === "human" && (
              <div className="mt-2 text-xs text-gray-500 italic flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-green-400 animate-pulse" />
                A support agent has taken over this conversation
              </div>
            )}
          </div>

        </motion.div>
      )}
    </div>
  );
};

export default ChatWidget;