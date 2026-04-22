import { useState, useRef, useEffect } from 'react';

export interface MediaFile {
  file: File;
  type: 'image' | 'audio';
  preview?: string;
  id: string;
}

interface UseMediaHandlerReturn {
  mediaFiles: MediaFile[];
  isRecording: boolean;
  showMediaOptions: boolean;
  
  setShowMediaOptions: (show: boolean) => void;
  handleFileSelect: (event: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'audio') => void;
  removeMediaFile: (id: string) => void;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  clearMediaFiles: () => void;
  
  imageInputRef: React.RefObject<HTMLInputElement>;
  fileInputRef: React.RefObject<HTMLInputElement>;
  mediaRecorderRef: React.RefObject<MediaRecorder | null>;
  audioChunksRef: React.RefObject<Blob[]>;
}

export const useMediaHandler = (): UseMediaHandlerReturn => {
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [showMediaOptions, setShowMediaOptions] = useState(false);
  
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const blobUrlsRef = useRef<Set<string>>(new Set());

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'audio') => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const newMediaFiles: MediaFile[] = Array.from(files).map(file => {
      const id = Math.random().toString(36).substr(2, 9);
      let preview: string | undefined;

      if (type === 'image' && file.type.startsWith('image/')) {
        preview = URL.createObjectURL(file);
        blobUrlsRef.current.add(preview);
      }

      return {
        file,
        type,
        preview,
        id
      };
    });

    setMediaFiles(prev => [...prev, ...newMediaFiles]);
    setShowMediaOptions(false);
  };

  const removeMediaFile = (id: string) => {
    setMediaFiles(prev => {
      const file = prev.find(f => f.id === id);
      if (file?.preview) {
        // Only revoke if this is a manual removal (not after sending)
        // The cleanup effect will handle revocation on unmount
        URL.revokeObjectURL(file.preview);
        blobUrlsRef.current.delete(file.preview);
      }
      return prev.filter(f => f.id !== id);
    });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/ogg' });
        const audioFile = new File([audioBlob], `voice-message-${Date.now()}.ogg`, { type: 'audio/ogg' });

        const newMediaFile: MediaFile = {
          file: audioFile,
          type: 'audio',
          id: Math.random().toString(36).substr(2, 9)
        };

        setMediaFiles(prev => [...prev, newMediaFile]);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const clearMediaFiles = () => {
    // Don't revoke blob URLs here as they might still be used in messages
    // The cleanup effect will handle revocation when component unmounts
    setMediaFiles([]);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (showMediaOptions && !target.closest('.media-options-dropdown')) {
        setShowMediaOptions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMediaOptions]);

  useEffect(() => {
    return () => {
      blobUrlsRef.current.forEach(url => {
        URL.revokeObjectURL(url);
      });
      
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
    };
  }, []); 

  return {
    mediaFiles,
    isRecording,
    showMediaOptions,
    
    setShowMediaOptions,
    handleFileSelect,
    removeMediaFile,
    startRecording,
    stopRecording,
    clearMediaFiles,
    
    imageInputRef,
    fileInputRef,
    mediaRecorderRef,
    audioChunksRef,
  };
};
