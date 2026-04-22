"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { createClient } from "../../../../../../supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, Trash2, AlertCircle, Globe, FileText, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import KnowledgeBaseForm from "../../chatbot-builder/knowledge-base-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { FileIcon, defaultStyles } from 'react-file-icon';
import Loader from "@/components/styling/Loader";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";


interface KnowledgeBase {
  id: string;
  name: string;
  created_at: string;
  file_size?: number;
  file_type?: string;
  status?: string;
}

interface Agent {
  id: string;
  name: string;
  knowledge_bases: KnowledgeBase[];
}

// Add this function to format website names nicely
const formatWebsiteName = (fileName: string): string => {
  // Check if it's a website file (contains http_ or https_ and ends with .html)
  if ((fileName.includes('http_') || fileName.includes('https_')) && fileName.includes('.html')) {
    // Remove the UUID prefix (everything before the first slash)
    const withoutUUID = fileName.includes('/') ? fileName.split('/').slice(1).join('/') : fileName;

    // Remove the protocol prefix (http_ or https_)
    let cleanName = withoutUUID.replace(/^https?_/, '');

    // Remove the .html extension
    cleanName = cleanName.replace(/\.html$/, '');

    // Split by underscores to rebuild the URL structure
    const parts = cleanName.split('_');

    if (parts.length > 0) {
      // First part is the domain
      const domain = parts[0];

      // Rest are path segments
      const pathSegments = parts.slice(1);

      // Join path segments with forward slashes
      const path = pathSegments.join('/');

      // For special cases like Google Docs with very long IDs, truncate
      if (domain.includes('docs.google.com') && path.length > 50) {
        const pathParts = path.split('/');
        if (pathParts.length > 2) {
          return `${domain}/${pathParts[0]}/${pathParts[1]}/...`;
        }
      }

      return path ? `${domain}/${path}` : domain;
    }

    return cleanName;
  }

  // For uploaded files with format: UUID/hash:filename.extension
  if (fileName.includes('/') && fileName.includes(':')) {
    const parts = fileName.split('/');
    if (parts.length >= 2) {
      const fileWithHash = parts[parts.length - 1]; // Get the last part (hash:filename.extension)
      const colonIndex = fileWithHash.indexOf(':');
      if (colonIndex !== -1) {
        // Extract just the filename after the colon
        return fileWithHash.substring(colonIndex + 1);
      }
    }
  }

  // For other files, return the original name
  return fileName;
};

// Helper to detect URL-based KB names
const isUrlKb = (name: string) => (name.includes('http_') || name.includes('https_')) && name.includes('.html');

// Normalize a full URL into domain/path (matching formatWebsiteName output)
const normalizeUrl = (fullUrl: string): string => {
  try {
    const u = new URL(fullUrl);
    return `${u.host}${u.pathname}`.replace(/\/$/, "");
  } catch {
    return fullUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }
};

// New: Normalize a KB name representing a URL into domain/path WITHOUT truncation and WITHOUT query string
const normalizeKbUrlName = (fileName: string): string => {
  if (!isUrlKb(fileName)) return fileName;

  // Remove the UUID prefix (everything before the first slash)
  const withoutUUID = fileName.includes('/') ? fileName.split('/').slice(1).join('/') : fileName;

  // Remove the protocol prefix (http_ or https_)
  let cleanName = withoutUUID.replace(/^https?_/, '');

  // Remove the .html extension
  cleanName = cleanName.replace(/\.html$/, '');

  // Split by underscores to rebuild the URL structure
  const parts = cleanName.split('_');
  if (parts.length === 0) return cleanName;

  const domain = parts[0];
  const pathSegments = parts.slice(1);
  const path = pathSegments.join('/');

  // Build full then drop query string (anything after '?') and trailing slash
  const full = (path ? `${domain}/${path}` : domain).split('?')[0].replace(/\/$/, '');
  return full;
};

