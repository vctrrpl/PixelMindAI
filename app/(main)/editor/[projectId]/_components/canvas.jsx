'use client';

import { useCanvas } from '@/context/context';
import { api } from '@/convex/_generated/api';
import { useConvexMutation } from '@/hooks/use-convex-query';
import { Canvas, FabricImage } from 'fabric';
import { Loader2, Download, RotateCcw, Film } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';

const CanvasEditor = ({ project }) => {
  const [isLoading, setIsLoading] = useState(false);

  const canvasRef = useRef();
  const containerRef = useRef();
  const canvasInstanceRef = useRef(null); // Track canvas instance for cleanup

  const {
    canvasEditor,
    setCanvasEditor,
    activeTool,
    onToolChange,
    videoPreview,
    setVideoPreview,
  } = useCanvas();

  const { mutate: updateProject } = useConvexMutation(
    api.projects.updateProject,
  );

  const handleVideoDownload = () => {
    if (!videoPreview) return;
    const link = document.createElement('a');
    link.href = videoPreview;
    link.download = `pixelmind-video-${Date.now()}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleVideoDismiss = () => {
    setVideoPreview(null);
  };

  // 1. Calculate scale to fit canvas within container
  const calculateViewportScale = useCallback(() => {
    if (!containerRef.current || !project) return 1;

    const container = containerRef.current;
    const containerWidth = container.clientWidth - 40; // 40px padding
    const containerHeight = container.clientHeight - 40;

    const scaleX = containerWidth / project.width;
    const scaleY = containerHeight / project.height;

    // Use the smaller scale to fit the canvas within the container
    // Cap at 1 to prevent upscaling beyond original size
    return Math.min(scaleX, scaleY, 1);
  }, [project]);

  // 2. Initialize canvas when project or container changes
  useEffect(() => {
    if (!canvasRef.current || !project) return;

    // If canvas already exists, don't reinitialize
    if (canvasInstanceRef.current) return;

    // Abort flag to handle React Strict Mode cleanup during async operations
    let isAborted = false;

    const initializeCanvas = async () => {
      setIsLoading(true);

      const viewportScale = calculateViewportScale();

      const canvas = new Canvas(canvasRef.current, {
        width: project.width, // Logical canvas width (design dimensions)
        height: project.height, // Logical canvas height (design dimensions)
        scale: viewportScale, // Initial scale to fit the canvas within the container
        backgroundColor: '#ffffff', // Default white background

        preserveObjectStacking: true, // Maintain object layer objects
        moveCursor: 'move', // Cursor when moving objects
        defaultCursor: 'default', // Default cursor

        allowTouchScrolling: false, // Disable touch scrolling (prevents conflicts)
        renderOnAddRemove: true, // Auto-render when objects are added/removed
        skipTargetFind: false, // Allow object targeting for interactions
      });

      // Store in ref immediately for cleanup
      canvasInstanceRef.current = canvas;

      canvas.setDimensions(
        {
          width: project.width * viewportScale, // Scaled display width
          height: project.height * viewportScale, // Scaled display height
        },
        {
          backstoreOnly: false,
        },
      );

      //   Apply zoom to scale the entire canvas content
      canvas.setZoom(viewportScale);

      const scaleFactor = window.devicePixelRatio || 1;
      if (scaleFactor > 1) {
        // Increase canvas resolution for high DPI displays
        canvas.getElement().width = project.width * scaleFactor;
        canvas.getElement().height = project.height * scaleFactor;

        // Scale the drawing context to match
        canvas.getContext().scale(scaleFactor, scaleFactor);
      }

      if (project.currentImageUrl || project.originalImageUrl) {
        try {
          //Use current image if available (may have transformations), otherwise use original image
          const imageUrl = project.currentImageUrl || project.originalImageUrl;

          // #region agent log
          fetch(
            'http://127.0.0.1:7242/ingest/28b4e903-d2d9-4e53-a676-cb6c88bb53bb',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Debug-Session-Id': '5672f5',
              },
              body: JSON.stringify({
                sessionId: '5672f5',
                hypothesisId: 'H5-canvas-init',
                location: 'canvas.jsx:initImage',
                message: 'Canvas loading image URL',
                data: {
                  imageUrl,
                  hasCanvasState: !!project.canvasState,
                  currentImageUrl: project.currentImageUrl,
                  originalImageUrl: project.originalImageUrl,
                },
                timestamp: Date.now(),
              }),
            },
          ).catch(() => {});
          // #endregion

          const fabricImage = await FabricImage.fromURL(imageUrl, {
            crossOrigin: 'anonymous', // Handle CORS for external images
          });

          // Check if aborted after async image load
          if (isAborted) {
            setIsLoading(false);
            return;
          }

          // Calculate scaling to fit image within canvas while maintaining aspect ratio
          const imgAspectRatio = fabricImage.width / fabricImage.height;
          const canvasAspectRatio = project.width / project.height;

          let scaleX, scaleY;
          if (imgAspectRatio > canvasAspectRatio) {
            //Image is wider than canvas
            scaleX = project.width / fabricImage.width;
            scaleY = scaleX; // Maintain aspect ratio
          } else {
            //Image is taller than canvas - scale based on height
            scaleY = project.height / fabricImage.height;
            scaleX = scaleY; // Maintain aspect ratio
          }

          fabricImage.set({
            left: project.width / 2, //Center horizontally
            top: project.height / 2, // Center vertically
            originX: 'center', //Transform origin at center
            originY: 'center',
            scaleX,
            scaleY,
            selectable: true, // Allow user to select and move the image
            evented: true, // Enable mouse/touch events
          });

          //Add image to canvas and ensure it's centered
          canvas.add(fabricImage);
          canvas.centerObject(fabricImage);
        } catch (error) {
          // #region agent log
          fetch(
            'http://127.0.0.1:7242/ingest/28b4e903-d2d9-4e53-a676-cb6c88bb53bb',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Debug-Session-Id': '5672f5',
              },
              body: JSON.stringify({
                sessionId: '5672f5',
                hypothesisId: 'H5-canvas-init-error',
                location: 'canvas.jsx:initImage-catch',
                message: 'Canvas image load error',
                data: {
                  errorMessage: error?.message,
                  errorName: error?.name,
                  imageUrl: project.currentImageUrl || project.originalImageUrl,
                },
                timestamp: Date.now(),
              }),
            },
          ).catch(() => {});
          // #endregion
          console.error('Error loading image:', error);
        }
      }

      if (project.canvasState) {
        // Check if aborted before loading JSON state
        if (isAborted) {
          setIsLoading(false);
          return;
        }

        try {
          const sanitizedState = JSON.parse(
            JSON.stringify(project.canvasState),
          );
          const validImageUrl =
            project.currentImageUrl || project.originalImageUrl;
          const stateStr = JSON.stringify(sanitizedState);
          if (stateStr.includes('blob:')) {
            const fixedStr = stateStr.replace(
              /blob:http[^"']*/g,
              validImageUrl,
            );
            Object.assign(sanitizedState, JSON.parse(fixedStr));
          }

          // #region agent log
          const canvasStateObjs =
            sanitizedState?.objects?.map((o) => ({
              type: o.type,
              src: o.src?.substring(0, 80),
            })) || [];
          fetch(
            'http://127.0.0.1:7242/ingest/28b4e903-d2d9-4e53-a676-cb6c88bb53bb',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Debug-Session-Id': '5672f5',
              },
              body: JSON.stringify({
                sessionId: '5672f5',
                hypothesisId: 'fix-v3-sanitize',
                location: 'canvas.jsx:loadFromJSON',
                message: 'Loading sanitized canvas state',
                data: {
                  objects: canvasStateObjs,
                  hadBlobUrls: stateStr.includes('blob:'),
                  objectCount: sanitizedState?.objects?.length,
                },
                timestamp: Date.now(),
              }),
            },
          ).catch(() => {});
          // #endregion

          //Load JSON state - this will restore all objects and their properties
          await canvas.loadFromJSON(sanitizedState);

          // Check if aborted after async JSON load
          if (isAborted) {
            setIsLoading(false);
            return;
          }

          // Clean up any stale crop rectangles that may have been persisted
          const objects = canvas.getObjects();
          const cropRects = objects.filter(
            (obj) =>
              (obj.type === 'rect' && obj.isCropRectangle) ||
              obj.name === 'cropRect' ||
              // Fallback: Check visual properties for "ghost" rectangles from previous saves
              (obj.type === 'rect' &&
                obj.stroke === '#00bcd4' &&
                obj.strokeDashArray &&
                obj.strokeDashArray[0] === 5),
          );
          cropRects.forEach((rect) => canvas.remove(rect));

          canvas.requestRenderAll(); // Force re-render after loading state
        } catch (error) {
          // #region agent log
          fetch(
            'http://127.0.0.1:7242/ingest/28b4e903-d2d9-4e53-a676-cb6c88bb53bb',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Debug-Session-Id': '5672f5',
              },
              body: JSON.stringify({
                sessionId: '5672f5',
                hypothesisId: 'H5-canvas-json-error',
                location: 'canvas.jsx:loadFromJSON-catch',
                message: 'loadFromJSON error',
                data: { errorMessage: error?.message, errorName: error?.name },
                timestamp: Date.now(),
              }),
            },
          ).catch(() => {});
          // #endregion
          console.error('Error loading canvas state:', error);
        }
      }

      // Final abort check before completing initialization
      if (isAborted) {
        setIsLoading(false);
        return;
      }

      // Wrap final operations in try-catch in case canvas was disposed
      try {
        // Only call calcOffset if the canvas element is valid
        if (canvas.lowerCanvasEl) {
          canvas.calcOffset(); // Recalculate canvas position for event handling
        }
        canvas.requestRenderAll(); // Trigger initial render
        setCanvasEditor(canvas); // Store canvas instance in context
      } catch (error) {
        console.warn(
          'Canvas may have been disposed during initialization:',
          error,
        );
      }

      setIsLoading(false);

      setTimeout(() => {
        if (canvasInstanceRef.current && !isAborted) {
          window.dispatchEvent(new Event('resize'));
        }
      }, 500);
    };

    initializeCanvas();

    return () => {
      isAborted = true; // Signal async operations to abort
      if (canvasInstanceRef.current) {
        canvasInstanceRef.current.dispose(); //Fabric.js cleanup method
        canvasInstanceRef.current = null;
        setCanvasEditor(null);
      }
    };
  }, [project, calculateViewportScale, setCanvasEditor]);

  // 3. Save canvas state to Convex database
  const saveCanvasState = useCallback(async () => {
    if (!canvasEditor || !project || activeTool === 'crop') return;

    try {
      //Export canvas to JSON format (includes all objects and properties)
      const canvasJSON = canvasEditor.toJSON();

      // LEGACY CLEANUP: Manually filter out crop rectangles from the JSON objects
      // This is necessary because custom properties like 'name' or 'isCropRectangle'
      // are dropped during standard toJSON() export, making them hard to identify later.
      if (canvasJSON.objects) {
        canvasJSON.objects = canvasJSON.objects.filter((obj) => {
          // Identify crop rectangle by its specific visual style
          const isCropRect =
            obj.type === 'rect' &&
            obj.stroke === '#00bcd4' &&
            obj.strokeDashArray &&
            obj.strokeDashArray[0] === 5;
          return !isCropRect;
        });
      }

      // Save to Convex database
      await updateProject({
        projectId: project._id,
        canvasState: canvasJSON,
      });
    } catch (error) {
      console.error('Error saving canvas state:', error);
    }
  }, [canvasEditor, project, updateProject, activeTool]);

  // 4. Save canvas state on changes
  useEffect(() => {
    if (!canvasEditor) return;

    let saveTimeout;
    // Debounced save function - waits 2 seconds after last change
    const handleCanvasChange = () => {
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(() => {
        saveCanvasState();
      }, 2000); // 2-second delay
    };

    // Listen for canvas modification events
    canvasEditor.on('object:modified', handleCanvasChange); // Object transformed/moved
    canvasEditor.on('object:added', handleCanvasChange); // New object added
    canvasEditor.on('object:removed', handleCanvasChange); // Object deleted

    return () => {
      clearTimeout(saveTimeout);
      canvasEditor.off('object:modified', handleCanvasChange);
      canvasEditor.off('object:added', handleCanvasChange);
      canvasEditor.off('object:removed', handleCanvasChange);
    };
  }, [canvasEditor, saveCanvasState]);

  // 5. Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (!canvasEditor || !project) return;

      //Recalculate optimal scale for new window size
      const newScale = calculateViewportScale();

      //Update canvas display dimensions
      canvasEditor.setDimensions(
        {
          width: project.width * newScale,
          height: project.height * newScale,
        },
        {
          backstoreOnly: false,
        },
      );

      canvasEditor.setZoom(newScale);
      canvasEditor.calcOffset(); // Update mouse event coordinates
      canvasEditor.requestRenderAll(); // Re-render with new dimensions
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [canvasEditor, project, calculateViewportScale]);

  // 6. Handle cursor changes based on active tool
  useEffect(() => {
    if (!canvasEditor) return;

    switch (activeTool) {
      case 'crop':
        // Crop tool shows crosshair cursor for precision selection
        canvasEditor.set({
          defaultCursor: 'crosshair',
          hoverCursor: 'crosshair',
        });
        break;
      default:
        // Default cursor for other tools
        canvasEditor.set({ defaultCursor: 'default', hoverCursor: 'move' });
    }
  }, [canvasEditor, activeTool]);

  // 7. Automatically switch to text tool when selecting text
  useEffect(() => {
    if (!canvasEditor || !onToolChange) return;

    const handleSelection = (e) => {
      const selectedObject = e.selected?.[0]; // Get first selected object

      //  If selected object is text, automatically switch to text tool
      if (selectedObject && selectedObject.type === 'i-text') {
        onToolChange('text');
      }
    };

    canvasEditor.on('selection:created', handleSelection);
    canvasEditor.on('selection:updated', handleSelection);

    return () => {
      canvasEditor.off('selection:created', handleSelection);
      canvasEditor.off('selection:updated', handleSelection);
    };
  }, [canvasEditor, onToolChange]);

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center bg-secondary w-full h-full overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(45deg, #64748b 25%, transparent 25%),
            linear-gradient(-45deg, #64748b 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, #64748b 75%),
            linear-gradient(-45deg, transparent 75%, #64748b 75%)`,
          backgroundSize: '20px 20px',
          backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
        }}
      />

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-stone-800/80 z-10">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 text-white animate-spin" />
            <p className="text-white/70 text-sm">Loading canvas...</p>
          </div>
        </div>
      )}

      {/* Video Preview Overlay */}
      {videoPreview && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-stone-950/95 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-5 w-full max-w-3xl px-6">
            {/* Header */}
            <div className="flex items-center gap-2 text-white">
              <Film className="h-5 w-5" />
              <span className="text-sm font-medium">Generated Video</span>
            </div>

            {/* Video Player */}
            <div className="rounded-xl overflow-hidden border border-white/10 shadow-2xl shadow-violet-500/10 w-full">
              <video
                src={videoPreview}
                controls
                autoPlay
                loop
                className="w-full"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleVideoDownload}
                className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Download MP4
              </button>
              <button
                onClick={handleVideoDismiss}
                className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors border border-white/10 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Back to Canvas
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="px-5">
        <canvas id="canvas" className="border" ref={canvasRef} />
      </div>
    </div>
  );
};

export default CanvasEditor;
