import React, { useState } from 'react';
import { MessageTypeComponentProps } from './types';
import { ImageIcon } from 'lucide-react';
import Image from 'next/image';

const ImageMessage: React.FC<MessageTypeComponentProps> = ({ message }) => {
  const [imageError, setImageError] = useState(false);

  // Get image URL from structuredResponse or fallback to media
  const imageUrl = message.structuredResponse?.url || message.media?.fileUrl;
  const imageAlt = message.structuredResponse?.alt || message.media?.fileName || 'Image message';

  // If it's a blob URL (local file), use it directly
  const isLocalFile = imageUrl?.startsWith('blob:');

  if (imageError || !imageUrl) {
    return (
      <div className="flex items-center gap-2 p-2 bg-white/50 dark:bg-gray-800/50 rounded-lg border">
        <ImageIcon className="h-4 w-4 text-gray-500" />
        <span className="text-sm text-gray-600 dark:text-gray-400">Image could not be loaded</span>
      </div>
    );
  }

  return (
    <div className="relative group max-w-[280px]">
      <Image
        src={imageUrl}
        alt={imageAlt}
        width={280}
        height={200}
        className="rounded-lg max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity border"
        onError={() => setImageError(true)}
      />
      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all rounded-lg flex items-center justify-center">
        <ImageIcon className="h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
    </div>
  );
};

export default ImageMessage;