// Add this function to get the appropriate file icon based on extension
const getFileIcon = (fileName: string) => {
  if ((fileName.includes('http_') || fileName.includes('https_')) && fileName.includes('.html')) {
    return (
      <div className="h-6 w-6 text-blue-500">
        <Globe className="h-6 w-6" />
      </div>
    );
  }
  if (fileName.includes('.docx') || fileName.includes('.doc')) {
    return (
      <div className="h-6 w-6 text-blue-500">
        <FileIcon extension="docx" {...defaultStyles.docx} />
      </div>
    );
  }
  if (fileName.includes('.xlsx') || fileName.includes('.xls')) {
    return (
      <div className="h-6 w-6 text-blue-500">
        <FileIcon extension="xlsx" {...defaultStyles.xlsx} />
      </div>
    );
  }
  if (fileName.includes('.pptx') || fileName.includes('.ppt')) {
    return (
      <div className="h-6 w-6 text-blue-500">
        <FileIcon extension="pptx" {...defaultStyles.pptx} />
      </div>
    );
  }
  if (fileName.includes('.csv')) {
    return (
      <div className="h-6 w-6 text-blue-500">
        <FileIcon extension="csv" {...defaultStyles.csv} />
      </div>
    );
  }
  if (fileName.includes('.txt')) {
    return (
      <div className="h-6 w-6 text-blue-500">
        <FileIcon extension="txt" {...defaultStyles.txt} />
      </div>
    );
  }
  if (fileName.includes('.pdf')) {
    return (
      <div className="h-6 w-6 text-blue-500">
        <FileIcon extension="pdf" {...defaultStyles.pdf} />
      </div>
    );
  }
  // Since we're now using UUIDs for names, show a generic file icon
  return (
    <div className="h-6 w-6 text-orange-500">
      <FileText className="h-6 w-6" />
    </div>
  );
};

// Add this function somewhere before your component
const formatRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - date.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  // Check if it's today
  if (date.toDateString() === now.toDateString()) {
    return 'Today';
  }

  // Check if it's yesterday
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }

  // Less than a week
  if (diffDays < 7) {
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  }

  // Less than a month
  if (diffDays < 30) {
    const diffWeeks = Math.floor(diffDays / 7);
    return `${diffWeeks} week${diffWeeks !== 1 ? 's' : ''} ago`;
  }

  // Less than a year
  if (diffDays < 365) {
    const diffMonths = Math.floor(diffDays / 30);
    return `${diffMonths} month${diffMonths !== 1 ? 's' : ''} ago`;
  }

  // More than a year
  const diffYears = Math.floor(diffDays / 365);
  return `${diffYears} year${diffYears !== 1 ? 's' : ''} ago`;
};


