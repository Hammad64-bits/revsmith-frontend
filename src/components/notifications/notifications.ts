import { createClient } from '../../../supabase/client';

export interface NotificationPayload {
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  duration?: number;
  [key: string]: any;
}


export async function sendUserNotification(userId: string, notification: NotificationPayload) {
  try {
    const supabase = createClient();
    const channel = supabase.channel(`notification-${userId}`);
    
    await channel.send({
      type: 'broadcast',
      event: 'notification',
      payload: notification
    });

    console.log('Notification sent to user:', userId, notification);
    return true;
  } catch (error) {
    console.error('Failed to send notification:', error);
    return false;
  }
}

export async function sendBulkNotification(userIds: string[], notification: NotificationPayload) {
  const results = await Promise.allSettled(
    userIds.map(userId => sendUserNotification(userId, notification))
  );
  
  const successful = results.filter(result => result.status === 'fulfilled' && result.value).length;
  const failed = results.length - successful;
  
  
  return { successful, failed };
}

export function sendSuccessNotification(userId: string, message: string, title?: string) {
  return sendUserNotification(userId, {
    message,
    title: title || 'Success',
    type: 'success',
    duration: 5000
  });
}


export function sendErrorNotification(userId: string, message: string, title?: string) {
  return sendUserNotification(userId, {
    message,
    title: title || 'Error',
    type: 'error',
    duration: 8000 // Errors stay longer
  });
}


export function sendInfoNotification(userId: string, message: string, title?: string) {
  return sendUserNotification(userId, {
    message,
    title: title || 'Information',
    type: 'info',
    duration: 5000
  });
}


export function sendWarningNotification(userId: string, message: string, title?: string) {
  return sendUserNotification(userId, {
    message,
    title: title || 'Warning',
    type: 'warning',
    duration: 6000
  });
}

