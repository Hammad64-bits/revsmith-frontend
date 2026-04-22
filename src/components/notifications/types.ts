/**
 * Shared types for notification system
 */

export interface NotificationPayload {
  notificationType: string;
  conversationId: string;
  timeInSeconds: number;
  [key: string]: any;
}

export type PermissionState = 'default' | 'granted' | 'denied';

export interface NotificationContextType {
  isConnected: boolean;
  desktopPermission: PermissionState;
  requestDesktopPermission: () => Promise<boolean>;
  enableDesktopNotifications: boolean;
  setEnableDesktopNotifications: (enabled: boolean) => void;
}

