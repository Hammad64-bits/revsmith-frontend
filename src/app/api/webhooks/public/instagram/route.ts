import { InstagramWebhookMessage } from '@/server-side-logic/interface/intsagram.message.interface';
import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '@/utils/redis.client';
import { inngest } from '@/inngest/client';
import { getMediaIdFromUrl } from '@/utils/utils';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');
  
  if (mode === 'subscribe' && token === process.env.INSTA_VERIFY_TOKEN) {
    console.log('Instagram webhook verified successfully');
    return new NextResponse(challenge);
  } else {
    console.error('Instagram webhook verification failed');
    return new NextResponse('Verification Failed', { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();    
    const response = NextResponse.json({ success: true });

    await processInstagramWebhookAsync(body)
    
    return response;
    
  } catch (error) {
    console.error('Error processing Instagram webhook:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

async function processInstagramWebhookAsync(body: any) {
  
  if (body.object === 'instagram') {
    console.log("instagram webhook body", JSON.stringify(body,null,2));
    for (const entry of body.entry) {
      const instagramAccountId = entry.id;
      for (const messagingEvent of entry.messaging) {   
        await processInstagramMessage(instagramAccountId, messagingEvent);
      }
      
    }
  }
}

async function createOrAppendToCache(instagramAccountId: string, senderId: string, data: InstagramWebhookMessage) {
  const redis = await getRedisClient();
  const cacheKey = `instagram:${instagramAccountId}:${senderId}`;
  const cacheValue = await redis.get(cacheKey);
  const messages = cacheValue ? JSON.parse(cacheValue) : [];
  messages.push(data);
  await redis.set(cacheKey, JSON.stringify(messages));  
}

async function processInstagramMessage(instagramAccountId: string, messagingEvent: any) {
  if(messagingEvent["message"]["is_echo"]){
    return;
  }

  console.log(" messagingEvent Received For Instagram ", JSON.stringify(messagingEvent))
  
  if (messagingEvent.message) {

    const senderId = messagingEvent.sender.id;
    const recipientId = messagingEvent.recipient.id;
    const message = messagingEvent.message;
    const messageId = message.mid;
    const text = message.text || null;
    const timestamp = messagingEvent.timestamp;

        
    let mediaId = null;
    let mimeType = null;
    let messageType = 'text';
    
    if ( message.attachments && message.attachments.length > 0) {
       
      if ( message.attachments[0].type === 'ephemeral' || ! ["share","audio","image"].includes(message.attachments[0].type)){
        return;
      }

      const attachment = message.attachments[0];
      mediaId = attachment.payload.url;
      const contentType = await getMediaIdFromUrl(mediaId);

      console.log("contentType->", contentType);

      if ( ["image","share"].includes(attachment.type) && contentType?.startsWith("image") ) {
        messageType = "image";
        mimeType = "image/jpeg";
      }

      else if ( attachment.type === "audio") {
        messageType = "audio";
      }
      
    }

    const storyReply = message['reply_to']?.['story'];

    if ( storyReply ){
      
      mediaId = storyReply.url;
      const contentType = await getMediaIdFromUrl(mediaId);

      if ( ! contentType?.startsWith("image") ) {
        return;
      }

      mimeType = "image/jpeg";
      messageType = 'image';

    }
    
    try {
      
      const data: InstagramWebhookMessage = {
        instagramAccountId,
        senderId,
        recipientId,
        text,
        messageId,
        mediaId,
        messageType: messageType as any,
        mimeType,
        timestamp
      };

      console.log("data->", JSON.stringify(data,null,2));

      await createOrAppendToCache(instagramAccountId, senderId, data);

      await inngest.send({
        name: 'instagram/message.received',
        data
      });
            
    } catch (error) {
      console.error('Error processing Instagram message:', error);
    }
  }
} 