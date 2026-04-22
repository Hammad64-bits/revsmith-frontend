import { useState, useEffect } from "react";
import { createClient } from "../../../supabase/client";
import { createStoragePath } from "./CreateStoragePath";
import { Loader2, ImageIcon, Maximize, Download, X } from "lucide-react";
import Image from "next/image";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// Image Message Component
export const ImageMessage: React.FC<{ fileUrl: string; alt?: string }> = ({ fileUrl, alt = "Image message" }) => {
    const [imageBlobUrl, setImageBlobUrl] = useState<string | null>(null);
    const [imageError, setImageError] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [loadError, setLoadError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  
    // Download image file from Supabase storage
    useEffect(() => {
      const downloadImage = async () => {
        try {
          setIsLoading(true);
          setImageError(false);
          
          const supabase = createClient();
          
          // Check authentication status and get user metadata
          const { data: { session }, error: authError } = await supabase.auth.getSession();
          
          if (!session) {
            console.error('No authenticated session found');
            setImageError(true);
            setIsLoading(false);
            return;
          }
  
          const userOrgId = session.user.user_metadata?.organization_id;
          const filePath = createStoragePath(fileUrl, userOrgId);
          
          console.log('Image download attempt:', {
            originalFileUrl: fileUrl,
            extractedFilePath: filePath,
            userOrgId
          });
          
          // Try to download the file
          const { data, error: downloadError } = await supabase
            .storage
            .from('audio-image')
            .download(filePath);
  
          if (downloadError) {
            console.error('Error downloading image:', downloadError);
            setImageError(true);
            setIsLoading(false);
            return;
          }
  
          if (data) {
            const blobUrl = URL.createObjectURL(data);
            setImageBlobUrl(blobUrl);
            setIsLoading(false);
          }
        } catch (err) {
          console.error('Error downloading image:', err);
          setImageError(true);
          setIsLoading(false);
        }
      };
  
      downloadImage();
  
      // Cleanup blob URL on unmount
      return () => {
        if (imageBlobUrl) {
          URL.revokeObjectURL(imageBlobUrl);
        }
      };
    }, [fileUrl]);

    // Handle download
    const handleDownload = () => {
      if (!imageBlobUrl) return;
      
      const link = document.createElement('a');
      link.href = imageBlobUrl;
      link.download = `image-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const handleZoomIn = () => {
      setZoom(prev => Math.min(prev + 0.25, 3)); // Max 3x zoom
    };
  
    const handleZoomOut = () => {
      setZoom(prev => Math.max(prev - 0.25, 0.5)); // Min 0.5x zoom
    };
  
    const handleResetZoom = () => {
      setZoom(1);
      setPosition({ x: 0, y: 0 });
    };
  
    const handleWheel = (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setZoom(prev => Math.max(0.5, Math.min(3, prev + delta)));
    };
  
    const handleMouseDown = (e: React.MouseEvent) => {
      if (zoom > 1) {
        setIsDragging(true);
        setDragStart({
          x: e.clientX - position.x,
          y: e.clientY - position.y,
        });
      }
    };
  
    const handleMouseMove = (e: React.MouseEvent) => {
      if (isDragging && zoom > 1) {
        setPosition({
          x: e.clientX - dragStart.x,
          y: e.clientY - dragStart.y,
        });
      }
    };
  
    const handleMouseUp = () => {
      console.log("handleMouseUp");
      setIsDragging(false);
    };
  
    // Reset zoom when closing full screen
    const handleCloseFullScreen = () => {
      setIsFullScreen(false);
      setZoom(1);
      setPosition({ x: 0, y: 0 });
    };
  
    if (isLoading) {
      return (
        <div className="flex items-center gap-2 p-2 bg-white/50 dark:bg-gray-800/50 rounded-lg border">
          <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Loading image...</span>
        </div>
      );
    }
  
    if (imageError) {
      return (
        <div className="flex items-center gap-2 p-2 bg-white/50 dark:bg-gray-800/50 rounded-lg border">
          <ImageIcon className="h-4 w-4 text-gray-500" />
          <span className="text-sm text-gray-600 dark:text-gray-400">Image could not be loaded</span>
        </div>
      );
    }
  
    return (
      <>
        <div className="relative group max-w-[280px]">
          {imageBlobUrl && (
            <Image
              src={imageBlobUrl}
              alt={alt}
              width={280}
              height={200}
              className="rounded-lg max-w-full h-auto cursor-pointer hover:opacity-90 transition-opacity border"
              onError={() => setImageError(true)}
              onClick={() => setIsFullScreen(true)}
            />
          )}
          
          {/* Hover buttons on the left */}
          <div className="absolute left-2 top-1/2 -translate-y-1/2 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="sm"
              variant="secondary"
              className="h-8 w-8 p-0 bg-white/90 hover:bg-white shadow-md"
              onClick={() => setIsFullScreen(true)}
              title="View full screen"
            >
              <Maximize className="h-4 w-4 text-gray-700" />
            </Button>
            <Button
              size="sm"
              variant="secondary"
              className="h-8 w-8 p-0 bg-white/90 hover:bg-white shadow-md"
              onClick={handleDownload}
              title="Download image"
            >
              <Download className="h-4 w-4 text-gray-700" />
            </Button>
          </div>
        </div>

        {/* Full-screen dialog */}
       {/* Full-screen dialog */}
      <Dialog open={isFullScreen} onOpenChange={handleCloseFullScreen}>
        <DialogContent className="max-w-[100vw] max-h-[100vh] w-auto h-auto p-0 bg-blur-lg border-none shadow-none">
          <div 
            className="relative w-full h-full flex items-center justify-center p-4 overflow-hidden"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {/* Close button */}
            <button
              onClick={handleCloseFullScreen}
              className="absolute top-3 right-3 z-20 p-2 rounded-full bg-red-200 hover:bg-red-300 transition-colors"
              title="Close"
            >
              <X className="h-6 w-6 text-red-500" />
            </button>
            
            {/* Download button */}
            <button
              onClick={handleDownload}
              className="absolute top-3 right-16 z-20 p-2 rounded-full bg-green-200 hover:bg-green-300 transition-colors"
              title="Download image"
            >
              <Download className="h-6 w-6 text-green-700" />
            </button>

            {/* Zoom controls */}
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-20 flex items-center gap-2 bg-black/50 backdrop-blur-sm rounded-full px-4 py-2">
              <button
                onClick={handleZoomOut}
                disabled={zoom <= 0.5}
                className="p-2 rounded-full bg-white/20 hover:bg-white/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Zoom out"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.35-4.35"/>
                  <line x1="8" y1="11" x2="14" y2="11"/>
                </svg>
              </button>
              
              <span className="text-white font-medium min-w-[3rem] text-center">
                {Math.round(zoom * 100)}%
              </span>
              
              <button
                onClick={handleZoomIn}
                disabled={zoom >= 3}
                className="p-2 rounded-full bg-white/20 hover:bg-white/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title="Zoom in"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.35-4.35"/>
                  <line x1="11" y1="8" x2="11" y2="14"/>
                  <line x1="8" y1="11" x2="14" y2="11"/>
                </svg>
              </button>
              
              <button
                onClick={handleResetZoom}
                className="ml-2 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                title="Reset zoom"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
                  <path d="M21 3v5h-5"/>
                  <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
                  <path d="M8 16H3v5"/>
                </svg>
              </button>
            </div>

            {imageBlobUrl && (
              <img
                src={imageBlobUrl}
                alt={alt}
                className="max-w-full max-h-[90vh] w-auto h-auto object-contain transition-transform"
                style={{
                  transform: `scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px)`,
                  cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
                }}
                draggable={false}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
      </>
    );
  };