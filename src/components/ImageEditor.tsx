import { useState, useRef, useEffect, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, ZoomIn, ZoomOut, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Slider } from '@/components/ui/slider';
import { useIsMobile } from '@/hooks/use-mobile';
// Add Select UI
import { Select } from '@/components/ui/select';

// Frame system: support multiple frames (future-ready)
const FRAMES = [
  {
    label: 'Peace Campaign',
    srcs: [
      '/frame.png',
      '/Frame.png',
      './frame.png',
      './Frame.png',
      // Future: CDN URLs
      // 'https://cdn.example.com/frames/peace-campaign.png',
    ],
    id: 'peace',
  },
  // Add more frames here in the future
];

// Remove all frame fetching and selection logic from ImageEditor
// Accept selectedFrame as a prop
export const ImageEditor = ({ image, onReset, selectedFrame, showDownloadTop = false }: { image: string, onReset: () => void, selectedFrame: any, showDownloadTop?: boolean }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isFrameLoaded, setIsFrameLoaded] = useState(false);
  const [isFrameError, setIsFrameError] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [lastPosition, setLastPosition] = useState({ x: 0, y: 0 });
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);
  const [frameObj, setFrameObj] = useState<HTMLImageElement | null>(null);
  const isMobile = useIsMobile();
  const [debouncedZoom, setDebouncedZoom] = useState(zoom);
  const [debouncedPosition, setDebouncedPosition] = useState(position);
  const rafRef = useRef<number | null>(null);
  // Move these refs to the top level
  const startDistanceRef = useRef(0);
  const currentZoomRef = useRef(zoom);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedZoom(zoom), 16);
    return () => clearTimeout(handler);
  }, [zoom]);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedPosition(position), 16);
    return () => clearTimeout(handler);
  }, [position]);

  // Load images on component mount
  useEffect(() => {
    setIsFrameError(false);
    setIsFrameLoaded(false);
    setImageObj(null);
    setFrameObj(null);
    // Load profile image
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = image;
    img.onload = () => {
      setImageObj(img);
      setZoom(1);
      setPosition({ x: 0, y: 0 });
    };
    img.onerror = (e) => {
      toast.error('Failed to load your profile image');
    };
    // Load frame image from selectedFrame
    if (selectedFrame && selectedFrame.imageUrl) {
      const frame = new window.Image();
      frame.crossOrigin = 'anonymous';
      frame.src = selectedFrame.imageUrl;
      frame.onload = () => {
        setIsFrameLoaded(true);
        setFrameObj(frame);
      };
      frame.onerror = () => {
        setIsFrameError(true);
      };
    }
  }, [image, selectedFrame]);

  // requestAnimationFrame for canvas drawing
  const drawCanvas = useCallback(() => {
    if (!imageObj || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Use the largest dimension for a square canvas
    const size = Math.max(imageObj.width, imageObj.height);
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = size;
    tempCanvas.height = size;
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.beginPath();
      tempCtx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2, true);
      tempCtx.closePath();
      tempCtx.clip();
      const baseScale = Math.max(size / imageObj.width, size / imageObj.height);
      const finalScale = baseScale * debouncedZoom;
      const scaledWidth = imageObj.width * finalScale;
      const scaledHeight = imageObj.height * finalScale;
      const maxOffset = Math.max(scaledWidth, scaledHeight) / 4;
      const clampedX = Math.max(Math.min(debouncedPosition.x, maxOffset), -maxOffset);
      const clampedY = Math.max(Math.min(debouncedPosition.y, maxOffset), -maxOffset);
      const centerX = size / 2 + clampedX;
      const centerY = size / 2 + clampedY;
      tempCtx.save();
      tempCtx.translate(centerX, centerY);
      tempCtx.drawImage(
        imageObj,
        -scaledWidth / 2,
        -scaledHeight / 2,
        scaledWidth,
        scaledHeight
      );
      tempCtx.restore();
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(tempCanvas, 0, 0);
    }
    if (frameObj) {
      ctx.drawImage(frameObj, 0, 0, size, size);
    }
    // Remove watermark logic
  }, [imageObj, frameObj, debouncedZoom, debouncedPosition]);

  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(drawCanvas);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [drawCanvas]);

  // Touch event handlers for pinch zoom, positioning, and rotation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let touchStartPositions: { x: number, y: number }[] = [];
    let startAngle = 0;
    let currentRotation = 0; // Keep currentRotation for gesture calculation

    const getAngle = (touch1: Touch, touch2: Touch) => {
      return (
        (Math.atan2(
          touch2.clientY - touch1.clientY,
          touch2.clientX - touch1.clientX
        ) * 180) /
        Math.PI
      );
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        // Pinch to zoom and rotate
        startDistanceRef.current = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        currentZoomRef.current = zoom;
        startAngle = getAngle(e.touches[0], e.touches[1]);
        currentRotation = 0; // Reset rotation for pinch gesture
        // Also save the touch positions for panning
        touchStartPositions = [
          { x: e.touches[0].clientX, y: e.touches[0].clientY },
          { x: e.touches[1].clientX, y: e.touches[1].clientY }
        ];
        setIsDragging(true);
        setLastPosition({
          x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          y: (e.touches[0].clientY + e.touches[1].clientY) / 2
        });
      } else if (e.touches.length === 1) {
        // Single touch for panning
        setIsDragging(true);
        setLastPosition({
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        });
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault(); // Prevent scrolling when interacting with canvas
      if (e.touches.length === 2 && isDragging) {
        // Handle pinch zoom
        const currentDistance = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        // Calculate new zoom based on pinch distance change
        const zoomFactor = currentDistance / startDistanceRef.current;
        const newZoom = Math.max(0.5, Math.min(3, currentZoomRef.current * zoomFactor));
        setZoom(newZoom);
        // Also handle pan with two fingers (using midpoint)
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const deltaX = midX - lastPosition.x;
        const deltaY = midY - lastPosition.y;
        setPosition(prev => ({
          x: prev.x + deltaX,
          y: prev.y + deltaY
        }));
        setLastPosition({ x: midX, y: midY });
      } else if (e.touches.length === 1 && isDragging) {
        // Single touch pan
        const deltaX = e.touches[0].clientX - lastPosition.x;
        const deltaY = e.touches[0].clientY - lastPosition.y;
        setPosition(prev => ({
          x: prev.x + deltaX,
          y: prev.y + deltaY
        }));
        setLastPosition({ x: e.touches[0].clientX, y: e.touches[0].clientY });
      }
    };

    const handleTouchEnd = () => {
      setIsDragging(false);
    };

    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd);

    return () => {
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, [zoom, isDragging, lastPosition]); // Removed rotation from dependencies

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    setIsProcessing(true);
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          toast.error('Failed to generate image blob');
          setIsProcessing(false);
          return;
        }
        const link = document.createElement('a');
        link.download = 'framed-profile-picture.png';
        link.href = URL.createObjectURL(blob);
        link.click();
        URL.revokeObjectURL(link.href);
        toast.success('Image downloaded successfully!');
        setIsProcessing(false);
      }, 'image/png');
    } catch (error) {
      console.error('Error downloading image:', error);
      toast.error('Failed to download image');
      setIsProcessing(false);
    }
  };

  // Reset handler
  const handleReset = () => {
    setZoom(1);
    setPosition({ x: 0, y: 0 });
    // Remove rotation
  };

  // Mouse events for desktop users to adjust the image
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setLastPosition({ x: e.clientX, y: e.clientY });
  };

  // In drag handlers, make movement more responsive
  // Mouse move
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const deltaX = e.clientX - lastPosition.x;
    const deltaY = e.clientY - lastPosition.y;
    setPosition(prev => ({
      x: prev.x + deltaX,
      y: prev.y + deltaY
    }));
    setLastPosition({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Remove rotation slider from render
  // const handleRotationChange = (value: number[]) => {
  //   setRotation(value[0]);
  // };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.1, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.1, 0.5));
  };

  const handleZoomChange = (value: number[]) => {
    setZoom(value[0]);
  };

  // Remove rotation from drawCanvas
  // const WATERMARK = '#PeaceCampaign';

  return (
    <Card className="p-4 md:p-6 slide-up w-full">
      <div className="flex flex-col items-center gap-4 md:gap-6">
        {/* Frame selector dropdown */}
        <div className="w-full max-w-xs mb-2">
          <label htmlFor="frame-select" className="block text-sm font-medium mb-1">Frame</label>
          {/* Removed frame selector dropdown */}
        </div>
        <div className="relative max-w-full overflow-hidden">
          <canvas 
            ref={canvasRef}
            className="max-w-full h-auto cursor-move rounded-full"
            style={{ maxHeight: '60vh', touchAction: 'none' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          />
          {isFrameError && (
            <div className="mt-2 text-red-500 text-xs md:text-sm text-center">
              Unable to load frame image. Using fallback circular frame.
            </div>
          )}
        </div>
        
        <div className="w-full max-w-xs">
          <div className="flex items-center justify-between mb-2">
            <Button 
              onClick={handleZoomOut}
              variant="outline"
              size="icon"
              disabled={zoom <= 0.5}
              aria-label="Zoom out"
              className="w-8 h-8 md:w-10 md:h-10"
            >
              <ZoomOut className="h-3 w-3 md:h-4 md:w-4" />
            </Button>
            
            <Slider
              value={[zoom]}
              min={0.5}
              max={3}
              step={0.1}
              onValueChange={handleZoomChange}
              className="mx-2 flex-1"
              aria-label="Zoom slider"
            />
            
            <Button 
              onClick={handleZoomIn}
              variant="outline"
              size="icon"
              disabled={zoom >= 3}
              aria-label="Zoom in"
              className="w-8 h-8 md:w-10 md:h-10"
            >
              <ZoomIn className="h-3 w-3 md:h-4 md:w-4" />
            </Button>
          </div>
          {/* Remove rotation slider from render */}
          {/* <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-gray-500">Rotate</span>
            <Slider
              value={[rotation]}
              min={-180}
              max={180}
              step={1}
              onValueChange={handleRotationChange}
              className="mx-2 flex-1"
              aria-label="Rotation slider"
            />
            <span className="text-xs text-gray-500">{rotation}&deg;</span>
          </div> */}
          <div className="text-xs md:text-sm text-gray-600 text-center">
            {isMobile ? 
              "Pinch to zoom, rotate, and drag to position" : 
              "Drag to position, use slider to zoom/rotate"}
          </div>
        </div>
        {/* Download button at the top if showDownloadTop is true */}
        {showDownloadTop && (
          <Button 
            onClick={handleDownload} 
            disabled={isProcessing || !isFrameLoaded}
            aria-label="Download framed image"
            className="min-w-[120px] min-h-[44px] relative text-sm md:text-base mb-2"
          >
            {isProcessing ? (
              <Loader2 className="w-3 h-3 md:w-4 md:h-4 mr-2 animate-spin" />
            ) : (
              <Download className="w-3 h-3 md:w-4 md:h-4 mr-2" />
            )}
            Download
          </Button>
        )}
        <div className="flex flex-col md:flex-row gap-2 md:gap-4 flex-wrap justify-center w-full">
          {/* Only show Download button here if showDownloadTop is false */}
          {!showDownloadTop && (
            <Button 
              onClick={handleDownload} 
              disabled={isProcessing || !isFrameLoaded}
              aria-label="Download framed image"
              className="min-w-[120px] min-h-[44px] relative text-sm md:text-base"
            >
              {isProcessing ? (
                <Loader2 className="w-3 h-3 md:w-4 md:h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-3 h-3 md:w-4 md:h-4 mr-2" />
              )}
              Download
            </Button>
          )}
          <Button onClick={onReset} variant="outline" aria-label="Upload new image" className="min-w-[120px] min-h-[44px] text-sm md:text-base">
            Upload New Image
          </Button>
          <Button onClick={handleReset} variant="outline" aria-label="Reset image adjustments" className="min-w-[120px] min-h-[44px] text-sm md:text-base">
            Reset
          </Button>
        </div>
        {isProcessing && (
          <div className="flex items-center justify-center mt-2">
            <Loader2 className="w-4 h-4 md:w-6 md:h-6 animate-spin text-primary" />
            <span className="ml-2 text-primary text-sm md:text-base">Processing...</span>
          </div>
        )}
        {!isFrameLoaded && !isFrameError && (
          <div className="text-xs md:text-sm text-gray-500">
            Loading frame image...
          </div>
        )}
      </div>
    </Card>
  );
};
