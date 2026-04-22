import { createClient } from "../../../supabase/client";
import { createStoragePath } from "./CreateStoragePath";
import { useEffect, useRef, useState } from "react";
import { Volume2, Play, Pause, Loader2, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

class AudioManager {
  private static instance: AudioManager;
  private currentAudio: HTMLAudioElement | null = null;
  private audioComponents = new Map<HTMLAudioElement, () => void>();

  static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  registerAudio(audio: HTMLAudioElement, setPlayingState: (playing: boolean) => void) {
    this.audioComponents.set(audio, () => setPlayingState(false));
  }

  unregisterAudio(audio: HTMLAudioElement) {
    this.audioComponents.delete(audio);
  }

  pauseAll() {
    const allAudioElements = document.querySelectorAll('audio');
    allAudioElements.forEach(audio => {
      if (!audio.paused) {
        audio.pause();
        // Update React state for paused audio
        const setPlayingState = this.audioComponents.get(audio);
        if (setPlayingState) {
          setPlayingState();
        }
      }
    });
  }

  setCurrentAudio(audio: HTMLAudioElement) {
    this.currentAudio = audio;
  }

  getCurrentAudio(): HTMLAudioElement | null {
    return this.currentAudio;
  }
}

export const AudioPlayer: React.FC<{ fileUrl: string }> = ({ fileUrl }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(false);
    const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [showSpeedMenu, setShowSpeedMenu] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);
    const audioManager = AudioManager.getInstance();
  
    useEffect(() => {
      const downloadAudio = async () => {
        try {
          setIsLoading(true);
          setError(false);
          
          const supabase = createClient();
          
          const { data: { session }, error: authError } = await supabase.auth.getSession();
          
          if (!session) {
            console.error('No authenticated session found');
            setError(true);
            setIsLoading(false);
            return;
          }
  
          const userOrgId = session.user.user_metadata?.organization_id;
          const filePath = createStoragePath(fileUrl, userOrgId);
          
          console.log('Audio download attempt:', {
            originalFileUrl: fileUrl,
            extractedFilePath: filePath,
            userOrgId
          });
          
          const { data, error: downloadError } = await supabase
            .storage
            .from('audio-image')
            .download(filePath);
  
          if (downloadError) {
            console.error('Error downloading audio:', downloadError);
            setError(true);
            setIsLoading(false);
            return;
          }
  
          if (data) {
            const blobUrl = URL.createObjectURL(data);
            setAudioBlobUrl(blobUrl);
            setIsLoading(false);
          }
        } catch (err) {
          console.error('Error downloading audio:', err);
          setError(true);
          setIsLoading(false);
        }
      };
  
      downloadAudio();
  
      return () => {
        if (audioBlobUrl) {
          URL.revokeObjectURL(audioBlobUrl);
        }
      };
    }, [fileUrl]);

    // Register audio with manager for state synchronization
    useEffect(() => {
      const audio = audioRef.current;
      if (audio) {
        audioManager.registerAudio(audio, setIsPlaying);
      }
      
      return () => {
        if (audio) {
          audioManager.unregisterAudio(audio);
        }
      };
    }, [audioBlobUrl, audioManager]);
  
    const togglePlay = () => {
      if (audioRef.current && !error && audioBlobUrl) {
        if (isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
        } else {
          audioManager.pauseAll();
          
          audioRef.current.play().catch(() => {
            setError(true);
          });
          setIsPlaying(true);
          audioManager.setCurrentAudio(audioRef.current);
        }
      }
    };
  
    const handleTimeUpdate = () => {
      if (audioRef.current) {
        setCurrentTime(audioRef.current.currentTime);
      }
    };
  
    const handleLoadedMetadata = () => {
      if (audioRef.current) {
        setDuration(audioRef.current.duration);
      }
    };
  
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    const handlePlaybackRateChange = (rate: number) => {
      if (audioRef.current) {
        audioRef.current.playbackRate = rate;
        setPlaybackRate(rate);
        setShowSpeedMenu(false);
      }
    };

    const speedOptions = [
      { label: "0.5x", value: 0.5 },
      { label: "1x", value: 1 },
      { label: "1.25x", value: 1.25 },
      { label: "1.5x", value: 1.5 },
      { label: "2x", value: 2 }
    ];

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (audioRef.current && duration > 0) {
        const progressBar = e.currentTarget;
        const rect = progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const percentage = clickX / rect.width;
        const newTime = percentage * duration;
        
        audioRef.current.currentTime = newTime;
        setCurrentTime(newTime);
      }
    };
  
    const handleError = () => {
      setError(true);
      setIsLoading(false);
    };
  
    const formatTime = (time: number) => {
      const minutes = Math.floor(time / 60);
      const seconds = Math.floor(time % 60);
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };
  
    if (error) {
      return (
        <div className="flex items-center gap-2 p-2 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <Volume2 className="h-4 w-4 text-red-500" />
          <span className="text-sm text-red-600 dark:text-red-400">Audio could not be loaded</span>
        </div>
      );
    }
  
    return (
      <div className="flex items-center gap-3 p-3 bg-white/50 dark:bg-gray-800/50 rounded-lg border">
        <button
          onClick={togglePlay}
          disabled={isLoading || !audioBlobUrl}
          className="flex-shrink-0 w-10 h-10 bg-primary text-white rounded-full flex items-center justify-center hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
        </button>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Volume2 className="h-3 w-3 text-gray-500" />
            <span className="text-xs text-gray-600 dark:text-gray-400">
              {isLoading ? "Loading audio..." : "Audio Message"}
            </span>
            {playbackRate !== 1 && (
              <span className="text-xs text-primary font-medium">
                {playbackRate}x
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <div 
              className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2 cursor-pointer hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              onClick={handleProgressClick}
            >
              <div 
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
              />
            </div>
            <span className="text-xs text-gray-500 min-w-[45px]">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Speed Control Menu */}
        <Popover open={showSpeedMenu} onOpenChange={setShowSpeedMenu}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-800"
              disabled={isLoading || !audioBlobUrl}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-32 p-1" align="end">
            <div className="space-y-1">
              {speedOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handlePlaybackRateChange(option.value)}
                  className={`w-full text-left px-2 py-1.5 text-xs rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors ${
                    playbackRate === option.value 
                      ? 'bg-primary/10 text-primary font-medium' 
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        
        {audioBlobUrl && (
          <audio
            ref={audioRef}
            src={audioBlobUrl}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleEnded}
            onError={handleError}
            preload="metadata"
          />
        )}
      </div>
    );
  };