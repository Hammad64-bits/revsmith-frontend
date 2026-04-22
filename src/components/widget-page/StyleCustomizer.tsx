import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import {
  MessageSquare,
  MessageCircle,
  MessagesSquare,
  Headset,
  Code,
  Copy,
  Check,
  Smartphone,
  Tablet,
  Star
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { AgentRepository } from '@/client-side-logic/models/agent.repository';
import { WidgetDetailsRepository } from '@/client-side-logic/models/widgetDetails.repository';
import { toast } from 'sonner';
import { useEffect } from 'react';
import { createClient } from '../../../supabase/client';
import { WidgetStyle } from '@/app/defaultAgent';

interface StyleCustomizerProps {
  widgetStyle: WidgetStyle;
  updateWidgetStyle: (updates: Partial<WidgetStyle>) => void;
  params: { id: string };
  organizationId: string;
  
}

const StyleCustomizer = ({ widgetStyle, updateWidgetStyle, params, organizationId }: StyleCustomizerProps) => {
  const fontFamilies = [
    'Inter, sans-serif',
    'Arial, sans-serif',
    'Helvetica, sans-serif',
    'Georgia, serif',
    'Courier New, monospace',
    'Segoe UI, sans-serif',
    'Roboto, sans-serif',
    'Open Sans, sans-serif',
  ];


  const [isSaving, setIsSaving] = useState(false);
  const [agentOrg, setAgentOrg] = useState<any[]>([]);
  const [newWidgetStyle, setNewWidgetStyle] = useState<any>({});
  const [morePositionOptions, setMorePositionOptions] = useState<boolean>(false);
  const [isFetchingFavicon, setIsFetchingFavicon] = useState(false);
  const [faviconError, setFaviconError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const [localKnowledgeBaseId, setLocalKnowledgeBaseId] = useState("");
  const [localOrganizationId, setLocalOrganizationId] = useState("");

  useEffect(() => {
    // Set origin on client side
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }

    const fetchAgentData = async () => {
      const supabase = createClient();
      const { data: agentData, error: agentError } = await supabase.from('agents').select('organization_id').eq('id', params.id).single();
      const { data: knowledgeBaseData, error: knowledgeBaseError } = await supabase.from('knowledge_bases').select('id').eq('agent_id', params.id).single();
      if (agentError) {
        console.error('Error fetching agent data:', agentError);
      }
      if (knowledgeBaseError) {
        console.error('Error fetching knowledge base data:', knowledgeBaseError);
      }
      if (agentData) {
        setLocalOrganizationId(agentData.organization_id);
      }
      if (knowledgeBaseData) {
        setLocalKnowledgeBaseId(knowledgeBaseData.id);
      }
    }
    fetchAgentData();
    getAgentOrg();
  }, []);



  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Code copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy: ', err);
      toast.error('Failed to copy to clipboard');
    }
  };

  const handleBorderRadiusChange = (value: number[]) => {
    updateWidgetStyle({ borderRadius: `${value[0]}rem` });
  };

  const handleWidthChange = (value: number[]) => {
    updateWidgetStyle({ chatWidth: `${value[0]}px` });
  };

  const handleHeightChange = (value: number[]) => {
    updateWidgetStyle({ chatHeight: `${value[0]}px` });
  };

  const handleChatBottomChange = (value: number[]) => {
    updateWidgetStyle({ chatBottom: `${value[0]}px` });
  }

  const handleChatLeftRightChange = (value: number[]) => {
    updateWidgetStyle({ chatLeftRight: `${value[0]}px` });
  }

  const handleBubbleSizeChange = (value: number[]) => {
    updateWidgetStyle({ bubbleSize: `${value[0]}px` });
  }

  const handleHeaderTextSizeChange = (value: number[]) => {
    updateWidgetStyle({ headerTextSize: `${value[0]}px` });
  }

  const handleHeaderTextFontWeightChange = (value: number[]) => {
    updateWidgetStyle({ headerTextFontWeight: `${value[0]}px` });
  }

  const handleHeaderHeightChange = (value: number[]) => {
    updateWidgetStyle({ headerHeight: `${value[0]}px` });
  }

  const handleLogoSizeChange = (value: number[]) => {
    updateWidgetStyle({ logoSize: `${value[0]}px` });
  }

  // Responsive positioning handlers
  const handleBubbleIconSizeChange = (value: number[]) => {
    updateWidgetStyle({ bubbleIconSize: `${value[0]}px` });
  }

  const handleMobileChatBottomChange = (value: number[]) => {
    updateWidgetStyle({ mobileChatBottom: `${value[0]}px` });
  }

  const handleMobileChatLeftRightChange = (value: number[]) => {
    updateWidgetStyle({ mobileChatLeftRight: `${value[0]}px` });
  }

  const handleTabletChatBottomChange = (value: number[]) => {
    updateWidgetStyle({ tabletChatBottom: `${value[0]}px` });
  }

  const handleTabletChatLeftRightChange = (value: number[]) => {
    updateWidgetStyle({ tabletChatLeftRight: `${value[0]}px` });
  }

  const handleFetchFavicon = async (url: string) => {
    if (!url.trim()) {
      updateWidgetStyle({ websiteUrl: '', faviconUrl: '' });
      setFaviconError(null);
      return;
    }

    setIsFetchingFavicon(true);
    setFaviconError(null);

    try {
      // Validate URL format
      let validUrl = url.trim();
      if (!validUrl.startsWith('http://') && !validUrl.startsWith('https://')) {
        validUrl = 'https://' + validUrl;
      }

      new URL(validUrl); // This will throw if URL is invalid

      // Use Google's favicon service to get the favicon
      const domain = new URL(validUrl).hostname;
      const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;

      updateWidgetStyle({
        websiteUrl: validUrl,
        faviconUrl: faviconUrl
      });

      toast.success('Favicon fetched successfully!');
    } catch (error) {
      setFaviconError('Invalid URL or unable to fetch favicon');
      updateWidgetStyle({ websiteUrl: url, faviconUrl: '' });
    } finally {
      setIsFetchingFavicon(false);
    }
  };

  const getAgentOrg = async () => {
    const agentRepository = new AgentRepository();
    const agentOrg = await agentRepository.getAgent(params.id);
    console.log("agentOrg", agentOrg);
    // setAgentOrg(agentOrg);
    return agentOrg;
  }

  const getWidgetDetails = async () => {
    const widgetDetailsRepository = new WidgetDetailsRepository();
    const widgetDetails = await widgetDetailsRepository.getWidgetDetailsByAgentId(params.id);
    console.log('widgetDetails', widgetDetails);
    return widgetDetails;
  }


  const createWidgetDetails = async (orgId: string) => {
    console.log('createWidgetDetails');
    const widgetDetailsRepository = new WidgetDetailsRepository();
    const styles = {
      ui_config: JSON.parse(JSON.stringify(widgetStyle)), // Convert to JSON
      agent_id: params.id,
      organization_id: orgId
    }
    const widgetDetails = await widgetDetailsRepository.createWidgetDetails(styles);
    console.log('widgetDetails', widgetDetails);
    setNewWidgetStyle(widgetDetails);
  }

  const generateScriptEmbed = () => {
    const baseUrl = origin || (typeof window !== 'undefined' ? window.location.origin : '');
    return `<script 
    src="${baseUrl}/api/chatbot/public/widget.js?agent-id=${params.id}"
    data-agent-id="${params.id}"
    data-knowledge-base-id="${params.id}"
    data-organization-id="${organizationId}"
    async
  ></script>`;
  };

  const updateWidgetDetails = async (orgId: string) => {
    console.log('updateWidgetDetails');
    const widgetDetailsRepository = new WidgetDetailsRepository();
    const styles = {
      ui_config: JSON.parse(JSON.stringify(widgetStyle)), // Convert to JSON
      agent_id: params.id,
      organization_id: orgId
    }
    const widgetDetails = await widgetDetailsRepository.updateWidgetDetails(styles);
    console.log('widgetDetails', widgetDetails);
    setNewWidgetStyle(widgetDetails);
  }

  const handleSave = async () => {
    setIsSaving(true);
    console.log('Saving widget style');
    const agentOrg = await getAgentOrg();



    let result;

    if (agentOrg) {
      console.log('agentOrg', agentOrg);
      const widgetDetails = await getWidgetDetails();

      console.log('widgetDetails---->', widgetDetails);

      if (widgetDetails.length === 0) {
        // No record exists, insert a new one
        console.log('found the org id', agentOrg[0].organization_id);
        await createWidgetDetails(agentOrg[0].organization_id); // Fix the function call
      } else {
        // Record exists, update it
        await updateWidgetDetails(agentOrg[0].organization_id);
      }

    }

    setIsSaving(false);
    toast.success('Widget settings saved successfully!');
  };

  return (
    <Card className="max-h-[90vh] overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
      <CardContent className="pt-3">
        <div className="flex sticky top-0 bg-white justify-between items-center mb-2 z-10 py-2 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Customization</h2>
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Code className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Export Your Widget</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="script">
                  <TabsList className="grid w-full grid-cols-1">
                    <TabsTrigger value="script">Script Tag (Recommended)</TabsTrigger>
                  </TabsList>

                  <TabsContent value="script" className="mt-4">
                    <div className="text-sm text-muted-foreground mb-2">
                      Add this script tag to your website to embed the widget.
                    </div>
                    <div className="relative">
                      <Textarea
                        readOnly
                        className="h-32 font-mono text-xs"
                        style={{
                          scrollbarWidth: 'none',
                        }}
                        value={generateScriptEmbed()}
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        className="absolute top-2 right-2 ml-2"
                        onClick={() => copyToClipboard(generateScriptEmbed())}
                      >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                    <div className="mt-4 text-sm">
                      <p className="font-medium">How it works:</p>
                      <ul className="list-disc pl-5 mt-1 space-y-1 text-muted-foreground">
                        <li>The script creates a floating chat button on your site</li>
                        <li>Visitors can click it to open the chat widget</li>
                        <li>All styling options you've set will be applied</li>
                      </ul>
                    </div>
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </div>


        <Tabs defaultValue="basic">
          <TabsList>
            <TabsTrigger value="basic">Basic</TabsTrigger>
            <TabsTrigger value="style">Colors</TabsTrigger>
            <TabsTrigger value="size">Size</TabsTrigger>
            <TabsTrigger value="position">Position</TabsTrigger>
          </TabsList>
          <TabsContent value="basic">
            <div className='space-y-3 pt-3'>
              <div className="flex items-center justify-between mb-3">
                <Label htmlFor="enableWidget">Enable Widget</Label>
                <Switch
                  id="enableWidget"
                  checked={widgetStyle.enableWidget}
                  onCheckedChange={(checked) => updateWidgetStyle({ enableWidget: checked })}
                />
              </div>

              <div className="mb-3">
                <Label htmlFor="headerText">Header Text</Label>
                <Input
                  id="headerText"
                  value={widgetStyle.headerText}
                  onChange={(e) => updateWidgetStyle({ headerText: e.target.value })}
                  className="mt-1.5"
                />
              </div>

              <div className="mb-3">
                <Label htmlFor="websiteUrl">Website URL (for favicon)</Label>
                <div className="space-y-2 mt-1.5">
                  <div className="flex items-center space-x-2">
                    <Input
                      id="websiteUrl"
                      type="url"
                      placeholder="https://example.com"
                      value={widgetStyle.websiteUrl || ''}
                      onChange={(e) => {
                        const url = e.target.value;
                        updateWidgetStyle({ websiteUrl: url });
                        // Auto-fetch favicon after a short delay when user stops typing
                        setTimeout(() => {
                          if (url === widgetStyle.websiteUrl) {
                            handleFetchFavicon(url);
                          }
                        }, 1000);
                      }}
                      onBlur={(e) => handleFetchFavicon(e.target.value)}
                      className="flex-1"
                      disabled={isFetchingFavicon}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleFetchFavicon(widgetStyle.websiteUrl || '')}
                      disabled={isFetchingFavicon || !widgetStyle.websiteUrl?.trim()}
                      className="px-3"
                    >
                      {isFetchingFavicon ? 'Fetching...' : 'Fetch'}
                    </Button>
                  </div>

                  {faviconError && (
                    <p className="text-sm text-red-600">{faviconError}</p>
                  )}

                  {widgetStyle.faviconUrl && (
                    <div className="flex items-center space-x-2 p-2 bg-green-50 rounded-md">
                      <img
                        src={widgetStyle.faviconUrl}
                        alt="Website favicon"
                        className="w-4 h-4"
                        onError={() => setFaviconError('Favicon could not be displayed')}
                      />
                      <span className="text-sm text-green-700">Favicon loaded successfully</span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Enter your website URL to automatically fetch and display your favicon in the chat widget
                </p>
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="avatarEnabled">Show Favicon in Bubble</Label>
                <Switch
                  id="avatarEnabled"
                  checked={widgetStyle.avatarEnabled}
                  onCheckedChange={(checked) => updateWidgetStyle({ avatarEnabled: checked })}
                />
              </div>

              <div className="mt-3">
                <Label htmlFor="logoOption" className="mb-2">Widget Logo</Label>
                <div className="grid grid-cols-5 gap-2 mt-1.5">
                  <Button
                    type="button"
                    variant={widgetStyle.logoOption === "message-square" ? "default" : "outline"}
                    className=" p-0 flex items-center justify-center rounded-full"
                    style={{
                        backgroundColor: widgetStyle.logoOption === "message-square" ? widgetStyle.bubbleBgColor : "gray",
                      height: widgetStyle.bubbleSize,
                      width: widgetStyle.bubbleSize,
                    }}
                    onClick={() => updateWidgetStyle({ logoOption: "message-square" })}
                  >
                    <MessageSquare className="h-5 w-5" color={widgetStyle.bubbleIconColor} />
                  </Button>
                  <Button
                    type="button"
                    variant={widgetStyle.logoOption === "message-circle" ? "default" : "outline"}
                    className=" p-0 flex items-center justify-center rounded-full"
                    style={{
                      backgroundColor: widgetStyle.logoOption === "message-circle" ? widgetStyle.bubbleBgColor : "gray",
                      height: widgetStyle.bubbleSize,
                      width: widgetStyle.bubbleSize,
                    }}
                    onClick={() => updateWidgetStyle({ logoOption: "message-circle" })}
                  >
                    <MessageCircle className="h-5 w-5" color={widgetStyle.bubbleIconColor} />
                  </Button>
                  <Button
                    type="button"
                    variant={widgetStyle.logoOption === "messages-square" ? "default" : "outline"}
                    className=" p-0 flex items-center justify-center rounded-full"
                    style={{
                      backgroundColor: widgetStyle.logoOption === "messages-square" ? widgetStyle.bubbleBgColor : "gray",
                      height: widgetStyle.bubbleSize,
                      width: widgetStyle.bubbleSize,
                    }}
                    onClick={() => updateWidgetStyle({ logoOption: "messages-square" })}
                  >
                    <MessagesSquare className="h-5 w-5" color={widgetStyle.bubbleIconColor} />
                  </Button>
                  <Button
                    type="button"
                    variant={widgetStyle.logoOption === "headset" ? "default" : "outline"}
                    className=" p-0 flex items-center justify-center rounded-full"
                    style={{
                        backgroundColor: widgetStyle.logoOption === "headset" ? widgetStyle.bubbleBgColor : "gray",
                      height: widgetStyle.bubbleSize,
                      width: widgetStyle.bubbleSize,
                    }}
                    onClick={() => updateWidgetStyle({ logoOption: "headset" })}
                  >
                    <Headset className="h-5 w-5" color={widgetStyle.bubbleIconColor} />
                  </Button>
                  
                  {(widgetStyle.faviconUrl && widgetStyle.faviconBubble) && (
                    <Button
                      type="button"
                      variant={widgetStyle.logoOption === "favicon" ? "outline" : "outline"}
                      className={` p-0 flex items-center justify-center rounded-full ${widgetStyle.logoOption === "favicon" ? "bg-white border-2 border-black" : ""}`}
                      style={{
                        backgroundColor: widgetStyle.bubbleBgColor,
                        height: widgetStyle.bubbleSize,
                        width: widgetStyle.bubbleSize,
                      }}
                      onClick={() => updateWidgetStyle({ logoOption: "favicon" })}
                    >
                      <img src={widgetStyle.faviconUrl} alt="Favicon" style={{ width: widgetStyle.bubbleIconSize, height: widgetStyle.bubbleIconSize }} className="rounded-full bg-white/10 " />
                    </Button>
                  )}
                </div>
                
              </div>
              <div className="flex items-center justify-between w-full">
                    <Label htmlFor="avatarEnabled">Show Favicon in Widget Bubble</Label>
                    <Switch
                      id="faviconBubble"
                      checked={widgetStyle.faviconBubble}
                      onCheckedChange={(checked) => updateWidgetStyle({ faviconBubble: checked })}
                    />
                  </div>
              {widgetStyle.faviconUrl && (
                <div>
                  <Label htmlFor="logoSize"> Bubble Fav Icon Size</Label>
                  <div className="flex items-center space-x-2 mt-1.5">
                    <Slider
                      id="bubbleIconSize"
                      min={16}
                      max={48}
                      step={2}
                      value={[parseInt((widgetStyle.bubbleIconSize || '24px').replace('px', ''))]}
                      onValueChange={handleBubbleIconSizeChange}
                      className="flex-1"
                    />
                    <span className="text-sm text-muted-foreground min-w-[50px]">
                      {widgetStyle.bubbleIconSize || '24px'}
                    </span>
                  </div>
                </div>)}
              {widgetStyle.faviconUrl && (
                <div>
                  <Label htmlFor="logoSize">Logo Size</Label>
                  <div className="flex items-center space-x-2 mt-1.5">
                    <Slider
                      id="logoSize"
                      min={16}
                      max={48}
                      step={2}
                      value={[parseInt((widgetStyle.logoSize || '24px').replace('px', ''))]}
                      onValueChange={handleLogoSizeChange}
                      className="flex-1"
                    />
                    <span className="text-sm text-muted-foreground min-w-[50px]">
                      {widgetStyle.logoSize || '24px'}
                    </span>
                  </div>
                </div>)}
              <div>
                <Label htmlFor="bubbleIconColor">Bubble Icon Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.bubbleIconColor }}
                  />
                  <Input
                    id="bubbleIconColor"
                    type="color"
                    value={widgetStyle.bubbleIconColor}
                    onChange={(e) => updateWidgetStyle({ bubbleIconColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.bubbleIconColor}
                    onChange={(e) => updateWidgetStyle({ bubbleIconColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="bubbleBgColor">Bubble Background Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.bubbleBgColor }}
                  />
                  <Input
                    id="bubbleBgColor"
                    type="color"
                    value={widgetStyle.bubbleBgColor}
                    onChange={(e) => updateWidgetStyle({ bubbleBgColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.bubbleBgColor}
                    onChange={(e) => updateWidgetStyle({ bubbleBgColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="bubbleSize">Bubble Size</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <Slider
                    id="bubbleSize"
                    min={10}
                    max={100}
                    step={10}
                    value={[parseInt(widgetStyle.bubbleSize.replace('px', ''))]}
                    onValueChange={handleBubbleSizeChange}
                    className="flex-1"
                  />
                  <span className="text-sm text-muted-foreground min-w-[50px]">
                    {widgetStyle.bubbleSize}
                  </span>
                </div>
              </div>
            </div>

          </TabsContent>
          <TabsContent value="style">
            <div className="space-y-1">

              <div>
                <Label htmlFor="primaryColor">Primary Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.primaryColor }}
                  />
                  <Input
                    id="primaryColor"
                    type="color"
                    value={widgetStyle.primaryColor}
                    onChange={(e) => updateWidgetStyle({ primaryColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.primaryColor}
                    onChange={(e) => updateWidgetStyle({ primaryColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="secondaryColor">Secondary Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.secondaryColor }}
                  />
                  <Input
                    id="secondaryColor"
                    type="color"
                    value={widgetStyle.secondaryColor}
                    onChange={(e) => updateWidgetStyle({ secondaryColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.secondaryColor}
                    onChange={(e) => updateWidgetStyle({ secondaryColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="chatAreaColor">Chat Area Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.chatAreaColor }}
                  />
                  <Input
                    id="chatAreaColor"
                    type="color"
                    value={widgetStyle.chatAreaColor}
                    onChange={(e) => updateWidgetStyle({ chatAreaColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.chatAreaColor}
                    onChange={(e) => updateWidgetStyle({ chatAreaColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="userBubbleTextColor">User Bubble Text Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.userBubbleTextColor }}
                  />
                  <Input
                    id="userBubbleTextColor"
                    type="color"
                    value={widgetStyle.userBubbleTextColor}
                    onChange={(e) => updateWidgetStyle({ userBubbleTextColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.userBubbleTextColor}
                    onChange={(e) => updateWidgetStyle({ userBubbleTextColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="userBubbleColor">User Bubble Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.userBubbleColor }}
                  />
                  <Input
                    id="userBubbleColor"
                    type="color"
                    value={widgetStyle.userBubbleColor}
                    onChange={(e) => updateWidgetStyle({ userBubbleColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.userBubbleColor}
                    onChange={(e) => updateWidgetStyle({ userBubbleColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="assistantBubbleColor">Assistant Bubble Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.assistantBubbleColor }}
                  />
                  <Input
                    id="assistantBubbleColor"
                    type="color"
                    value={widgetStyle.assistantBubbleColor}
                    onChange={(e) => updateWidgetStyle({ assistantBubbleColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.assistantBubbleColor}
                    onChange={(e) => updateWidgetStyle({ assistantBubbleColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="assistantBubbleTextColor">Assistant Bubble Text Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.assistantBubbleTextColor }}
                  />
                  <Input
                    id="assistantBubbleTextColor"
                    type="color"
                    value={widgetStyle.assistantBubbleTextColor}
                    onChange={(e) => updateWidgetStyle({ assistantBubbleTextColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.assistantBubbleTextColor}
                    onChange={(e) => updateWidgetStyle({ assistantBubbleTextColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="widgetBottomColor">Widget Bottom Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.widgetBottomColor }}
                  />
                  <Input
                    id="widgetBottomColor"
                    type="color"
                    value={widgetStyle.widgetBottomColor}
                    onChange={(e) => updateWidgetStyle({ widgetBottomColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.widgetBottomColor}
                    onChange={(e) => updateWidgetStyle({ widgetBottomColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="sendButtonColor">Send Button Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.sendButtonColor }}
                  />
                  <Input
                    id="sendButtonColor"
                    type="color"
                    value={widgetStyle.sendButtonColor}
                    onChange={(e) => updateWidgetStyle({ sendButtonColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.sendButtonColor}
                    onChange={(e) => updateWidgetStyle({ sendButtonColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="mediaClipColor">Media Clip Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.mediaClipColor }}
                  />
                  <Input
                    id="mediaClipColor"
                    type="color"
                    value={widgetStyle.mediaClipColor}
                    onChange={(e) => updateWidgetStyle({ mediaClipColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.mediaClipColor}
                    onChange={(e) => updateWidgetStyle({ mediaClipColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="headerTextColor">Header Text Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.headerTextColor }}
                  />
                  <Input
                    id="headerTextColor"
                    type="color"
                    value={widgetStyle.headerTextColor}
                    onChange={(e) => updateWidgetStyle({ headerTextColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.headerTextColor}
                    onChange={(e) => updateWidgetStyle({ headerTextColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="iconColor">Icon Color</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <div
                    className="w-8 h-8 rounded border"
                    style={{ backgroundColor: widgetStyle.iconColor }}
                  />
                  <Input
                    id="iconColor"
                    type="color"
                    value={widgetStyle.iconColor}
                    onChange={(e) => updateWidgetStyle({ iconColor: e.target.value })}
                    className="w-12 h-8 p-0 overflow-hidden"
                  />
                  <Input
                    value={widgetStyle.iconColor}
                    onChange={(e) => updateWidgetStyle({ iconColor: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="position">
            <div className="space-y-4">
              {/* Desktop Position */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 bg-gray-200 rounded flex items-center justify-center">
                    <div className="w-3 h-2 bg-gray-600 rounded-sm"></div>
                  </div>
                  <Label className="font-medium">Desktop</Label>
                </div>
                <div>
                  <Label htmlFor="position">Widget Position</Label>
                  <Select
                    value={widgetStyle.position}
                    onValueChange={(value: "right" | "left") =>
                      updateWidgetStyle({ position: value })
                    }
                  >
                    <SelectTrigger id="position" className="mt-1.5">
                      <SelectValue placeholder="Select position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="right">Right</SelectItem>
                      <SelectItem value="left">Left</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col space-y-2 mt-1.5">
                  <Button variant="outline" onClick={() => setMorePositionOptions(!morePositionOptions)}>
                    {morePositionOptions ? 'Hide Advanced Options' : 'Show Advanced Options'}
                  </Button>
                  {morePositionOptions && (
                    <div className="flex flex-col space-y-3 mt-3">
                      <div className="flex flex-col">
                        <Label htmlFor="chatBottom">Bottom Distance</Label>
                        <div className="flex items-center space-x-2 mt-1.5">
                          <Slider
                            id="chatBottom"
                            min={10}
                            max={100}
                            step={1}
                            value={[parseInt((widgetStyle.chatBottom || '20px').replace('px', ''))]}
                            onValueChange={handleChatBottomChange}
                            className="flex-1"
                          />
                          <span className="text-sm text-muted-foreground min-w-[50px]">
                            {widgetStyle.chatBottom}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col">
                        <Label htmlFor="chatLeftRight">Side Distance</Label>
                        <div className="flex items-center space-x-2 mt-1.5">
                          <Slider
                            id="chatLeftRight"
                            min={10}
                            max={100}
                            step={1}
                            value={[parseInt((widgetStyle.chatLeftRight || '20px').replace('px', ''))]}
                            onValueChange={handleChatLeftRightChange}
                            className="flex-1"
                          />
                          <span className="text-sm text-muted-foreground min-w-[50px]">
                            {widgetStyle.chatLeftRight}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Tablet Position */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Tablet className="w-5 h-5 text-gray-600" />
                  <Label className="font-medium">Tablet (768px - 1024px)</Label>
                </div>
                <div>
                  <Label htmlFor="tabletPosition">Widget Position</Label>
                  <Select
                    value={widgetStyle.tabletPosition || widgetStyle.position}
                    onValueChange={(value: "right" | "left") =>
                      updateWidgetStyle({ tabletPosition: value })
                    }
                  >
                    <SelectTrigger id="tabletPosition" className="mt-1.5">
                      <SelectValue placeholder="Select position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="right">Right</SelectItem>
                      <SelectItem value="left">Left</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col space-y-3">
                  <div className="flex flex-col">
                    <Label htmlFor="tabletChatBottom">Bottom Distance</Label>
                    <div className="flex items-center space-x-2 mt-1.5">
                      <Slider
                        id="tabletChatBottom"
                        min={10}
                        max={100}
                        step={1}
                        value={[parseInt((widgetStyle.tabletChatBottom || widgetStyle.chatBottom || '20px').replace('px', ''))]}
                        onValueChange={handleTabletChatBottomChange}
                        className="flex-1"
                      />
                      <span className="text-sm text-muted-foreground min-w-[50px]">
                        {widgetStyle.tabletChatBottom || widgetStyle.chatBottom || '20px'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col">
                    <Label htmlFor="tabletChatLeftRight">Side Distance</Label>
                    <div className="flex items-center space-x-2 mt-1.5">
                      <Slider
                        id="tabletChatLeftRight"
                        min={10}
                        max={100}
                        step={1}
                        value={[parseInt((widgetStyle.tabletChatLeftRight || widgetStyle.chatLeftRight || '20px').replace('px', ''))]}
                        onValueChange={handleTabletChatLeftRightChange}
                        className="flex-1"
                      />
                      <span className="text-sm text-muted-foreground min-w-[50px]">
                        {widgetStyle.tabletChatLeftRight || widgetStyle.chatLeftRight || '20px'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Position */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-gray-600" />
                  <Label className="font-medium">Mobile (&lt; 768px)</Label>
                </div>
                <div>
                  <Label htmlFor="mobilePosition">Widget Position</Label>
                  <Select
                    value={widgetStyle.mobilePosition || widgetStyle.position}
                    onValueChange={(value: "right" | "left") =>
                      updateWidgetStyle({ mobilePosition: value })
                    }
                  >
                    <SelectTrigger id="mobilePosition" className="mt-1.5">
                      <SelectValue placeholder="Select position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="right">Right</SelectItem>
                      <SelectItem value="left">Left</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col space-y-3">
                  <div className="flex flex-col">
                    <Label htmlFor="mobileChatBottom">Bottom Distance</Label>
                    <div className="flex items-center space-x-2 mt-1.5">
                      <Slider
                        id="mobileChatBottom"
                        min={10}
                        max={100}
                        step={1}
                        value={[parseInt((widgetStyle.mobileChatBottom || widgetStyle.chatBottom || '20px').replace('px', ''))]}
                        onValueChange={handleMobileChatBottomChange}
                        className="flex-1"
                      />
                      <span className="text-sm text-muted-foreground min-w-[50px]">
                        {widgetStyle.mobileChatBottom || widgetStyle.chatBottom || '20px'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col">
                    <Label htmlFor="mobileChatLeftRight">Side Distance</Label>
                    <div className="flex items-center space-x-2 mt-1.5">
                      <Slider
                        id="mobileChatLeftRight"
                        min={10}
                        max={100}
                        step={1}
                        value={[parseInt((widgetStyle.mobileChatLeftRight || widgetStyle.chatLeftRight || '20px').replace('px', ''))]}
                        onValueChange={handleMobileChatLeftRightChange}
                        className="flex-1"
                      />
                      <span className="text-sm text-muted-foreground min-w-[50px]">
                        {widgetStyle.mobileChatLeftRight || widgetStyle.chatLeftRight || '20px'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tablet Position */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Tablet className="w-5 h-5 text-gray-600" />
                  <Label className="font-medium">Tablet (768px - 1024px)</Label>
                </div>
                <div>
                  <Label htmlFor="tabletPosition">Widget Position</Label>
                  <Select
                    value={widgetStyle.tabletPosition || widgetStyle.position}
                    onValueChange={(value: "right" | "left") =>
                      updateWidgetStyle({ tabletPosition: value })
                    }
                  >
                    <SelectTrigger id="tabletPosition" className="mt-1.5">
                      <SelectValue placeholder="Select position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="right">Right</SelectItem>
                      <SelectItem value="left">Left</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col space-y-3">
                  <div className="flex flex-col">
                    <Label htmlFor="tabletChatBottom">Bottom Distance</Label>
                    <div className="flex items-center space-x-2 mt-1.5">
                      <Slider
                        id="tabletChatBottom"
                        min={10}
                        max={100}
                        step={1}
                        value={[parseInt((widgetStyle.tabletChatBottom || widgetStyle.chatBottom || '20px').replace('px', ''))]}
                        onValueChange={handleTabletChatBottomChange}
                        className="flex-1"
                      />
                      <span className="text-sm text-muted-foreground min-w-[50px]">
                        {widgetStyle.tabletChatBottom || widgetStyle.chatBottom || '20px'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col">
                    <Label htmlFor="tabletChatLeftRight">Side Distance</Label>
                    <div className="flex items-center space-x-2 mt-1.5">
                      <Slider
                        id="tabletChatLeftRight"
                        min={10}
                        max={100}
                        step={1}
                        value={[parseInt((widgetStyle.tabletChatLeftRight || widgetStyle.chatLeftRight || '20px').replace('px', ''))]}
                        onValueChange={handleTabletChatLeftRightChange}
                        className="flex-1"
                      />
                      <span className="text-sm text-muted-foreground min-w-[50px]">
                        {widgetStyle.tabletChatLeftRight || widgetStyle.chatLeftRight || '20px'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Position */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-gray-600" />
                  <Label className="font-medium">Mobile (&lt; 768px)</Label>
                </div>
                <div>
                  <Label htmlFor="mobilePosition">Widget Position</Label>
                  <Select
                    value={widgetStyle.mobilePosition || widgetStyle.position}
                    onValueChange={(value: "right" | "left") =>
                      updateWidgetStyle({ mobilePosition: value })
                    }
                  >
                    <SelectTrigger id="mobilePosition" className="mt-1.5">
                      <SelectValue placeholder="Select position" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="right">Right</SelectItem>
                      <SelectItem value="left">Left</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col space-y-3">
                  <div className="flex flex-col">
                    <Label htmlFor="mobileChatBottom">Bottom Distance</Label>
                    <div className="flex items-center space-x-2 mt-1.5">
                      <Slider
                        id="mobileChatBottom"
                        min={10}
                        max={100}
                        step={1}
                        value={[parseInt((widgetStyle.mobileChatBottom || widgetStyle.chatBottom || '20px').replace('px', ''))]}
                        onValueChange={handleMobileChatBottomChange}
                        className="flex-1"
                      />
                      <span className="text-sm text-muted-foreground min-w-[50px]">
                        {widgetStyle.mobileChatBottom || widgetStyle.chatBottom || '20px'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col">
                    <Label htmlFor="mobileChatLeftRight">Side Distance</Label>
                    <div className="flex items-center space-x-2 mt-1.5">
                      <Slider
                        id="mobileChatLeftRight"
                        min={10}
                        max={100}
                        step={1}
                        value={[parseInt((widgetStyle.mobileChatLeftRight || widgetStyle.chatLeftRight || '20px').replace('px', ''))]}
                        onValueChange={handleMobileChatLeftRightChange}
                        className="flex-1"
                      />
                      <span className="text-sm text-muted-foreground min-w-[50px]">
                        {widgetStyle.mobileChatLeftRight || widgetStyle.chatLeftRight || '20px'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="size">
            <div className="space-y-1">
              <div>
                <Label htmlFor="chatWidth">Widget Width</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <Slider
                    id="chatWidth"
                    min={300}
                    max={800}
                    step={10}
                    value={[parseInt(widgetStyle.chatWidth.replace('px', ''))]}
                    onValueChange={handleWidthChange}
                    className="flex-1"
                  />
                  <span className="text-sm text-muted-foreground min-w-[50px]">
                    {widgetStyle.chatWidth}
                  </span>
                </div>
              </div>
              <div>
                <Label htmlFor="chatHeight">Widget Height</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <Slider
                    id="chatHeight"
                    min={400}
                    max={1000}
                    step={10}
                    value={[parseInt(widgetStyle.chatHeight.replace('px', ''))]}
                    onValueChange={handleHeightChange}
                    className="flex-1"
                  />
                  <span className="text-sm text-muted-foreground min-w-[50px]">
                    {widgetStyle.chatHeight}
                  </span>
                </div>
              </div>

              <div>
                <Label htmlFor="bubbleSize">Header Text Size</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <Slider
                    id="headerTextSize"
                    min={10}
                    max={100}
                    step={1}
                    value={[parseInt(widgetStyle.headerTextSize.replace('px', ''))]}
                    onValueChange={handleHeaderTextSizeChange}
                    className="flex-1"
                  />
                  <span className="text-sm text-muted-foreground min-w-[50px]">
                    {widgetStyle.headerTextSize}
                  </span>
                </div>
              </div>
              {/* <div>
                  <Label htmlFor="headerTextFontWeight">Header Text Font Weight</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <Slider
                    id="headerTextFontWeight"
                    min={100}
                    max={900}
                    step={100}
                      value={[parseInt(widgetStyle.headerTextFontWeight.replace('px', ''))]}
                    onValueChange={handleHeaderTextFontWeightChange}
                    className="flex-1"
                  />
                  <span className="text-sm text-muted-foreground min-w-[50px]">
                    {widgetStyle.headerTextFontWeight}
                  </span>
                </div>
              </div> */}
              <div>
                <Label htmlFor="headerTextFontWeight">Header Height</Label>
                <div className="flex items-center space-x-2 mt-1.5">
                  <Slider
                    id="headerHeight"
                    min={50}
                    max={150}
                    step={1}
                    value={[parseInt(widgetStyle.headerHeight.replace('px', ''))]}
                    onValueChange={handleHeaderHeightChange}
                    className="flex-1"
                  />
                  <span className="text-sm text-muted-foreground min-w-[50px]">
                    {widgetStyle.headerHeight}
                  </span>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>


      </CardContent>
    </Card>
  );
};

export default StyleCustomizer;