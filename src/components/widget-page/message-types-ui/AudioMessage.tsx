import React from 'react';
import { MessageTypeComponentProps } from './types';
import { AudioPlayer } from '../audioPlayer';

const AudioMessage: React.FC<MessageTypeComponentProps> = ({ message }) => {
  // Get audio URL from structuredResponse or fallback to media
  const audioUrl = message.structuredResponse?.url || message.media?.fileUrl;

  if (!audioUrl) {
    return (
      <div className="flex items-center gap-2 p-2 bg-white/50 dark:bg-gray-800/50 rounded-lg border">
        <span className="text-sm text-gray-600 dark:text-gray-400">Audio file not available</span>
      </div>
    );
  }

  return (
    <div className="audio-message">
      <AudioPlayer fileUrl={audioUrl} />
    </div>
  );
};

export default AudioMessage;
