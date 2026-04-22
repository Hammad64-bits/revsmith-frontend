import { useState,useRef,useEffect } from "react";
import { FileAudio, Pause, Play, Mic } from "lucide-react";


export const AudioPlayer: React.FC<{ fileUrl: string }> = ({ fileUrl }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [error, setError] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);
  
    // Load audio metadata on mount
    useEffect(() => {
      const audio = audioRef.current;
      if (audio) {
        // Force load the metadata
        audio.load();
  
        // If duration is already available, use it
        if (isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
          setIsLoaded(true);
        }
      }
    }, [fileUrl]);
  
    const togglePlay = () => {
      if (audioRef.current) {
        if (isPlaying) {
          audioRef.current.pause();
        } else {
          audioRef.current.play().catch(() => setError(true));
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
        const audioDuration = audioRef.current.duration;
        if (isFinite(audioDuration)) {
          setDuration(audioDuration);
          setIsLoaded(true);
        }
      }
    };
  
    const handleCanPlay = () => {
      if (audioRef.current && !isLoaded) {
        const audioDuration = audioRef.current.duration;
        if (isFinite(audioDuration)) {
          setDuration(audioDuration);
          setIsLoaded(true);
        }
      }
    };
  
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
  
    const handleError = () => {
      setError(true);
    };
  
    const formatTime = (time: number) => {
      if (!isFinite(time) || isNaN(time)) {
        return "0:00";
      }
      const minutes = Math.floor(time / 60);
      const seconds = Math.floor(time % 60);
      return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };
  
    if (error) {
      return (
        <div className="flex items-center gap-2 p-3 bg-gray-100 dark:bg-gray-800 rounded-xl border max-w-[280px]">
          <FileAudio className="h-5 w-5 text-gray-500" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Voice note unavailable</span>
        </div>
      );
    }
  
    return (
      <div className="flex items-center gap-3 p-3 bg-gray-100 dark:bg-gray-800 rounded-xl border max-w-[280px] min-w-[220px]">
        {/* Play/Pause Button */}
        <button
          onClick={togglePlay}
          className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-colors group"
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 text-primary" />
          ) : (
            <Play className="h-5 w-5 text-primary ml-0.5" />
          )}
        </button>
  
        {/* Waveform and Progress */}
        <div className="flex-1 flex flex-col gap-1">
          {/* Waveform visualization */}
          <div className="flex items-center gap-0.5 h-6">
            {Array.from({ length: 20 }).map((_, i) => {
              const progress = duration > 0 ? (currentTime / duration) * 20 : 0;
              const isActive = i < progress;
              const heights = [8, 12, 16, 10, 14, 18, 8, 12, 16, 14, 10, 18, 12, 8, 16, 14, 10, 12, 18, 8];
              return (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all duration-150 ${isActive ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
                    }`}
                  style={{ height: `${heights[i]}px` }}
                />
              );
            })}
          </div>
  
          {/* Duration */}
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>{formatTime(currentTime)}</span>
            <span>{isLoaded ? formatTime(duration) : "--:--"}</span>
          </div>
        </div>
  
        {/* Voice Note Icon */}
        <div className="flex-shrink-0">
          <Mic className="h-4 w-4 text-gray-400" />
        </div>
  
        {/* Hidden Audio Element */}
        <audio
          ref={audioRef}
          src={fileUrl}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onCanPlay={handleCanPlay}
          onEnded={handleEnded}
          onError={handleError}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          preload="metadata"
        />
      </div>
    );
  };



  