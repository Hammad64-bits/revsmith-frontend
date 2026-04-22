import { ConversationChannel, ConversationStatus } from "@/server-side-logic/models/conversation.repository";
import { MessageType } from "@/server-side-logic/service/fast-api.rest-api.service";
import { NextResponse, NextRequest } from "next/server";
import { conversationService } from "@/server-side-logic/service/conversation.service";
import { WidgetMessage } from "@/server-side-logic/interface/widget.message.interface";


export async function POST(request: NextRequest) {
    const maxAttempts = 3;
    let lastError: any = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const requestData = await request.formData();
            const conversation_id = requestData.get('conversationId') as string;
            const agent_id = requestData.get('agentId') as string;
            const organization_id = requestData.get('organizationId') as string;
            const messageType = requestData.get('messageType') as MessageType;
            const body = requestData.get('body') as string;
            const conversationChannel = requestData.get('conversationChannel') as string;
            const widgetUserId = requestData.get('widgetUserId') as string;
            const metadataString = requestData.get('metadata') as string;
            const metadata = metadataString ? JSON.parse(metadataString) : {};
            const status = requestData.get('status')
            const file = requestData.get('file') as File;

            let conversationStatus = status as ConversationStatus;
            let result;
            const widgetMessage: WidgetMessage = {
                messageType: messageType,
                body: body,
                organizationId: organization_id,
                meidaFile: file
            }

            if (!agent_id || !organization_id || !messageType) {
                return NextResponse.json({ error: "Agent ID, organization ID and message type are required" }, { status: 400 });
            }


            if (messageType == MessageType.TEXT || messageType == MessageType.IMAGE || messageType == MessageType.AUDIO) {


                if (conversationChannel === ConversationChannel.WIDGET) {
                    
                    result = await conversationService.handleWidgetMessage(agent_id, organization_id, widgetMessage, widgetUserId, metadata)

                }
                else if (conversationChannel === ConversationChannel.PLAYGROUND) {
                    
                    result = await conversationService.handlePlaygroundConversations(agent_id, organization_id, widgetMessage, metadata, conversation_id)
                }

            }

            if(result === null) {
                return NextResponse.json({ all: "ok" }, { status: 200 });
            }

                

            return NextResponse.json(result);

        } catch (error: any) {
            lastError = error;
            console.error(`Attempt ${attempt} failed in send message API:`, error);
            
            // If this is not the last attempt, continue to retry
            if (attempt < maxAttempts) {
                console.log(`Retrying... (Attempt ${attempt + 1}/${maxAttempts})`);
                // Optional: Add a small delay between retries
                await new Promise(resolve => setTimeout(resolve, 1000 * attempt)); // Exponential backoff
                continue;
            }
            
            // If all attempts failed, return the error
            console.error("All retry attempts failed");
            return NextResponse.json({ 
                error: lastError?.message || lastError || "Failed to send message after multiple attempts",
                attempts: maxAttempts 
            }, { status: 500 });
        }
    }

    // This should never be reached, but just in case
    return NextResponse.json({ 
        error: lastError?.message || "Failed to send message after multiple attempts",
        attempts: maxAttempts 
    }, { status: 500 });
}

