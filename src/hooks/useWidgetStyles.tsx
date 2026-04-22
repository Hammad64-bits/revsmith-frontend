import { useState, useEffect } from 'react';
import { createClient } from '../../supabase/client';
import { WidgetStyle } from '@/app/defaultAgent';

interface UseWidgetStylesProps {
    isPreview?: boolean;
    widgetStyle?: WidgetStyle;
    agentId: string;
}

interface UseWidgetStylesReturn {
    styles: WidgetStyle;
    isLoadingStyles: boolean; // Add this
}

export const useWidgetStyles = ({
  isPreview,
  widgetStyle,
  agentId,
}: UseWidgetStylesProps): UseWidgetStylesReturn => {
  
  const [isLoadingStyles, setIsLoadingStyles] = useState(!isPreview); // Add this
  
  const [styles, setStyles] = useState<WidgetStyle>(
    isPreview && widgetStyle ? widgetStyle :
    {
      darkMode: false,
      primaryColor: "#000000",
      secondaryColor: "#f3f4f6",
      chatAreaColor: "#ffffff",
      widgetBottomColor: "#f6f5f4",
      sendButtonColor: "#000000",
      mediaClipColor: "#000000",
      borderRadius: "0.5rem",
      fontFamily: "Inter, sans-serif",
      chatWidth: "450px",
      chatHeight: "650px",
      headerText: "Chat Support",
      headerTextColor: "#ffffff",
      iconColor: "#ffffff",
      bubbleStyle: "modern",
      avatarEnabled: true,
      position: "right" as "right" | "left",
      chatBottom: "20px",
      chatLeftRight: "20px",
      logoOption: "message-square" as "message-square" | "message-circle" | "messages-square" | "headset",
      bubbleSize: "50px",
      enableWidget: true,
      headerTextSize: "16px",
      headerTextFontWeight: "500",
      headerHeight: "50px",
      // Logo styling
      logoSize: "24px",
      // Favicon support
      websiteUrl: "",
      faviconUrl: "",
      userBubbleColor: "#000000",
      assistantBubbleColor: "#000000",
      userBubbleTextColor: "#ffffff",
      assistantBubbleTextColor: "#ffffff",
      bubbleBgColor: "#000000",
      bubbleIconColor: "#ffffff",
    }
  
);  

  const fetchChatbotConfig = async () => {
    setIsLoadingStyles(true); // Add this
    const supabase = createClient();
    const { data: widgetAppearance, error: configError } = await supabase.from('widget_details')
      .select('ui_config').eq('agent_id', agentId);
    if (configError) {
      console.error('Error fetching chatbot config:', configError);
    } else if (widgetAppearance && widgetAppearance.length > 0) {

      // Check if ui_config exists and use it directly
      const uiConfig = widgetAppearance[0].ui_config;

      if (uiConfig) {
        setStyles({
          darkMode: uiConfig.darkMode !== undefined ? uiConfig.darkMode : false,
          position: uiConfig.position || 'right',
          chatWidth: uiConfig.chatWidth || '450px',
          chatHeight: uiConfig.chatHeight || '650px',
          fontFamily: uiConfig.fontFamily || 'Inter, sans-serif',
          headerText: uiConfig.headerText || 'Chat Support',
          enableWidget: uiConfig.enableWidget || true,
          logoOption: uiConfig.logoOption || 'message-square',
          bubbleStyle: uiConfig.bubbleStyle || 'modern',
          borderRadius: uiConfig.borderRadius || '0.5rem',
          primaryColor: uiConfig.primaryColor || '#2563eb',
          avatarEnabled: uiConfig.avatarEnabled !== undefined ? uiConfig.avatarEnabled : true,
          secondaryColor: uiConfig.secondaryColor || '#f3f4f6',
          bubbleSize: uiConfig.bubbleSize || '50px',
          chatAreaColor: uiConfig.chatAreaColor || "#ffffff",
          widgetBottomColor: uiConfig.widgetBottomColor || "#ffffff",
          sendButtonColor: uiConfig.sendButtonColor || "#deddda",
          mediaClipColor: uiConfig.mediaClipColor || "#deddda",
          headerTextColor: uiConfig.headerTextColor || "#000000",
          // widgetTextColor: uiConfig.widgetTextColor || "#000000",
          iconColor: uiConfig.iconColor || "#000000",
          chatBottom: uiConfig.chatBottom || "20px",
          chatLeftRight: uiConfig.chatLeftRight || "20px",
          headerHeight: uiConfig.headerHeight || "50px",
          headerTextFontWeight: uiConfig.headerTextFontWeight || "500",
          headerTextSize: uiConfig.headerTextSize || "16px",
          faviconUrl: uiConfig.faviconUrl || "",
          logoSize: uiConfig.logoSize || "50px",
          assistantBubbleColor: uiConfig.assistantBubbleColor || "#000000",
          assistantBubbleTextColor: uiConfig.assistantBubbleTextColor || "#000000",
          userBubbleColor: uiConfig.userBubbleColor || "#000000",
          userBubbleTextColor: uiConfig.userBubbleTextColor || "#000000",
          faviconBubble: uiConfig.faviconBubble || false,
          bubbleIconSize: uiConfig.bubbleIconSize || "50px",
          bubbleBgColor: uiConfig.bubbleBgColor || "#000000",
          bubbleIconColor: uiConfig.bubbleIconColor || "#ffffff",
        });
      }
    }
    setIsLoadingStyles(false); // Add this at the end
  };

  useEffect(() => {
    if(isPreview && widgetStyle){
      setStyles(prev => ({ ...prev, ...widgetStyle }));
      setIsLoadingStyles(false); // Add this
    }else{
      fetchChatbotConfig()
    }
  }, [agentId, widgetStyle]);
  
  return { styles, isLoadingStyles }; // Return loading state
};