export default function SourcesPage() {
  const params = useParams();
  const agentId = params.id as string;
  const [agent, setAgent] = useState<Agent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showKnowledgeBaseForm, setShowKnowledgeBaseForm] = useState(true);
  const [currentKnowledgeBases, setCurrentKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [deletingKnowledgeBaseId, setDeletingKnowledgeBaseId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const [lastUpdateTime, setLastUpdateTime] = useState<number>(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Function to map between form input types and tab values
  const mapInputMethodToTab = (method: string) => {
    switch (method) {
      case "files": return "files";
      case "text": return "text";
      case "website": return "url";
      default: return "all";
    }
  };

  // Function to map tab values to form input types
  const mapTabToInputMethod = (tab: string) => {
    switch (tab) {
      case "files": return "files";
      case "text": return "text";
      case "url": return "website";
      default: return "files";
    }
  };

  const handleUploadSuccess = () => {
    console.log('handleUploadSuccess');
    // Use timestamp instead of boolean toggle to prevent unnecessary refetches
    setLastUpdateTime(Date.now());
  }

  const fetchAgentAndKnowledgeBases = async (forceRefresh = false) => {
    // Only fetch if forced or if we haven't fetched recently
    const now = Date.now();
    const shouldFetch = forceRefresh || now - lastUpdateTime > 5000 || isLoading;

    if (!shouldFetch && agent) return;

    if (forceRefresh || isLoading) {
      setIsLoading(true);
    }

    setError(null);
    try {
      const supabase = createClient();
      const { data: authData } = await supabase.auth.getUser();
      setUserId(authData?.user?.id ?? null);

      // Fetch agent details
      const { data: agentData, error: agentError } = await supabase
        .from("agents")
        .select("*")
        .eq("id", agentId)
        .single();

      if (agentError) throw agentError;

      // Fetch associated knowledge bases (initial fetch includes status)
      const { data: knowledgeBasesData, error: kbError } = await supabase
        .from("knowledge_bases")
        .select(`
          *
        `)
        .eq("agent_id", agentId);

      if (kbError) throw kbError;
      
      setCurrentKnowledgeBases(knowledgeBasesData);

      setAgent({
        ...agentData,
        knowledge_bases: knowledgeBasesData
      });

    } catch (err) {
      console.error("Error fetching data:", err);
      setError("Failed to load agent and knowledge bases");
    } finally {
      setIsLoading(false);
    }
  };

  // Initial load only
  useEffect(() => {
    fetchAgentAndKnowledgeBases(true);
  }, [agentId]);

  // Handle updates more efficiently
  useEffect(() => {
    if (lastUpdateTime > 0) {
      fetchAgentAndKnowledgeBases(true);
    }
  }, [lastUpdateTime]);

  // Subscribe to URL status notifications (no periodic polling)
  useEffect(() => {
    if (!userId) return;
    const urlKbs = (agent?.knowledge_bases || []).filter(kb => isUrlKb(kb.name) && kb.status !== 'completed');
    if (urlKbs.length === 0) return;

    const supabase = createClient();
    const channel = supabase.channel(`notification-${userId}`);

    const subscription = channel
      .on('broadcast', { event: '*' }, (payload: any) => {
        if (payload?.event === 'notification' && payload?.payload) {
          console.log('payload', payload);
          const { url, agent_id, name: payloadName } = payload.payload as { url?: string; agent_id?: string; name?: string };
          if (agent_id !== agentId) return;

          const normalizedFromUrl = url ? normalizeUrl(url) : null;
          const normalizedFromPayloadName = payloadName ? normalizeKbUrlName(payloadName) : null;

          setAgent(prev => prev ? {
            ...prev,
            knowledge_bases: prev.knowledge_bases.map(kb => {
              if (isUrlKb(kb.name)) {
                const kbNormalized = normalizeKbUrlName(kb.name);

                const matchesByName = payloadName ? (kb.name === payloadName || normalizeKbUrlName(payloadName) === kbNormalized) : false;
                const matchesByUrl = normalizedFromUrl ? (kbNormalized === normalizedFromUrl || normalizedFromUrl.startsWith(kbNormalized)) : false;

                if (matchesByName || matchesByUrl) {
                  return { ...kb, status: 'completed' };
                }
              }
              return kb;
            })
          } : prev);

          setCurrentKnowledgeBases(prev => prev.map(kb => {
            if (isUrlKb(kb.name)) {
              const kbNormalized = normalizeKbUrlName(kb.name);

              const matchesByName = payloadName ? (kb.name === payloadName || normalizeKbUrlName(payloadName) === kbNormalized) : false;
              const matchesByUrl = normalizedFromUrl ? (kbNormalized === normalizedFromUrl || normalizedFromUrl.startsWith(kbNormalized)) : false;

              if (matchesByName || matchesByUrl) {
                return { ...kb, status: 'completed' };
              }
            }
            return kb;
          }));
        }
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId, agent?.knowledge_bases?.length, agentId]);

  const handleKnowledgeBaseUploaded = async (knowledgeBaseId: string) => {
    console.log('knowledgeBaseUpload');
    try {
      const supabase = createClient();
      console.log('User: ', await supabase.auth.getUser());

      // Optimistic: add a temporary placeholder to table while fetching
      setAgent(prev => prev ? {
        ...prev,
        knowledge_bases: [
          ...prev.knowledge_bases,
          { id: knowledgeBaseId, name: 'Processing...', created_at: new Date().toISOString(), status: 'processing' } as any,
        ]
      } : prev);
      setCurrentKnowledgeBases(prev => [
        ...prev,
        { id: knowledgeBaseId, name: 'Processing...', created_at: new Date().toISOString(), status: 'processing' } as any,
      ]);

      // Only fetch the new knowledge base instead of all data
      const { data: newKnowledgeBase, error: kbError } = await supabase
        .from("knowledge_bases")
        .select(`
          id,
          name,
          created_at,
          status
        `)
        .eq("id", knowledgeBaseId)
        .single();

      if (kbError) throw kbError;

      // Replace the optimistic row with the fetched one
      setAgent(prev => prev ? {
        ...prev,
        knowledge_bases: prev.knowledge_bases.map(kb => kb.id === knowledgeBaseId ? newKnowledgeBase as any : kb)
      } : null);

      setCurrentKnowledgeBases(prev => prev.map(kb => kb.id === knowledgeBaseId ? newKnowledgeBase as any : kb));
      setShowKnowledgeBaseForm(true);

      // Use timestamp for efficient updates (force refresh)
      setLastUpdateTime(Date.now());
    } catch (err) {
      console.error("Error refreshing knowledge bases:", err);
      setError("Failed to refresh knowledge bases");
    }
  };

  const handleRemoveKnowledgeBase = async (knowledgeBaseId: string, name: string) => {
    setDeleting(true)
    try {
      // Set the ID of the knowledge base being deleted
      setDeletingKnowledgeBaseId(knowledgeBaseId);

      const supabase = createClient();
      console.log('User: ', await supabase.auth.getUser());

      // First remove the relationship from knowledge_bases table
      const { error: relationError } = await supabase
        .from("knowledge_bases")
        .delete()
        .eq("agent_id", agentId)
        .eq("id", knowledgeBaseId);

      if (relationError) throw relationError;

      // Then delete the knowledge base itself
      const { error: kbError } = await supabase
        .from("knowledge_bases")
        .delete()
        .eq("id", knowledgeBaseId);

      if (kbError) throw kbError;

      // Call the delete API endpoint
      const response = await fetch(`/api/knowledge-base/protected/delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: knowledgeBaseId, agent_id: agentId, name: name }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete knowledge base');
      }

      setAgent(prev => prev ? {
        ...prev,
        knowledge_bases: prev.knowledge_bases.filter(kb => kb.id !== knowledgeBaseId)
      } : null);

      setCurrentKnowledgeBases(prev => prev.filter(kb => kb.id !== knowledgeBaseId));

      // After everything is done, reset the deleting state
      setDeletingKnowledgeBaseId(null);

      // No need to call setLastUpdateTime since we're updating state directly

    } catch (err) {
      console.error("Error removing knowledge base:", err);
      setError("Failed to remove knowledge base");
      // Make sure to reset the deleting state on error too
      setDeletingKnowledgeBaseId(null);
    } finally {
      setDeleting(false);
    }
  };

  // Add this handler for when the form input method changes
  const handleInputMethodChange = (method: string) => {
    // Only change tab if not "all"
    if (method !== "all") {
      setActiveTab(mapInputMethodToTab(method));
    }
  };

  if (isLoading) {
    return (
      <Loader title="Loading Knowledge Base" subtitle="Please wait while we fetch your data..." />
    );
  }

  if (error) {
    return (
      <Alert variant="destructive" className="m-4">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="mb-4 md:mb-0">
        <h1 className="text-4xl font-bold text-slate-900 mb-2">
          Knowledge Base
        </h1>
        <p className="text-slate-600 text-lg">
          Add and manage your knowledge base for your AI agent
        </p>
      </div>

      {/* Update the grid to use 2 columns and fix col spans */}
      <div className="w-full">
        <div className="w-full">
          <AnimatePresence>
            {showKnowledgeBaseForm && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-card rounded-lg border p-6"
              >
                <KnowledgeBaseForm
                  onUploadSuccess={handleUploadSuccess}
                  onKnowledgeBaseUploaded={handleKnowledgeBaseUploaded}
                  savedState={null}
                  onStateChange={() => { }}
                  isSourcesPage={true}
                  agentId={agentId}
                  activeInputMethod={mapTabToInputMethod(activeTab)}
                  onInputMethodChange={handleInputMethodChange}
                  currentKnowledgeBaseData={currentKnowledgeBases}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>


      </div>

      <div className="flex-col">
        <div className="flex items-center justify-between mb-4">
          <h6 className="font-bold">Current Knowledge Bases for <span className="text-primary">{agent?.name}</span></h6>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center p-2">Type</TableHead>
                <TableHead className="text-left p-2">Name</TableHead>
                <TableHead className="text-center p-2">Created</TableHead>
                <TableHead className="text-center p-2">Status</TableHead>
                <TableHead className="text-center p-2">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>

              {agent?.knowledge_bases.length === 0 && (
                <TableRow className="bg-gray-100">
                  <TableCell colSpan={5} className="text-center text-gray-500 p-2">
                    <p>No knowledge bases uploaded</p>
                  </TableCell>
                </TableRow>
              )}
              {agent?.knowledge_bases.map((kb) => {
                const isDeleting = deletingKnowledgeBaseId === kb.id;
                const isCompleted = kb.status === 'completed';
                return (
                  <TableRow key={kb.id}>
                    <TableCell className="flex justify-center content-center p-2 w-max-[300px]">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center">{getFileIcon(kb.name)}</div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="w-fit break-words">{kb.name.slice(kb.name.lastIndexOf('.') + 1)}</p>
                          </TooltipContent>
                        </Tooltip>

                      </TooltipProvider>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate p-2 text-left">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span>{formatWebsiteName(kb.name)}</span>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="w-fit break-words">{kb.name}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>

                    <TableCell className="text-center p-2">{formatRelativeTime(kb.created_at)}</TableCell>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <TableCell className="flex justify-center content-center">
                            {kb.status !== 'completed' ? (
                              <div className=" border-orange-500 border-2 rounded-full h-6 bg-orange-100 px-1 flex items-center justify-center">
                                <h3 className="text-xs text-orange-600 ">Processing</h3>
                              </div>
                            ) : (
                              <div className=" border-green-500 border-2 rounded-full h-6 bg-green-100 px-1 flex items-center justify-center">
                                <h3 className="text-xs text-green-600 ">Completed</h3>
                              </div>
                            )}
                          </TableCell>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="max-w-xs break-words">{kb.status === 'completed' ? 'Completed' : 'Processing, may take a while to complete'}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <TableCell className="text-center p-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveKnowledgeBase(kb.id, kb.name)}
                              className="h-8 w-8 rounded-full hover:bg-red-50 hover:text-red-500 transition-colors"
                              disabled={isDeleting || !isCompleted || deleting}
                            >
                              {isDeleting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          </TableCell>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{isDeleting || deleting ? "Deleting..." : (isCompleted ? "Remove knowledge base" : "Deletion disabled until complete")}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}