"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "../../../../../supabase/client";
import { FileText, Globe, Loader2, X, Upload, Check, ChevronDown, ChevronUp, AlertCircle, Search, AlignLeft, Bell } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { v4 as uuidv4 } from 'uuid';
import { da } from "date-fns/locale";
// Test Notification Window Component

// Real-time URL Processing Status Tracker

// Inline URL Status Display Component
function InlineURLStatus({ userId, agentId, urls }: { userId: string | null; agentId: string; urls: string[] }) {
  const [processingStatus, setProcessingStatus] = useState<Map<string, { status: 'pending' | 'processing' | 'completed' | 'failed'; message?: string; timestamp?: string }>>(new Map());
  const [isListening, setIsListening] = useState(false);

  // Initialize pending status for all URLs
  useEffect(() => {
    if (urls.length > 0) {
      const initialStatus = new Map();
      urls.forEach(url => {
        initialStatus.set(url, { status: 'pending' });
      });
      setProcessingStatus(initialStatus);
    }
  }, [urls]);

  // Listen to notifications
  useEffect(() => {
    if (!userId || urls.length === 0) return;

    const supabase = createClient();
    const channel = supabase.channel(`notification-${userId}`);

    const subscription = channel
      .on('broadcast', { event: '*' }, (payload) => {
        // Check if this is a notification event
        if (payload.event === 'notification' && payload.payload) {
          const { url, message, name, agent_id } = payload.payload;

          // Check if this notification is for our current agent and URL
          if (url && agent_id === agentId && urls.includes(url)) {
            setProcessingStatus(prev => {
              const newStatus = new Map(prev);
              newStatus.set(url, {
                status: 'completed',
                message: message || 'URL processed successfully',
                timestamp: new Date().toLocaleTimeString()
              });
              return newStatus;
            });
          }
        }
      })
      .subscribe((status) => {
        setIsListening(status === 'SUBSCRIBED');

        // When subscription is successful, mark all URLs as processing
        if (status === 'SUBSCRIBED') {
          setProcessingStatus(prev => {
            const newStatus = new Map(prev);
            urls.forEach(url => {
              if (newStatus.get(url)?.status === 'pending') {
                newStatus.set(url, {
                  status: 'processing',
                  message: 'Upload started - waiting for processing...',
                  timestamp: new Date().toLocaleTimeString()
                });
              }
            });
            return newStatus;
          });
        }
      });

    return () => {
      subscription.unsubscribe();
    };
  }, [userId, urls, agentId]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />;
      case 'processing':
        return <Loader2 className="w-3 h-3 animate-spin text-blue-500" />;
      case 'completed':
        return <Check className="w-3 h-3 text-green-500" />;
      case 'failed':
        return <X className="w-3 h-3 text-red-500" />;
      default:
        return <div className="w-2 h-2 bg-gray-400 rounded-full" />;
    }
  };

  InlineURLStatus({ userId, agentId, urls });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'text-gray-500';
      case 'processing':
        return 'text-blue-500';
      case 'completed':
        return 'text-green-600';
      case 'failed':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  if (urls.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>URL Processing Status</span>
      </div>

      <div className="space-y-2 max-h-40 overflow-y-auto">
        {urls.map((url) => {
          const status = processingStatus.get(url);
          return (
            <div key={url} className="flex items-center justify-between p-2 bg-muted/20 rounded-lg">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {getStatusIcon(status?.status || 'pending')}
                <span className={cn("text-sm font-medium", getStatusColor(status?.status || 'pending'))}>
                  {status?.status?.toUpperCase() || 'PENDING'}
                </span>
                <span className="text-xs text-gray-600 truncate flex-1" title={url}>
                  {url}
                </span>
              </div>
              {status?.timestamp && (
                <span className="text-xs text-gray-500 ml-2">
                  {status.timestamp}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex justify-between items-center text-xs text-gray-600">
        <span>Total: {urls.length}</span>
        <span>Completed: {Array.from(processingStatus.values()).filter(s => s.status === 'completed').length}</span>
      </div>
    </div>
  );
}

type InputMethod = "files" | "text" | "website";

interface KnowledgeBaseFormProps {
  onKnowledgeBaseUploaded: (knowledgeBaseId: string) => void;
  savedState: {
    success: string;
    id: string;
    uploadedContent: { type: string; content: string[] } | null;
    stats: { files: number; urls: number; text: number };
  } | null;
  onStateChange: (state: KnowledgeBaseFormProps['savedState']) => void;
  isSourcesPage?: boolean;
  agentId?: string;
  activeInputMethod?: InputMethod;
  onInputMethodChange?: (method: string) => void;
  currentKnowledgeBaseData?: any;
  refetchSources?: any
  setRefetchSources?: () => void
  onUploadSuccess?: () => void;
}

export default function KnowledgeBaseForm({
  onUploadSuccess,
  setRefetchSources,
  onKnowledgeBaseUploaded,
  savedState,
  onStateChange,
  isSourcesPage = false,
  agentId = "",
  activeInputMethod,
  onInputMethodChange,
  currentKnowledgeBaseData,
  refetchSources
}: KnowledgeBaseFormProps) {
  const router = useRouter();
  const [activeMethod, setActiveMethod] = useState<InputMethod>(activeInputMethod || "files");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(savedState?.success || "");
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [urls, setUrls] = useState<string[]>([]);
  const [newUrl, setNewUrl] = useState<string>("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [textInput, setTextInput] = useState<string>("");
  const [showUploadForm, setShowUploadForm] = useState(!savedState?.success);
  const [uploadedContent, setUploadedContent] = useState(savedState?.uploadedContent || null);
  const [uploadStats, setUploadStats] = useState(savedState?.stats || { files: 0, urls: 0, text: 0 });
  const [knowledgeBaseId, setKnowledgeBaseId] = useState<string>("");
  const [isParsingUrls, setIsParsingUrls] = useState(false);
  const [parseError, setParseError] = useState("");
  const [retrainAgentButton, setRetrainAgentButton] = useState(false);
  const [retrainAgentModal, setRetrainAgentModal] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [lastUploadTime, setLastUploadTime] = useState<number>(0);

  // for sources page
  const [currentKnowledgeBases, setCurrentKnowledgeBases] = useState<any[]>([]);

  // Sync KBs from parent when provided (sources page)
  useEffect(() => {
    if (isSourcesPage && Array.isArray(currentKnowledgeBaseData)) {
      setCurrentKnowledgeBases(currentKnowledgeBaseData);
    }
  }, [isSourcesPage, currentKnowledgeBaseData]);

  const [isUrlUploadInProgress, setIsUrlUploadInProgress] = useState(false);
  const [urlStatus, setUrlStatus] = useState<Record<string, 'idle' | 'processing' | 'completed'>>({});

  useEffect(() => {
    const fetchOrganization = async () => {
      setIsLoading(true);
      try {
        const supabase = createClient();

        // Get current user
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          throw new Error("User not authenticated");
        }

        setUserId(user.id);

        // Get user's organization ID
        const { data: userData, error: userError } = await supabase
          .from("users")
          .select("organization_id")
          .eq("id", user.id)
          .single();

        if (userError) {
          throw userError;
        }

        if (userData?.organization_id) {
          setOrganizationId(userData.organization_id);
        }
      } catch (error) {
        console.error("Error fetching organization:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrganization();
  }, [knowledgeBaseId]); // Add knowledgeBaseId as a dependency

  useEffect(() => {
    if (uploadSuccess) {
      onStateChange({
        success: uploadSuccess,
        id: knowledgeBaseId,
        uploadedContent,
        stats: uploadStats
      });
    }
  }, [uploadSuccess, knowledgeBaseId, uploadedContent, uploadStats]);

  const fetchAgentAndKnowledgeBases = async () => {
    
    try {
      const supabase = createClient();

      // Fetch associated knowledge bases
      const { data: knowledgeBasesData, error: kbError } = await supabase
        .from("knowledge_bases")
        .select(`
          id,
          name,
          created_at
        `)
        .eq("agent_id", agentId);

      if (kbError) throw kbError;

      setCurrentKnowledgeBases(knowledgeBasesData || []);

    } catch (err) {
      console.error("Error fetching data:", err);
    }
  };

  // Initial load
  useEffect(() => {
    if (agentId) {
      fetchAgentAndKnowledgeBases();
    }
  }, [agentId]);

  // Refetch when dependencies change
  useEffect(() => {
    if (lastUploadTime > 0 || refetchSources) {
      fetchAgentAndKnowledgeBases();
      if (setRefetchSources) {
        setRefetchSources();
      }
    }
  }, [lastUploadTime, refetchSources]);

  useEffect(() => {
    if (activeInputMethod && activeInputMethod !== activeMethod) {
      setActiveMethod(activeInputMethod);
    }
  }, [activeInputMethod]);

  useEffect(() => {
    // Initialize knowledgeBaseId from savedState if available
    if (savedState?.id) {
      setKnowledgeBaseId(savedState.id);
    }
  }, [savedState]);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const getPathname = () => {
    if (isClient) {
      return window.location.pathname;
    }
    return '';
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      if (event.target.files.length < 2) {
        // Single file selected - check if it's a duplicate
        const newFile = event.target.files[0];
        const isDuplicate = selectedFiles.some(file => file.name === newFile.name);

        if (!isDuplicate) {
          setSelectedFiles(prevFiles => [...prevFiles, newFile]);
        } else {
          toast.info(`File "${newFile.name}" is already selected.`);
        }
      } else {
        // Multiple files selected - filter out duplicates
        const newFiles = Array.from(event.target.files);
        const uniqueNewFiles = newFiles.filter(newFile =>
          !selectedFiles.some(existingFile => existingFile.name === newFile.name)
        );

        // Add only unique files
        if (uniqueNewFiles.length > 0) {
          setSelectedFiles(prevFiles => [...prevFiles, ...uniqueNewFiles]);
        }

        // Show notification about skipped duplicates
        const duplicatesCount = newFiles.length - uniqueNewFiles.length;
        if (duplicatesCount > 0) {
          toast.info(`${duplicatesCount} duplicate file(s) were skipped.`);
        }
      }
    }
  };

  const handleAddUrl = () => {
    if (newUrl.trim() && !urls.includes(newUrl.trim())) {
      setUrls([...urls, newUrl.trim()]);
      setNewUrl("");
    }
  };

  const handleRemoveUrl = (urlToRemove: string) => {
    setUrls(urls.filter(url => url !== urlToRemove));
  };


  const handleUpload = async () => {
    // Return if nothing to upload or missing organization ID
    if ((!selectedFiles.length && !urls.length && !textInput) || !organizationId) return;

    setIsUploading(true);
    setUploadError("");

    // Update upload stats for all content types
    setUploadStats({
      files: selectedFiles.length,
      urls: urls.length,
      text: textInput ? 1 : 0,
    });

    // Track all uploaded items for UI display
    const uploadedItems: string[] = [];
    if (selectedFiles.length > 0) {
      uploadedItems.push(...selectedFiles.map(file => file.name));
    }
    if (urls.length > 0) {
      uploadedItems.push(...urls);
    }
    if (textInput) {
      uploadedItems.push('Text input');
    }

    // Track uploaded docs for Supabase insert
    const uploadedResults: { id: string; name: string }[] = [];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 600000);

    try {
      // If ONLY text input without files/URLs, use the dedicated text handler
      if (!selectedFiles.length && !urls.length && textInput) {
        // Close the current process and call handleTextInput instead
        clearTimeout(timeoutId);
        setIsUploading(false);
        await handleTextInput();
        if (onUploadSuccess) onUploadSuccess();
        return;
      }

      // Special handling for URL-only uploads - start upload and rely on notifications
      if (urls.length > 0 && !selectedFiles.length && !textInput) {
        setIsUrlUploadInProgress(true);
        setUrlStatus(urls.reduce((acc, url) => { acc[url] = 'processing'; return acc; }, {} as Record<string, 'idle' | 'processing' | 'completed'>));

        // Start the URL upload process
        const response = await fetch('/api/knowledge-base/protected/upload-urls', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ agent_id: agentId, urls, user_id: userId, organization_id: organizationId }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Failed to start URL upload process');
        }

        // For URL uploads, don't wait for completion - let notifications handle progress
        setUploadSuccess("URL upload started - tracking progress in real-time");
        setShowUploadForm(false);

        // Store uploaded content for display
        setUploadedContent({
          type: 'website',
          content: urls
        });

        // Don't set knowledgeBaseId or trigger refetch - let notifications handle updates
        setLastUploadTime(Date.now());

        if (onUploadSuccess) {
          onUploadSuccess();
        }

        return;
      }

      // 1. Process file uploads first (if any)
      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append('organization_id', organizationId);
        formData.append('agent_id', agentId);
        formData.append('file', file);

        try {
          const response = await fetch('/api/knowledge-base/protected/upload-file', {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          });

          if (!response.ok) {
            console.error(`Failed to upload file: ${file.name}`);
            continue;
          }

          const data = await response.json();
          uploadedResults.push({ id: data.id, name: file.name });
        } catch (err) {
          console.error(`Error uploading ${file.name}:`, err);
        }
      }

      // 2. Process URL uploads (if any) - only if there are also files or text
      if (urls.length > 0 && (selectedFiles.length > 0 || textInput)) {
        setIsUrlUploadInProgress(true);
        setUrlStatus(urls.reduce((acc, url) => { acc[url] = 'processing'; return acc; }, {} as Record<string, 'idle' | 'processing' | 'completed'>));
        const response = await fetch('/api/knowledge-base/protected/upload-urls', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ agent_id: agentId, urls, user_id: userId, organization_id: organizationId }),
          signal: controller.signal,
        });

        if (response.ok) {
          const data = await response.json();
          const documents = data.response;
          if (documents && documents.length) {
            documents.forEach((doc: any) => {
              uploadedResults.push({ id: doc.id, name: doc.file_name });
            });
          }
        } else {
          console.error('Failed to upload URLs');
        }
      }

      // 3. Process text input (if any) - only if there are also files or URLs
      if (textInput && (selectedFiles.length > 0 || urls.length > 0)) {
        const textFileId = uuidv4();
        const textFileName = `${textFileId}.txt`;
        const textFile = new File([textInput], textFileName, { type: "text/plain" });
        const formData = new FormData();
        formData.append("organization_id", organizationId);
        formData.append("agent_id", agentId);
        formData.append("file", textFile);

        try {
          const response = await fetch('/api/knowledge-base/protected/upload-file', {
            method: 'POST',
            body: formData,
            signal: controller.signal,
          });

          if (response.ok) {
            const data = await response.json();
            uploadedResults.push({ id: data.id, name: data.id });
          }
        } catch (err) {
          console.error("Error uploading text content:", err);
        }
      }

      // Update UI based on upload results
      if (uploadedResults.length) {
        setKnowledgeBaseId(uploadedResults[0].id);
        setUploadSuccess(`${uploadedResults.length} item(s) uploaded successfully`);
        setShowUploadForm(false);
        setLastUploadTime(Date.now()); // Trigger refetch with timestamp instead of uploadSuccess

        // Store uploaded content for display
        setUploadedContent({
          type: uploadedItems.length > 1 ? 'mixed' : activeMethod,
          content: uploadedItems
        });

        // Store all uploadedResults in Supabase
        if (organizationId && userId) {
          const supabase = createClient();

          const { error: insertError } = await supabase
            .from('knowledge_bases')
            .insert(
              uploadedResults.map((doc) => ({
                organization_id: organizationId,
                user_id: userId,
                name: doc.id,
                status: "completed",
              }))
            );
          if (insertError) console.error('Error storing knowledge bases:', insertError);

          if (agentId) {
            const { error: relationError } = await supabase
              .from('knowledge_bases')
              .insert(
                uploadedResults.map((doc) => ({
                  agent_id: agentId,
                  name: doc.id,
                  user_id: userId,
                  organization_id: organizationId,
                  status: "completed",
                }))
              );
            if (relationError) console.error('Error linking knowledge bases to agent:', relationError);
          }
        }

        if (onUploadSuccess) {
          onUploadSuccess();
        }
      } else {
        setUploadError('No knowledge bases were successfully uploaded');
      }
    } catch (error: any) {
      console.error('Error uploading knowledge base:', error);
      if (error.name === 'AbortError') {
        setUploadError('Upload timed out after 10 minutes. Please try again with smaller files or check your connection.');
      } else {
        setUploadError('Failed to upload knowledge base. Please try again.');
      }
    } finally {
      clearTimeout(timeoutId);
      setIsUploading(false);
    }
  };


  const handleTextInput = async () => {
    if (!textInput.trim() || !organizationId) return;

    setIsUploading(true);
    setUploadError("");
    setUploadSuccess("");

    const textFileId = uuidv4();
    const textFileName = `${textFileId}.txt`;
    const textFile = new File([textInput], textFileName, { type: "text/plain" });
    setSelectedFiles([textFile]);


    const formData = new FormData();
    formData.append("organization_id", organizationId);
    formData.append("agent_id", agentId);
    formData.append("file", textFile);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 600000);

    try {
      const response = await fetch('/api/knowledge-base/protected/upload-file', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      setRetrainAgentButton(true);



      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error("Failed to upload text content");
      }

      const data = await response.json();
      const externalId = data.id;
      setUploadSuccess(`Text content uploaded successfully`);
      setShowUploadForm(false);
      setLastUploadTime(Date.now()); // Trigger refetch with timestamp instead of uploadSuccess

      // Store the knowledge base in Supabase with generated UUID and agent link
      if (organizationId && userId && agentId) {
        const supabase = createClient();
        const { data: insertedKb, error: insertError } = await supabase
          .from("knowledge_bases")
          .insert({
            organization_id: organizationId,
            user_id: userId,
            agent_id: agentId,
            name: data.id,
            status: "completed",
          })
          .select("id, name, created_at, status")
          .single();

        if (insertError) {
          console.error("Error storing knowledge base in database:", insertError);
        } else if (insertedKb) {
          setKnowledgeBaseId(insertedKb.id);
          // Notify parent with Supabase UUID so the table can fetch it reliably
          onKnowledgeBaseUploaded(insertedKb.id);
          if (onUploadSuccess) onUploadSuccess();
        }
      }

    } catch (error: any) {
      console.error("Error uploading text content:", error);
      if (error.name === "AbortError") {
        setUploadError(
          "Upload timed out after 10 minutes. Please try again or check your connection."
        );
      } else {
        setUploadError("Failed to upload text content. Please try again.");
      }
    } finally {
      clearTimeout(timeoutId);
      setIsUploading(false);
    }
  };

  const handleRetrainAgent = async () => {
    try {
      const response = await fetch('/api/knowledge-base/protected/retrain-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error('Failed to retrain agent');
      }

      // const data = await response.json();

      toast.success("Agent retraining started", {
        icon: <CheckCircle2 className="h-4 w-4 text-green-500 animate-pulse" />,
        description: "Please give it 2-5 minutes to complete the retraining process.",
        duration: 5000
      });
      setRetrainAgentButton(false);
      
      // Show toast notification after successful API call
    } catch (error: any) {
      console.error('Error retraining agent:', error);
      toast.error("Failed to start agent retraining", {
        description: "Please try again or contact support if the issue persists.",
        duration: 5000
      });
    }
  }

  const handleRetrainAgentModal = () => {
    setRetrainAgentModal(true);
  }

  const clearForm = () => {
    setUploadSuccess("");
    setUploadedContent(null);
    setShowUploadForm(true);
    setUploadStats({ files: 0, urls: 0, text: 0 });
    setSelectedFiles([]);
    setUrls([]);
    setTextInput("");
    setUploadError("");
    setKnowledgeBaseId("");
    onStateChange(null);
    setIsUrlUploadInProgress(false);
    setUrlStatus({});
  };

  // Add new function to parse URLs from sitemap and robots.txt
  const parseUrlsFromWebsite = async (baseUrl: string) => {
    setIsParsingUrls(true);
    setParseError("");

    try {
      const response = await fetch('/api/knowledge-base/protected/parse-urls', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: baseUrl }),
      });

      if (!response.ok) {
        throw new Error('Failed to parse URLs');
      }

      const data = await response.json();

      if (data.urls && data.urls.length > 0) {
        setUrls(prev => {
          // Combine arrays and remove duplicates using filter
          const combined = [...prev, ...data.urls].filter((url, index, self) =>
            self.indexOf(url) === index
          );
          return combined.slice(0, 10); // Keep max 5 URLs
        });
      } else {
        setParseError("No URLs found in sitemap or robots.txt");
      }
    } catch (error) {
      console.error("Error parsing URLs:", error);
      setParseError("Failed to parse URLs from website");
    } finally {
      setIsParsingUrls(false);
    }
  };

  const handleMethodChange = (method: InputMethod) => {
    setActiveMethod(method);
    if (onInputMethodChange) {
      onInputMethodChange(method);
    }
  };

  // Update urlStatus when URLs change (reset to idle)
  useEffect(() => {
    setUrlStatus(urls.reduce((acc, url) => {
      acc[url] = urlStatus[url] || 'idle';
      return acc;
    }, {} as Record<string, 'idle' | 'processing' | 'completed'>));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urls]);

  // Listen to notifications for URL completion
  useEffect(() => {
    if (!userId || urls.length === 0) return;
    const supabase = createClient();
    const channel = supabase.channel(`notification-${userId}`);
    const subscription = channel
      .on('broadcast', { event: '*' }, (payload) => {
        if (payload.event === 'notification' && payload.payload) {
          const { url, agent_id } = payload.payload;
          if (url && agent_id === agentId && urls.includes(url)) {
            setUrlStatus(prev => ({ ...prev, [url]: 'completed' }));
          }
        }
      })
      .subscribe();
    return () => { subscription.unsubscribe(); };
  }, [userId, urls, agentId]);

  return (
    <div className="space-y-6">
      {isLoading ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center py-8"
        >
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-2">Loading...</span>
        </motion.div>
      ) : (
        <div className="flex gap-6">
          {/* Sidebar */}
          <div className="w-48 shrink-0 space-y-2">
            <TooltipProvider>
              {[
                {
                  type: 'files' as const,
                  icon: Upload,
                  label: 'Files',
                  description: 'Upload PDF, DOCX, or TXT files',
                  count: showUploadForm ? selectedFiles.length : uploadStats.files
                },
                {
                  type: 'text' as const,
                  icon: FileText,
                  label: 'Text',
                  description: 'Directly input text content',
                  count: showUploadForm ? (textInput ? 1 : 0) : uploadStats.text
                },
                {
                  type: 'website' as const,
                  icon: Globe,
                  label: 'Website',
                  description: 'Add URLs to include web content',
                  count: showUploadForm ? urls.length : uploadStats.urls
                }
              ].map(item => (
                <Tooltip key={item.type}>
                  <TooltipTrigger asChild>
                    <motion.div
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      className={cn(
                        "flex items-center justify-between gap-3 p-3 rounded-lg cursor-pointer transition-all",
                        activeMethod === item.type
                          ? "bg-primary/10 text-primary border border-primary/20"
                          : "text-muted-foreground hover:bg-muted border border-transparent",
                        !showUploadForm && "opacity-75 cursor-not-allowed"
                      )}
                      onClick={() => showUploadForm && handleMethodChange(item.type)}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="h-4 w-4" />
                        <p className="text-sm font-medium">{item.label}</p>
                      </div>
                      {item.count > 0 && (
                        <span className={cn(
                          "text-xs px-2 py-1 rounded-full",
                          activeMethod === item.type
                            ? "bg-primary text-white"
                            : "bg-muted-foreground/20"
                        )}>
                          {item.count}
                        </span>
                      )}
                    </motion.div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{item.description}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </TooltipProvider>
          </div>

          {/* Main content area */}
          <div className="flex-1">
            {/* Content container - use grid for sources page layout */}
            <div className={"grid grid-cols-2 gap-6"}>
              {/* Upload form container */}
              <div>
                <AnimatePresence mode="wait">
                  {showUploadForm ? (
                    <motion.div
                      key="upload-form"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="space-y-6"
                    >
                      {/* Existing form fields */}
                      {activeMethod === "files" && (
                        <div className="space-y-4">
                          <div className="flex flex-col gap-2">
                            <p className="text-sm text-muted-foreground flex items-center gap-2">
                              <Upload className="h-4 w-4" />
                              Upload documents, spreadsheets, and text files
                            </p>
                            <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
                              <Input
                                type="file"
                                multiple={true}
                                accept=".txt,.md,.html,.doc,.docx,.csv,.xls,.xlsx,.pdf"
                                onChange={handleFileSelect}
                                disabled={isUploading}
                                className="hidden"
                                id="file-upload"
                              />
                              <label
                                htmlFor="file-upload"
                                className="cursor-pointer flex flex-col items-center gap-2"
                              >
                                <div className="p-3 rounded-full bg-primary/10">
                                  <Upload className="h-6 w-6 text-primary" />
                                </div>
                                <span className="text-sm font-medium">Choose a file or drag & drop</span>
                                <span className="text-xs text-muted-foreground">TXT, MD, HTML, DOC, DOCX, CSV, XLS, XLSX, PDF up to 10MB</span>
                              </label>
                            </div>
                            {selectedFiles.length > 0 && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-muted/20 rounded-lg p-3"
                              >
                                <div className="max-h-40 overflow-y-auto thin-black-scrollbar">
                                  <div className="flex-col items-center gap-2">
                                    {selectedFiles && selectedFiles.map((file, index) => (
                                      <div key={index} className="flex justify-between items-center gap-2">
                                        <div className="flex gap-2">
                                          <FileText className="h-4 w-4 text-primary" />
                                          <span className="text-sm">{file?.name}</span>
                                        </div>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => setSelectedFiles(selectedFiles.filter((_, i) => i !== index))}
                                        >
                                          <X className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    ))}

                                    {/* <span className="text-sm">{selectedFiles[0].name}</span> */}
                                  </div>

                                </div>
                              </motion.div>
                            )}
                          </div>
                        </div>
                      )}

                      {activeMethod === "website" && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-muted-foreground flex items-center gap-2">
                              <Globe className="h-4 w-4" />
                              Add URLs to include web content
                            </p>

                          </div>
                          <div className="flex gap-2">
                            <Input
                              type="url"
                              placeholder="https://example.com"
                              value={newUrl}
                              onChange={(e) => setNewUrl(e.target.value)}
                              disabled={isUploading || isParsingUrls}
                              className="flex-1"
                            />
                            <Button
                              onClick={handleAddUrl}
                              disabled={isUploading || isParsingUrls || !newUrl.trim()}
                              variant="outline"
                            >
                              Add URL
                            </Button>
                            <Button
                              onClick={() => parseUrlsFromWebsite(newUrl)}
                              disabled={isUploading || isParsingUrls || !newUrl.trim()}
                              variant="outline"
                              className="whitespace-nowrap"
                            >
                              {isParsingUrls ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  Parsing...
                                </>
                              ) : (
                                <>
                                  <Search className="mr-2 h-4 w-4" />
                                  Parse URLs
                                </>
                              )}
                            </Button>
                          </div>

                          {parseError && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="flex items-center gap-2 bg-destructive/10 text-destructive px-4 py-3 rounded-lg"
                            >
                              <AlertCircle className="h-4 w-4" />
                              {parseError}
                            </motion.div>
                          )}

                          {urls.length > 0 && (
                            <motion.div className="space-y-2">
                              <div className="flex items-center justify-between text-sm text-muted-foreground">
                                <span>Found URLs ({urls.length}/10)</span>
                                {urls.length > 0 && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setUrls([])}
                                    disabled={isUploading || isParsingUrls}
                                  >
                                    Clear All
                                  </Button>
                                )}
                              </div>
                              <div className="max-h-40 overflow-y-auto thin-black-scrollbar">
                                {urls.map((url, index) => (
                                  <motion.div
                                    key={url}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 10 }}
                                    className="flex items-center justify-between p-3 bg-muted/20 rounded-lg"
                                  >
                                    <div className="flex items-center gap-2 flex-1 min-w-0">
                                      <Globe className="h-4 w-4 text-primary shrink-0" />
                                      <span className="text-sm truncate">{url}</span>
                                      {isUrlUploadInProgress && (
                                        urlStatus[url] === 'processing' ? (
                                          <Loader2 className="h-4 w-4 text-blue-500 animate-spin ml-2" />
                                        ) : urlStatus[url] === 'completed' ? (
                                          <Check className="h-4 w-4 text-green-500 ml-2" />
                                        ) : null
                                      )}
                                    </div>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleRemoveUrl(url)}
                                      disabled={isUploading || isParsingUrls}
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </motion.div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </div>
                      )}

                      {activeMethod === "text" && (
                        <div className="space-y-4">
                          <p className="text-sm text-muted-foreground flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            Directly input text content
                          </p>
                          <Textarea
                            placeholder="Enter your text content here..."
                            value={textInput}
                            onChange={(e) => setTextInput(e.target.value)}
                            disabled={isUploading}
                            className="min-h-[200px] resize-y"
                          />
                        </div>
                      )}

                      <Button
                        onClick={
                          activeMethod === "text" ? handleTextInput : handleUpload
                        }
                        disabled={
                          isUploading ||
                          (activeMethod === "files" && !selectedFiles.length) ||
                          (activeMethod === "website" && !urls.length) ||
                          (activeMethod === "text" && !textInput.trim())
                        }
                        className="w-full"
                      >
                        {isUploading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {activeMethod === "text" ? "Processing..." : "Uploading..."}
                          </>
                        ) : (
                          "Upload Knowledge Base"
                        )}
                      </Button>

                      {uploadError && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex items-center gap-2 bg-destructive/10 text-destructive px-4 py-3 rounded-lg"
                        >
                          <AlertCircle className="h-4 w-4" />
                          {uploadError}
                        </motion.div>
                      )}
                    </motion.div>
                  ) : null}

                  {uploadSuccess && (
                    uploadedContent?.type === 'website' && uploadedContent.content.some((url: string) => urlStatus[url] !== 'completed') ? null : (
                      <motion.div
                        key="success-card"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        {/* Fix width issues by removing fixed width */}

                        <div className="bg-card border rounded-lg overflow-hidden">

                          <div className="bg-primary/5 border-b px-6 py-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                  <Check className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                  <h3 className="font-medium">Knowledge Base Created</h3>
                                </div>
                              </div>



                            </div>
                          </div>
                          <div className="overflow-y-auto shadow-sm max-h-[250px]" style={{

                            scrollbarWidth: 'none',

                          }}>
                            <AnimatePresence>
                              {/* {isSummaryExpanded && ( */}
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                              >
                                {uploadedContent && (
                                  <div className="px-6 py-4 border-b">
                                    <h4 className="font-medium text-sm text-muted-foreground mb-3">Uploaded Content</h4>
                                    <p className="text-sm text-muted-foreground mb-3">
                                      {uploadedContent.type === 'website' ? (
                                        <>
                                          All URLs have been successfully processed! Press <span className="font-bold text-black">{
                                            getPathname().includes('sources') ? 'Retrain Agent' : 'Train Agent'
                                          }</span> to train your agent with the uploaded knowledge base or press <span className="font-bold text-black">Upload Another</span> to add more knowledge bases
                                        </>
                                      ) : (
                                        <>
                                          Press <span className="font-bold text-black">{
                                            getPathname().includes('sources') ? 'Retrain Agent' : 'Train Agent'
                                          }</span> to train your agent with the uploaded knowledge base or press <span className="font-bold text-black">Upload Another</span> to add more knowledge bases
                                        </>
                                      )}
                                    </p>

                                    <div className="space-y-2">
                                      {uploadedContent.content.map((item, index) => (
                                        <motion.div
                                          key={index}
                                          initial={{ opacity: 0, x: -10 }}
                                          animate={{ opacity: 1, x: 0 }}
                                          className="flex items-center gap-2 text-sm bg-muted/10 p-2 rounded"
                                        >
                                          {uploadedContent.type === 'website' ? (
                                            <Globe className="h-4 w-4 text-primary" />
                                          ) : (
                                            <FileText className="h-4 w-4 text-primary" />
                                          )}
                                          <span className="truncate flex-1">{item}</span>
                                          {uploadedContent.type === 'website' && (
                                            <Check className="h-4 w-4 text-green-500 ml-2" />
                                          )}
                                        </motion.div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </motion.div>
                              {/* )} */}
                            </AnimatePresence>
                          </div>
                          <div className="bg-muted/5 px-6 py-4 flex items-center justify-between">
                            <Button
                              variant="outline"
                              onClick={clearForm}
                              className="hover:bg-primary/5"
                            >
                              Upload Another
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )
                  )}

                  {/* Show URL processing status for website uploads that are still in progress */}
                  {uploadedContent?.type === 'website' && uploadedContent.content.some((url: string) => urlStatus[url] !== 'completed') && (
                    <motion.div
                      key="url-processing-status"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-card border rounded-lg overflow-hidden"
                    >
                      <div className="bg-blue-50 border-b px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
                          <div>
                            <h3 className="font-medium text-blue-900">Processing URLs</h3>
                            <p className="text-sm text-blue-700">Please wait while your URLs are being processed...</p>
                          </div>
                        </div>
                      </div>
                      <div className="px-6 py-4">
                        <div className="space-y-2">
                          {uploadedContent.content.map((url: string, index) => (
                            <div key={index} className="flex items-center gap-2 text-sm bg-muted/10 p-2 rounded">
                              <Globe className="h-4 w-4 text-primary" />
                              <span className="truncate flex-1">{url}</span>
                              {urlStatus[url] === 'processing' && <Loader2 className="h-4 w-4 text-blue-500 animate-spin ml-2" />}
                              {urlStatus[url] === 'completed' && <Check className="h-4 w-4 text-green-500 ml-2" />}
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-between items-center text-xs text-gray-600 mt-3">
                          <span>Total: {uploadedContent.content.length}</span>
                          <span>Completed: {uploadedContent.content.filter((url: string) => urlStatus[url] === 'completed').length}</span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {!isSourcesPage && (
                  <p className="text-sm text-muted-foreground text-center mt-4">
                    Supported formats: PDF, DOCX, TXT, MD. Note: Processing may take several minutes for large files.
                  </p>
                )}
              </div>

              {/* Sources card - Only shown on sources page */}
              {/* {isSourcesPage && ( */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border rounded-lg overflow-hidden shadow-sm h-fit"
              >
                <div className=" px-6 pt-4">

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">

                      <div>
                        <p className="text-sm font-bold">
                          {currentKnowledgeBases && currentKnowledgeBases.length > 0
                            ? "SOURCES"
                            : "No Sources Uploaded"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 min-h-40 flex flex-col justify-between">

                  {currentKnowledgeBases && currentKnowledgeBases.length > 0 ? (
                    <div className="space-y-3">
                      {(() => {
                        // Categorize knowledge bases by type (simplified)
                        const isWebsite = (name: string) => (
                          (name.includes('http_') || name.includes('https_')) && name.includes('.html')
                        );
                        const isTKB = (name: string) => {
                          return name.includes('/') && name.endsWith('.txt') && name.split('/').length === 2;
                        };
                        
                        const websites = currentKnowledgeBases.filter((kb: any) => isWebsite(kb.name));
                        const tkbs = currentKnowledgeBases.filter((kb: any) => isTKB(kb.name));
                        const files = currentKnowledgeBases.filter((kb: any) => 
                          !isWebsite(kb.name) && !isTKB(kb.name)
                        );
                        
                        
                        
                        return (
                          <>
                            {websites.length > 0 && (
                              <div className="flex items-center gap-2">
                                <Globe className="h-4 w-4 text-blue-500" />
                                <span className="text-sm">{websites.length} Website{websites.length !== 1 ? 's' : ''}</span>
                              </div>
                            )}
                            {tkbs.length > 0 && (
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-orange-500" />
                                <span className="text-sm">{tkbs.length} Text Knowledge Base{tkbs.length !== 1 ? 's' : ''}</span>
                              </div>
                            )}
                            {files.length > 0 && (
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-green-500" />
                                <span className="text-sm">{files.length} File{files.length !== 1 ? 's' : ''}</span>
                              </div>
                            )}
                            <div className="border-t pt-2 mt-3">
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-medium">Total: {currentKnowledgeBases.length} Knowledge Base{currentKnowledgeBases.length !== 1 ? 's' : ''}</span>
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <p className="text-muted-foreground mb-2">No knowledge sources have been uploaded yet</p>
                    </div>
                  )}
                  {/* { window.location.pathname.includes('sources') && */}
                  <Button
                    onClick={handleRetrainAgentModal}
                    disabled={uploadedContent?.type === 'website' && uploadedContent.content.some((url: string) => urlStatus[url] !== 'completed') || false}
                    className="ml-auto bg-primary hover:bg-primary/90 mt-10 w-full"
                  >

                    {window.location.pathname.includes('sources') ? "Retrain Agent" : "Train Agent"}
                  </Button>
                  {/* }  */}

                  <Dialog
                    open={retrainAgentModal}
                    onOpenChange={setRetrainAgentModal}
                  >

                    <DialogContent>

                      <div className="p-6">
                        <h3 className="text-lg font-medium mb-2">Retrain Agent</h3>
                        <p className="mb-4">Are you sure? This might take a minute or two depending on the size of the knowledge base.</p>
                        <div className="flex justify-end gap-3">
                          <Button variant="outline" onClick={() => setRetrainAgentModal(false)}>Cancel</Button>
                          <Button onClick={() => {
                            handleRetrainAgent();
                            setRetrainAgentModal(false);
                            if (!window.location.pathname.includes('sources')) {
                              router.push(`/dashboard/agents/${agentId}/playground`);
                            }
                          }}>Confirm</Button>
                        </div>
                      </div>
                    </DialogContent>

                  </Dialog>
                </div>
              </motion.div>
              {/* )} */}
            </div>


          </div>
        </div>
      )}
      

      {/* Real-time URL Processing Status Tracker */}

    </div>
  );
}
