import { NextRequest, NextResponse } from "next/server";
import { getMediaIdFromUrl } from "@/utils/utils";
import { MessengerWebhookMessage } from "@/server-side-logic/interface/messenger.message.interface";
import { getRedisClient } from "@/utils/redis.client";
import { inngest } from "@/inngest/client";

const PAGE_ACCESS_TOKEN = process.env.FB_PAGE_ACCESS_TOKEN!;
const VERIFY_TOKEN = process.env.FB_VERIFY_TOKEN!;

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const mode = searchParams.get("hub.mode");
    const token = searchParams.get("hub.verify_token");
    const challenge = searchParams.get("hub.challenge");
  
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      return new NextResponse(challenge, { status: 200 });
    }
  
    return new NextResponse("Forbidden", { status: 403 });
}


async function createOrAppendToCache(recipientId: string, senderId: string, data: MessengerWebhookMessage) {
    const redis = await getRedisClient();
    const cacheKey = `messenger:${recipientId}:${senderId}`;
    const cacheValue = await redis.get(cacheKey);
    const messages = cacheValue ? JSON.parse(cacheValue) : [];
    messages.push(data);
    await redis.set(cacheKey, JSON.stringify(messages));
}

export async function POST(req: NextRequest) {
    const body = await req.json();

    console.log("📥 Received messenger message:", JSON.stringify(body, null, 2));

    if ( body.object != "page" ) {
        return
    }

    for (const entry of body.entry) {
        for (const event of entry.messaging) {
            const senderId = event.sender.id;
            const recipientId = event.recipient.id;
            const message = event.message;
            const messageId = message.mid;
            const text = message.text || null;
            const timestamp = event.timestamp;
                            
            let mediaId = null;
            let mimeType = null;
            let messageType = 'text';
                
            if ( message.attachments && message.attachments.length > 0) {
               
              if ( message.attachments[0].type === 'emephemeral' ){
                continue;
              }
        
              const attachment = message.attachments[0];
              mediaId = attachment.payload.url;
              
              messageType = attachment.type;
              const contentType = await getMediaIdFromUrl(mediaId);
    
              if ( messageType === 'image'){
                mimeType = "image/jpeg";
              }
        
            }
        
            const storyReply = message['reply_to']?.['story'];
        
            if ( storyReply ){
              
              mediaId = storyReply.url;
              const contentType = await getMediaIdFromUrl(mediaId);
        
              if ( contentType === 'image/jpeg' ){
                mimeType = "image/jpeg";
                messageType = 'image';
              }
        
            }
                
            try {
                const data: MessengerWebhookMessage = {
                    senderId,
                    pageId: recipientId,
                    text,
                    messageId,
                    mediaId,
                    messageType: messageType as any,
                    mimeType,
                    timestamp
                };
    
                await createOrAppendToCache(recipientId, senderId, data);
    
                console.log("calling inngest")
    
                await inngest.send({
                    name: 'messenger/message.received',
                    data
                });
    
                console.log("inngest called")
    
                } catch (error) {
                console.error('Error processing messenger message:', error);
            }
        }
    }
    
    return NextResponse.json({ status: "EVENT_RECEIVED" }, { status: 200 });
}

async function sendTextMessage(recipientId: string, message: string) {
    const url = `https://graph.facebook.com/v17.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`;

    const payload = {
        recipient: { id: recipientId },
        message: { text: message },
    };

    await sendMessageToFacebook(url, payload);
}

async function sendImageMessage(recipientId: string, imageUrl: string, text?: string) {
    const url = `https://graph.facebook.com/v17.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`;

    const payload = {
        recipient: { id: recipientId },
        message: {
            attachment: {
                type: "image",
                payload: {
                    url: imageUrl,
                    is_reusable: true
                }
            }
        }
    };

    await sendMessageToFacebook(url, payload);
    
    // Send optional text message after image
    if (text) {
        await sendTextMessage(recipientId, text);
    }
}

async function sendMessageToFacebook(url: string, payload: any) {
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        const data = await res.json();
        console.log("✅ Sent message response:", data);
    } catch (err) {
        console.error("❌ Error sending message:", err);
    }
}