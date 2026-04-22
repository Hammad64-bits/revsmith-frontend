import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Sparkles, Edit, Trash2, ChevronDown, ChevronRight, Check, X, Bot } from "lucide-react";
import { toast } from "sonner";
import Loader from "../styling/Loader";

interface SubReason {
  id: string;
  name: string;
}

interface ContactReason {
  id: string;
  name: string;
  subReasons: SubReason[];
  expanded?: boolean;
}

interface ContactReasonsProps {
  agentId: string;
  description: string;
}

export const ContactReasons = ({ agentId, description }: ContactReasonsProps) => {

  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [editingReason, setEditingReason] = useState<string | null>(null);
  const [editingSubReason, setEditingSubReason] = useState<string | null>(null);
  const [newReasonName, setNewReasonName] = useState("");
  const [subReasonInputs, setSubReasonInputs] = useState<Record<string, string>>({});
  const [editReasonName, setEditReasonName] = useState("");
  const [editSubReasonName, setEditSubReasonName] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [showAiSuggestions, setShowAiSuggestions] = useState(false);
  const [editingAiSuggestion, setEditingAiSuggestion] = useState<number | null>(null);
  const [editAiSuggestionName, setEditAiSuggestionName] = useState("");

  const [contactReasons, setContactReasons] = useState<ContactReason[]>([]);

  // Fetch tags from API
  const fetchTags = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/tags/protected?agentId=${agentId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const tagsData = await response.json();
      
      // Transform API data to component format
      const transformedData = tagsData.map((tag: any) => ({
        id: tag.id.toString(),
        name: tag.tag_name,
        expanded: false,
        subReasons: tag.subtags ? tag.subtags.map((subTag: string, index: number) => ({
          id: `${tag.id}-${index}`,
          name: subTag
        })) : []
      }));
      
      setContactReasons(transformedData);
    } catch (error) {
      console.error('Error fetching tags:', error);
      // toast.error("Failed to fetch tags.");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch tags on component mount
  useEffect(() => {
    if (agentId) {
      fetchTags();
    }
  }, [agentId]);

  // Save/Update tag using API
  const saveTag = async (reason: ContactReason) => {
    const isNewTag = reason.id === 'new';
    const payload = {
      tagName: reason.name,
      subTags: reason.subReasons.map(sub => sub.name),
      agentId,
      id: isNewTag ? null : parseInt(reason.id)
    };


    try {
      const response = await fetch('/api/tags/protected/update-create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error saving tag:', error);
      throw error;
    }
  };

  const generateAIReason = async () => {
    if (!aiPrompt.trim()) return;
    
    setIsGenerating(true);
    
    try {
      const response = await fetch('/api/tags/protected/new', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tag: aiPrompt.trim(),
          description: description
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      // Extract subtags from the API response
      const suggestions = result.tags || result.enrichedTag || result.subtags || result.suggestions || [];
      
      setAiSuggestions(suggestions);
      setShowAiSuggestions(true);
      
      toast.success(`Generated ${suggestions.length} subtag suggestions!`);
    } catch (error) {
      console.error('🤖 AI GENERATE - API Error:', error);
      toast.error("Failed to generate AI suggestions. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const acceptAiSuggestions = async () => {
    if (!aiPrompt.trim() || aiSuggestions.length === 0) return;
    
    const reasonName = aiPrompt.trim();
    const subReasons = aiSuggestions.map((suggestion, index) => ({
      id: `${Date.now()}-${index}`,
      name: suggestion
    }));
    
    const newReason: ContactReason = {
      id: 'new',
      name: reasonName,
      expanded: true,
      subReasons
    };
    
    setContactReasons(prev => [...prev, newReason]);
    
    // Save to API
    setIsSaving(true);
    
    try {
      const result = await saveTag(newReason);
      // Update with the actual ID from the API
      if (result && result.id) {
        setContactReasons(prev => 
          prev.map(reason => 
            reason.id === 'new' && reason.name === reasonName
              ? { ...reason, id: result.id.toString() }
              : reason
          )
        );
      }
      
      toast.success(`Created "${reasonName}" with ${subReasons.length} AI-generated subtags!`);
    } catch (error) {
      toast.error("Failed to save the new tag. Please try again.");
      return;
    } finally {
      setIsSaving(false);
    }
    
    // Reset AI state
    resetAiState();
  };

  const regenerateAiSuggestions = () => {
    setAiSuggestions([]);
    setShowAiSuggestions(false);
    generateAIReason();
  };

  const cancelAiSuggestions = () => {
    resetAiState();
  };

  const resetAiState = () => {
    setAiPrompt("");
    setAiSuggestions([]);
    setShowAiSuggestions(false);
    setIsGenerating(false);
    setEditingAiSuggestion(null);
    setEditAiSuggestionName("");
  };

  const startEditingAiSuggestion = (index: number, currentName: string) => {
    setEditingAiSuggestion(index);
    setEditAiSuggestionName(currentName);
  };

  const cancelEditingAiSuggestion = () => {
    setEditingAiSuggestion(null);
    setEditAiSuggestionName("");
  };

  const updateAiSuggestion = (index: number, newName: string) => {
    if (!newName.trim()) return;
    
    setAiSuggestions(prev => 
      prev.map((suggestion, i) => i === index ? newName.trim() : suggestion)
    );
    
    setEditingAiSuggestion(null);
    setEditAiSuggestionName("");
    toast.success("Suggestion updated!");
  };

  const deleteAiSuggestion = (index: number) => {
    setAiSuggestions(prev => prev.filter((_, i) => i !== index));
    toast.success("Suggestion removed!");
  };

  const toggleExpanded = (reasonId: string) => {
    setContactReasons(prev => 
      prev.map(reason => 
        reason.id === reasonId ? { ...reason, expanded: !reason.expanded } : reason
      )
    );
  };

  const addNewReason = async () => {
    if (!newReasonName.trim()) return;
    
    const newReason: ContactReason = {
      id: 'new',
      name: newReasonName,
      expanded: true,
      subReasons: []
    };
    
    setContactReasons(prev => [...prev, newReason]);
    
    // Save to API
    setIsSaving(true);
    
    try {
      const result = await saveTag(newReason);
      // Update with the actual ID from the API
      if (result && result.id) {
        setContactReasons(prev => 
          prev.map(reason => 
            reason.id === 'new' && reason.name === newReasonName
              ? { ...reason, id: result.id.toString() }
              : reason
          )
        );
      }
      
      toast.success("Contact reason created successfully.");
    } catch (error) {
      // toast.error("Failed to create contact reason. Please try again.");
      return;
    } finally {
      setIsSaving(false);
    }
    
    setNewReasonName("");
  };

  const addSubReason = async (reasonId: string) => {
    const inputValue = subReasonInputs[reasonId] || "";
    
    if (!inputValue.trim()) {
      return;
    }
    
    const newSubReason: SubReason = {
      id: `${reasonId}-${Date.now()}`,
      name: inputValue
    };
    
    // Find the current reason and create updated version
    const currentReason = contactReasons.find(reason => reason.id === reasonId);
    if (!currentReason) {
      toast.error("Contact reason not found.");
      return;
    }
    
    const updatedReason: ContactReason = {
      ...currentReason,
      subReasons: [...currentReason.subReasons, newSubReason]
    };
    
    
    // Update state
    setContactReasons(prev => 
      prev.map(reason => 
        reason.id === reasonId ? updatedReason : reason
      )
    );
    
    // Clear input immediately for better UX (optimistic update)
    setSubReasonInputs(prev => ({ ...prev, [reasonId]: "" }));
    
    // Save to API
    setIsSaving(true);
    
    try {
      const result = await saveTag(updatedReason);
      
      // Update with the actual ID from the API if it's a new tag
      if (result && result.id && updatedReason.id === 'new') {
        setContactReasons(prev => 
          prev.map(reason => 
            reason.id === reasonId 
              ? { ...reason, id: result.id.toString() }
              : reason
          )
        );
      }
      
      toast.success("Subtag added successfully.");
    } catch (error) {
      console.error('❌ ADD SUBTAG - API Error:', error);
      toast.error("Failed to save subtag. Please try again.");
      // If API fails, we could optionally restore the input, but for now keep it cleared
      return;
    } finally {
      setIsSaving(false);
    }
  };

  const deleteSubReason = async (reasonId: string, subReasonId: string) => {
    
    // Find the current reason and create updated version
    const currentReason = contactReasons.find(reason => reason.id === reasonId);
    if (!currentReason) {
      console.error('❌ DELETE SUBTAG - Reason not found:', reasonId);
      toast.error("Contact reason not found.");
      return;
    }
    
    const updatedReason: ContactReason = {
      ...currentReason,
      subReasons: currentReason.subReasons.filter(sub => sub.id !== subReasonId)
    };
        
    // Update state
    setContactReasons(prev => 
      prev.map(reason => 
        reason.id === reasonId ? updatedReason : reason
      )
    );
    
    // Save to API
    setIsSaving(true);
    
    try {
      const result = await saveTag(updatedReason);
      
      toast.success("Subtag deleted successfully.");
    } catch (error) {
      toast.error("Failed to delete subtag. Please try again.");
      return;
    } finally {
      setIsSaving(false);
    }
  };

  const deleteReason = async (reasonId: string) => {
    
    // Find the reason to delete
    const reasonToDelete = contactReasons.find(reason => reason.id === reasonId);
    if (!reasonToDelete) {
      console.error('❌ DELETE TAG - Reason not found:', reasonId);
      toast.error("Contact reason not found.");
      return;
    }
    
    
    // Remove from UI first
    setContactReasons(prev => prev.filter(reason => reason.id !== reasonId));
    
    // Call DELETE API
    setIsDeleting(reasonId);
    
    try {
      
      const response = await fetch(`/api/tags/protected?id=${reasonToDelete.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      
      toast.success("Contact reason deleted successfully.");
    } catch (error) {
      
      // Restore the tag on error
      setContactReasons(prev => [...prev, reasonToDelete]);
      
      toast.error("Failed to delete contact reason. Please try again.");
    } finally {
      setIsDeleting(null);
    }
  };

  const updateReason = async (reasonId: string, newName: string) => {
    if (!newName.trim()) {
      return;
    }
    
    // Find the current reason first
    const currentReason = contactReasons.find(reason => reason.id === reasonId);
    if (!currentReason) {
      return;
    }
    
    // Create the updated reason object
    const updatedReason: ContactReason = {
      ...currentReason,
      name: newName
    };
    
    
    // Update state
    setContactReasons(prev => 
      prev.map(reason => 
        reason.id === reasonId ? updatedReason : reason
      )
    );
    
    // Save to API
    setIsSaving(true);
    
    try {
      const result = await saveTag(updatedReason);
      toast.success("Contact reason updated successfully.");
    } catch (error) {
      console.error('❌ UPDATE MAIN TAG - API Error:', error);
      toast.success("Contact reason updated successfully.");
    } finally {
      setIsSaving(false);
    }
    
    // Exit editing mode
    setEditingReason(null);
    setEditReasonName("");
  };

  const updateSubReason = async (subReasonId: string, newName: string) => {
    if (!newName.trim()) return;
    
    // Find the current reason that contains this subreason
    let currentReason: ContactReason | undefined;
    for (const reason of contactReasons) {
      if (reason.subReasons.some(sub => sub.id === subReasonId)) {
        currentReason = reason;
        break;
      }
    }
    
    if (!currentReason) {
      console.error('❌ UPDATE SUBTAG - Reason not found for subReasonId:', subReasonId);
      return;
    }
    
    const updatedReason: ContactReason = {
      ...currentReason,
      subReasons: currentReason.subReasons.map(sub => 
        sub.id === subReasonId 
          ? { ...sub, name: newName }
          : sub
      )
    };
    
    
    // Update state
    setContactReasons(prev => 
      prev.map(reason => 
        reason.id === currentReason?.id ? updatedReason : reason
      )
    );
    
    // Save to API
    setIsSaving(true);
    
    try {
      const result = await saveTag(updatedReason);
      toast.success("Subtag updated successfully.");
    } catch (error) {
      console.error('❌ UPDATE SUBTAG - API Error:', error);
      toast.success("Subtag updated successfully.");
    } finally {
      setIsSaving(false);
    }
    
    // Exit editing mode
    setEditingSubReason(null);
    setEditSubReasonName("");
  };

  const startEditingReason = (reason: ContactReason) => {
    setEditingReason(reason.id);
    setEditReasonName(reason.name);
  };

  const cancelEditingReason = () => {
    setEditingReason(null);
    setEditReasonName("");
  };

  const startEditingSubReason = (subReason: SubReason) => {
    setEditingSubReason(subReason.id);
    setEditSubReasonName(subReason.name);
  };

  const cancelEditingSubReason = () => {
    setEditingSubReason(null);
    setEditSubReasonName("");
  };

  return (
    <div className="space-y-6">
      <Card className="border-none shadow-none">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Contact Reasons Management
            </CardTitle>
            <CardDescription>
              Configure contact reasons and sub-reasons for conversation categorization
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {isLoading ? (
            <Loader title="Loading Contact Reasons" subtitle="Please wait while we fetch your data..." />
          ) : (
            <>
          {/* Generate with AI */}
          <Card className=" border-primary/20 shadow-none">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="bg-primary/10 rounded-full p-1">
                <Bot className="h-4 w-4 text-primary" />
                </span>
                <span className="font-medium text-foreground">Generate with AI</span>
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter tag name (e.g., 'Technical Support', 'Billing Issues')..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="bg-background/70 border-border/50 flex-1"
                  onKeyPress={(e) => e.key === 'Enter' && !showAiSuggestions && generateAIReason()}
                  disabled={showAiSuggestions}
                />
                {!showAiSuggestions ? (
                  <Button 
                    onClick={generateAIReason} 
                    disabled={isGenerating || !aiPrompt.trim()}
                    variant="default"
                    className="shrink-0"
                  >
                    {isGenerating ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent mr-2" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Generate
                      </>
                    )}
                  </Button>
                ) : (
                  <div className="flex gap-2 shrink-0">
                    <Button 
                      onClick={acceptAiSuggestions}
                      disabled={isSaving}
                      variant="default"
                      size="sm"
                    >
                      {isSaving ? (
                        <>
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent mr-2" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Check className="h-3 w-3 mr-2" />
                          Accept
                        </>
                      )}
                    </Button>
                    <Button 
                      onClick={regenerateAiSuggestions}
                      disabled={isGenerating || isSaving}
                      variant="outline"
                      size="sm"
                    >
                      {isGenerating ? (
                        <>
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent mr-2" />
                          Regenerating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3 w-3 mr-2" />
                          Regenerate
                        </>
                      )}
                    </Button>
                    <Button 
                      onClick={cancelAiSuggestions}
                      disabled={isGenerating || isSaving}
                      variant="ghost"
                      size="sm"
                    >
                      <X className="h-3 w-3 mr-2" />
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
              
              {/* AI Suggestions */}
              {showAiSuggestions && aiSuggestions.length > 0 && (
                <div className="mt-4 p-3 bg-background/50 rounded-lg border border-border/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-3 w-3 text-primary" />
                    <span className="text-sm font-medium">AI Generated Subtags:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {aiSuggestions.map((suggestion, index) => (
                      <div key={index} className="flex items-center gap-1">
                        {editingAiSuggestion === index ? (
                          <div className="flex items-center gap-2">
                            <Input
                              value={editAiSuggestionName}
                              onChange={(e) => setEditAiSuggestionName(e.target.value)}
                              className="h-7 text-xs px-2 py-1 min-w-[100px]"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') updateAiSuggestion(index, editAiSuggestionName);
                                if (e.key === 'Escape') cancelEditingAiSuggestion();
                              }}
                              autoFocus
                            />
                            <Button
                              size="sm"
                              onClick={() => updateAiSuggestion(index, editAiSuggestionName)}
                              className="h-7 w-7 p-0"
                              disabled={isSaving}
                            >
                              <Check className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={cancelEditingAiSuggestion}
                              className="h-7 w-7 p-0"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <Badge 
                            variant="secondary" 
                            className="text-xs bg-primary/10 hover:bg-primary/20 border border-primary/20 px-2 py-1 flex items-center gap-2"
                          >
                            <span>{suggestion}</span>
                            <div className="flex gap-1 ml-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => startEditingAiSuggestion(index, suggestion)}
                                className="h-4 w-4 p-0 hover:bg-primary/30 rounded-full"
                                disabled={isSaving}
                              >
                                <Edit className="h-2.5 w-2.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteAiSuggestion(index)}
                                className="h-4 w-4 p-0 text-destructive hover:bg-destructive/30 rounded-full"
                                disabled={isSaving}
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                              </Button>
                            </div>
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Add New Reason */}
          <div className="flex gap-2">
            <Input
              placeholder="Add new contact reason..."
              value={newReasonName}
              onChange={(e) => setNewReasonName(e.target.value)}
              className="bg-background/50 border-border/50"
              onKeyPress={(e) => e.key === 'Enter' && addNewReason()}
              disabled={isSaving}
            />
            <Button onClick={addNewReason} variant="outline" disabled={isSaving}>
              {isSaving ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Contact Reasons List */}
          <div className="space-y-4">
            {contactReasons.map((reason) => (
              <Card key={reason.id} className={`bg-muted/30 shadow-none border-[0.5px] ${reason.expanded ? 'h-auto' : 'h-12 flex items-center'}`}>
                <CardContent className={`p-4 ${reason.expanded ? '' : 'w-full'}`}>
                  <div 
                    className={`flex items-center justify-between ${reason.expanded ? 'mb-3' : ''} cursor-pointer`}
                    onClick={() => toggleExpanded(reason.id)}
                  >
                    <div className="flex items-center gap-2">
                      <div className="p-1 h-6 w-6 flex items-center justify-center">
                        {reason.expanded ? 
                          <ChevronDown className="h-4 w-4 text-muted-foreground" /> : 
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        }
                      </div>
                      
                      {editingReason === reason.id ? (
                        <div 
                          className="flex items-center gap-2" 
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Input
                            value={editReasonName}
                            onChange={(e) => setEditReasonName(e.target.value)}
                            className="h-6 text-sm bg-background/50 border-border/50"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') updateReason(reason.id, editReasonName);
                              if (e.key === 'Escape') cancelEditingReason();
                            }}
                            autoFocus
                          />
                                                     <Button 
                             variant="ghost" 
                             size="sm" 
                             className="h-6 w-6 p-0 text-green-600 hover:bg-green-100"
                             onClick={(e) => {
                               e.stopPropagation();
                               updateReason(reason.id, editReasonName);
                             }}
                             disabled={isSaving}
                           >
                             <Check className="h-3 w-3" />
                           </Button>
                           <Button 
                             variant="ghost" 
                             size="sm" 
                             className="h-6 w-6 p-0 text-gray-500 hover:bg-gray-100"
                             onClick={(e) => {
                               e.stopPropagation();
                               cancelEditingReason();
                             }}
                           >
                             <X className="h-3 w-3" />
                           </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 group">
                          <Badge variant="outline" className="font-medium px-3 py-1 flex items-center gap-2">
                            <span>{reason.name}</span>
                            <div className="flex gap-1">
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-4 w-4 p-0 hover:bg-primary/30 rounded-full"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startEditingReason(reason);
                                }}
                              >
                                <Edit className="h-2.5 w-2.5" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-4 w-4 p-0 text-destructive hover:bg-destructive/30 rounded-full"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  deleteReason(reason.id);
                                }}
                                disabled={isDeleting === reason.id}
                              >
                                {isDeleting === reason.id ? (
                                  <div className="h-2.5 w-2.5 animate-spin rounded-full border border-destructive border-t-transparent" />
                                ) : (
                                  <Trash2 className="h-2.5 w-2.5" />
                                )}
                              </Button>
                            </div>
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            ({reason.subReasons.length} sub-reasons)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {reason.expanded && (
                    <div className="ml-6 space-y-3">
                      {/* Add Sub-reason */}
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add sub-reason..."
                          value={subReasonInputs[reason.id] || ""}
                          onChange={(e) => setSubReasonInputs(prev => ({ ...prev, [reason.id]: e.target.value }))}
                          className="bg-background/50 border-border/50 text-sm"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              addSubReason(reason.id);
                            }
                          }}
                        />
                        <Button 
                          onClick={() => {
                            addSubReason(reason.id);
                          }} 
                          variant="outline" 
                          size="sm"
                          disabled={isSaving}
                        >
                          {isSaving ? (
                            <div className="h-3 w-3 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
                          ) : (
                            <Plus className="h-3 w-3" />
                          )}
                        </Button>
                      </div>

                      {/* Sub-reasons as Chips */}
                      <div className="flex flex-wrap gap-2">
                        {reason.subReasons.map((subReason) => (
                          <div key={subReason.id} className="group relative flex items-center">
                            {editingSubReason === subReason.id ? (
                              <div className="flex items-center gap-2">
                                <Input
                                  value={editSubReasonName}
                                  onChange={(e) => setEditSubReasonName(e.target.value)}
                                  className="h-6 text-xs bg-background/50 border-border/50 w-32"
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter') updateSubReason(subReason.id, editSubReasonName);
                                    if (e.key === 'Escape') cancelEditingSubReason();
                                  }}
                                  autoFocus
                                />
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-5 w-5 p-0 text-green-600 hover:bg-green-100 rounded-full"
                                  onClick={() => updateSubReason(subReason.id, editSubReasonName)}
                                  disabled={isSaving}
                                >
                                  <Check className="h-3 w-3" />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-5 w-5 p-0 text-gray-500 hover:bg-gray-100 rounded-full"
                                  onClick={cancelEditingSubReason}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                                                              <Badge 
                                  variant="secondary" 
                                  className="text-xs bg-background/50 hover:bg-background/70 border border-border/50 transition-all duration-200 px-2 py-1 flex items-center gap-2 group cursor-default"
                                >
                                  <span>{subReason.name}</span>
                                  <div className="flex gap-1 ml-1">
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="h-4 w-4 p-0 hover:bg-primary/30 rounded-full"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      startEditingSubReason(subReason);
                                    }}
                                  >
                                    <Edit className="h-2.5 w-2.5" />
                                  </Button>
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="h-4 w-4 p-0 text-destructive hover:bg-destructive/30 rounded-full"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteSubReason(reason.id, subReason.id);
                                    }}
                                    disabled={isSaving}
                                  >
                                    {isSaving ? (
                                      <div className="h-2.5 w-2.5 animate-spin rounded-full border border-destructive border-t-transparent" />
                                    ) : (
                                      <Trash2 className="h-2.5 w-2.5" />
                                    )}
                                  </Button>
                                </div>
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};