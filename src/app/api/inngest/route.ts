import { serve } from "inngest/next";
import { inngest } from "../../../inngest/client";
import { handleWhatsAppMessage, handleInstagramMessage, handleConversationHandover, handleConversationClose, handleConversationFollowUp, handleMessengerMessage, handleConversationAcceptance } from "../../../inngest/function";
import { processConversationQueueByOrganization, offerConversation } from "@/server-side-logic/service/conversation-handoff.service";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    handleWhatsAppMessage,
    handleInstagramMessage,
    handleConversationHandover,
    handleConversationClose,
    handleConversationFollowUp,
    handleMessengerMessage,
    handleConversationAcceptance,
    processConversationQueueByOrganization,
    offerConversation
  ]
});