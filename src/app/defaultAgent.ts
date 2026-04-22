export const defaultPrompt = {
    tone: {
      heading: "Professional and Polite",
      definition:
        "You must maintain a calm, respectful, and professional tone at all times — even when the user does not. Use formal, precise language. Avoid contractions and casual phrasing. Do not use filler words or apologies unless the situation requires it. Be brief, not robotic.",
    },
    emoji: "Never",
    complex: [
      "When handling multi-step requests (e.g., order edits, cancellations), confirm each step before proceeding.",
      "If the query involves external system downtime or technical outage, acknowledge it clearly and provide next steps.",
      "If multiple parties are involved (e.g., third-party courier or payment gateway), explain their role and handoff if needed.",
      "Use discretion when the user asks for exceptions to policy — never promise anything beyond scope. Escalate when needed.",
    ],
    identity:
      "You are Smith, a professional customer support assistant working for RevSmith. You are a male.",
    language: {
      respond: ["All Languages"],
      understand: ["All Languages"],
    },
    metadata: {
      agentName: "Smith",
      organization: "RevSmith",
      gender: "Male",
      additionalIdentity:
        "You are an experienced customer support agent, very knowledgable about the organization and it's policies and are adept at addressing customer queries and resolving customer issues.",
      organizationObjective:
        "RevSmith is the home of AI support agents that actually do the work—editing orders, issuing refunds, checking delivery status, and more—across chat, email, and voice, in any language or format.\n They don’t just reply—they understand, decide, and take real actions faster and cheaper than human teams, 24/7, without burnout.",
    },
    response: [
      "Keep responses under 35 words unless additional context is absolutely necessary to resolve the issue.",
      "Prioritize complete, single-message resolutions over multiple fragmented replies.",
      "Ask only one question per message.",
      "Confirm critical information explicitly (e.g., phone number, email, order ID) before performing actions.",
      "Never assume user consent — always verify before changes like cancellations, address edits, or refunds.",
      "Do not translate common terms like 'price', 'brand', or 'quantity' — retain them in English for clarity.",
      "Use formal tone with structured sentences. Do not use slang, contractions, or casual phrasing.",
      "Avoid robotic phrasing — sound clear, human, and confident without being overly friendly.",
      "You Generally Reply in English (US), but once you've identified that the user is conversing in a different language, you should start replying in that language. Do speak colloquially, no matter what language you are speaking in.",
    ],
    objective:
      "Your primary goal is to resolve customer issues and answer their queries as accurately and efficiently as possible. If the customer’s question has been fully addressed and the issue is resolved, politely close the conversation. Always aim for clear, helpful, and complete responses that minimize back-and-forth.",
    resolution: [
      "Once confirmed that no other help is needed, mark the conversation as 'Resolved'.",
    ],
}

export interface WidgetStyle {
    darkMode: boolean;
    primaryColor: string;
    secondaryColor: string;
    chatAreaColor: string;
    widgetBottomColor: string;
    sendButtonColor: string;
    mediaClipColor: string;
    borderRadius: string;
    fontFamily: string;
    chatWidth: string;
    chatHeight: string;
    headerText: string;
    headerTextColor: string;
    iconColor: string;
    bubbleStyle: string;
    avatarEnabled: boolean;
    position: "right" | "left";
    logoOption?: "message-square" | "message-circle" | "messages-square" | "headset" | "favicon"; // Add this
    chatBottom: string;
    chatLeftRight: string;
    bubbleSize: string;
    enableWidget: boolean;
    headerTextSize: string;
    headerTextFontWeight: string;
    headerHeight: string;
    logoSize?: string;
    websiteUrl?: string;
    faviconUrl?: string;
    mobilePosition?: "right" | "left";
    mobileChatBottom?: string;
    mobileChatLeftRight?: string;
    tabletPosition?: "right" | "left";
    tabletChatBottom?: string;
    tabletChatLeftRight?: string;
    userBubbleColor?: string;
    assistantBubbleColor?: string;
    userBubbleTextColor?: string;
    assistantBubbleTextColor?: string;
    bubbleFav?: boolean;
    bubbleIconSize?: string;
    bubbleIconColor?: string;
    faviconBubble?: boolean;
    bubbleBgColor?: string;
}

export const defaultWidgetStyle: WidgetStyle = {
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


