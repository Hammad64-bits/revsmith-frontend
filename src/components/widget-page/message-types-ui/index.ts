import { MessageTypeComponent } from './types';
import ImageMessage from './ImageMessage';
import AudioMessage from './AudioMessage';
import TableMessage from './TableMessage';

export const messageTypeComponents: Record<string, MessageTypeComponent> = {
  'image': ImageMessage,
  'audio': AudioMessage,
  'table': TableMessage,
};

// Export individual components for direct use if needed
export { ImageMessage, AudioMessage, TableMessage };
