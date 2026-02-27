'use client';

import { Button } from '@/components/ui/button';
import { useCanvas } from '@/context/context';
import { FabricImage, Rect } from 'fabric';
import {
  CheckCheck,
  Crop,
  Maximize,
  RectangleHorizontal,
  RectangleVertical,
  Smartphone,
  Square,
  X,
} from 'lucide-react';
import React, { useEffect, useState, useCallback, useRef } from 'react';

const ASPECT_RATIOS = [
  { label: 'Freeform', value: null, icon: Maximize },
  { label: 'Square', value: 1, icon: Square, ratio: '1:1' },
  {
    label: 'Widescreen',
    value: 16 / 9,
    icon: RectangleHorizontal,
    ratio: '16:9',
  },
  { label: 'Portrait', value: 4 / 5, icon: RectangleVertical, ratio: '4:5' },
  { label: 'Story', value: 9 / 16, icon: Smartphone, ratio: '9:16' },
];

const CropContent = () => {
  const { canvasEditor, activeTool } = useCanvas();

  const [selectedImage, setSelectedImage] = useState(null); // The image being cropped
  const [isCropMode, setIsCropMode] = useState(false); // Whether crop mode is active
  const [selectedRatio, setSelectedRatio] = useState(null); // Currently selected aspect ratio
  const [cropRect, setCropRect] = useState(null); // The crop rectangle overlay
  const [originalProps, setOriginalProps] = useState(null); // The original image properties for restoration
  const userCancelledRef = useRef(false); // Track if user explicitly cancelled crop

  // Helper function to get active image
  const getActiveImage = useCallback(() => {
    if (!canvasEditor) return null;

    const activeObject = canvasEditor.getActiveObject();

    if (activeObject && activeObject.type === 'image') return activeObject;

    const objects = canvasEditor.getObjects();
    return objects.find((obj) => obj.type === 'image') || null;
  }, [canvasEditor]);

  // Helper function to remove all crop rectangles
  const removeAllCropRectangles = useCallback(() => {
    if (!canvasEditor) return;

    const objects = canvasEditor.getObjects();
    const rectsToRemove = objects.filter(
      (obj) =>
        obj.type === 'rect' &&
        (obj.isCropRectangle ||
          obj.name === 'cropRect' ||
          (obj.stroke === '#00bcd4' &&
            obj.strokeDashArray &&
            obj.strokeDashArray[0] === 5)),
    );

    rectsToRemove.forEach((rect) => {
      canvasEditor.remove(rect);
    });

    canvasEditor.requestRenderAll();
  }, [canvasEditor]);

  // Helper function to create crop rectangle
  const createCropRectangle = useCallback(
    (image) => {
      const bounds = image.getBoundingRect();

      const cropRectangle = new Rect({
        left: bounds.left + bounds.width * 0.1,
        top: bounds.top + bounds.height * 0.1,
        width: bounds.width * 0.8,
        height: bounds.height * 0.8,
        fill: 'transparent',
        stroke: '#00bcd4',
        strokeWidth: 2,
        strokeDashArray: [5, 5],
        selectable: true,
        evented: true,
        name: 'cropRect',
        cornerColor: '#00bcd4',
        cornerSize: 12,
        transparentCorners: false,
        cornerStyle: 'circle',
        borderColor: '#00bcd4',
        borderScaleFactor: 1,

        // Add a custom property to identify crop rectangles
        isCropRectangle: true,
        excludeFromExport: true,
      });

      // Add custom control behavior
      cropRectangle.on('scaling', (e) => {
        const rect = e.target;

        // Apply aspect ratio constraint if selected
        if (selectedRatio && selectedRatio !== null) {
          const currentRatio =
            (rect.width * rect.scaleX) / (rect.height * rect.scaleY);
          if (Math.abs(currentRatio - selectedRatio) > 0.01) {
            // Adjust height to maintain ratio
            const newHeight =
              (rect.width * rect.scaleX) / selectedRatio / rect.scaleY;
            rect.set('height', newHeight);
          }
        }

        canvasEditor.requestRenderAll();
      });

      canvasEditor.add(cropRectangle);
      canvasEditor.setActiveObject(cropRectangle);
      setCropRect(cropRectangle);
    },
    [canvasEditor, selectedRatio],
  );

  // Exit crop mode function
  const exitCropMode = useCallback(() => {
    if (!isCropMode) return;

    removeAllCropRectangles();
    setCropRect(null);

    if (selectedImage && originalProps) {
      selectedImage.set({
        selectable: originalProps.selectable,
        evented: originalProps.evented,
        // Restore position and transformation
        left: originalProps.left,
        top: originalProps.top,
        scaleX: originalProps.scaleX,
        scaleY: originalProps.scaleY,
        angle: originalProps.angle,
      });

      if (canvasEditor) {
        canvasEditor.setActiveObject(selectedImage);
      }
    }

    setIsCropMode(false);
    userCancelledRef.current = true;
    setSelectedImage(null);
    setOriginalProps(null);
    setSelectedRatio(null);

    if (canvasEditor) {
      canvasEditor.requestRenderAll();
    }
  }, [
    isCropMode,
    removeAllCropRectangles,
    selectedImage,
    originalProps,
    canvasEditor,
  ]);

  // Initialize crop mode function
  const initializeCropMode = useCallback(
    (image) => {
      if (!image || isCropMode) return; // Prevent double initialization

      // First, remove any existing crop rectangles
      removeAllCropRectangles();

      // Store original image properties
      const original = {
        left: image.left,
        top: image.top,
        width: image.width,
        height: image.height,
        scaleX: image.scaleX,
        scaleY: image.scaleY,
        angle: image.angle || 0,
        selectable: image.selectable,
        evented: image.evented,
      };

      setOriginalProps(original);
      setSelectedImage(image);
      setIsCropMode(true);
      userCancelledRef.current = false;

      // Make image non-interactive during crop
      image.set({
        selectable: false,
        evented: false,
      });

      // Create crop rectangle overlay
      createCropRectangle(image);

      canvasEditor.requestRenderAll();
    },
    [isCropMode, removeAllCropRectangles, createCropRectangle, canvasEditor],
  );

  // Ref to track if we're currently initializing to prevent cascading renders
  const isInitializingRef = useRef(false);

  // Effect to handle tool changes
  useEffect(() => {
    if (activeTool === 'crop' && canvasEditor && !isCropMode) {
      // Prevent re-entry during initialization or if user explicitly cancelled
      if (isInitializingRef.current || userCancelledRef.current) return;

      const image = getActiveImage();

      if (image) {
        // Use queueMicrotask to avoid synchronous setState within the effect
        isInitializingRef.current = true;
        queueMicrotask(() => {
          initializeCropMode(image);
          isInitializingRef.current = false;
        });
      }
    } else if (activeTool !== 'crop') {
      // Reset cancellation state when switching tools
      userCancelledRef.current = false;

      if (isCropMode) {
        queueMicrotask(() => {
          exitCropMode();
        });
      }
    }
  }, [
    activeTool,
    canvasEditor,
    isCropMode,
    getActiveImage,
    initializeCropMode,
    exitCropMode,
  ]);

  // Cleanup effect - also handles removing stale crop rectangles on page refresh
  useEffect(() => {
    // On mount or when activeTool changes: if we're NOT in crop mode, remove any stale crop rectangles
    if (activeTool !== 'crop' && canvasEditor) {
      removeAllCropRectangles();
    }

    return () => {
      if (isCropMode) {
        exitCropMode();
      }
    };
  }, [
    activeTool,
    canvasEditor,
    isCropMode,
    exitCropMode,
    removeAllCropRectangles,
  ]);

  const applyAspectRatio = (ratio) => {
    setSelectedRatio(ratio);

    if (!cropRect || ratio === null) return;

    const currentWidth = cropRect.width * cropRect.scaleX;
    const newHeight = currentWidth / ratio;

    cropRect.set({
      height: newHeight / cropRect.scaleY,
      scaleY: cropRect.scaleX,
    });

    canvasEditor.requestRenderAll();
  };

  const applyCrop = () => {
    if (!selectedImage || !cropRect) return;

    try {
      const cropBounds = cropRect.getBoundingRect();
      const imageBounds = selectedImage.getBoundingRect();

      const cropX = Math.max(0, cropBounds.left - imageBounds.left);
      const cropY = Math.max(0, cropBounds.top - imageBounds.top);
      const cropWidth = Math.min(cropBounds.width, imageBounds.width - cropX);
      const cropHeight = Math.min(
        cropBounds.height,
        imageBounds.height - cropY,
      );

      const imageScaleX = selectedImage.scaleX || 1;
      const imageScaleY = selectedImage.scaleY || 1;

      const actualCropX = cropX / imageScaleX;
      const actualCropY = cropY / imageScaleY;
      const actualCropWidth = cropWidth / imageScaleX;
      const actualCropHeight = cropHeight / imageScaleY;

      const croppedImage = new FabricImage(selectedImage._element, {
        left: cropBounds.left + cropBounds.width / 2,
        top: cropBounds.top + cropBounds.height / 2,

        originX: 'center',
        originY: 'center',
        selectable: true,
        evented: true,

        // APPLY CROP (using Fabric.js crop properties)
        cropX: actualCropX,
        cropY: actualCropY,
        width: actualCropWidth,
        height: actualCropHeight,
        scaleX: imageScaleX,
        scaleY: imageScaleY,
      });

      canvasEditor.remove(selectedImage);
      canvasEditor.add(croppedImage);

      canvasEditor.setActiveObject(croppedImage);
      canvasEditor.requestRenderAll();

      exitCropMode();
    } catch (error) {
      console.log('Error applying crop:', error);
      toast.error('Failed to apply crop. Please try again.');
      exitCropMode();
    }
  };

  if (!canvasEditor) {
    return (
      <div className="p-4">
        <p className="text-foreground text-sm">Canvas not ready</p>
      </div>
    );
  }

  const activeImage = getActiveImage();

  return (
    <div className="space-y-6">
      {isCropMode && (
        <div className="bg-stone-700/30 rounded-lg p-3">
          <p className="text-white text-sm font-medium">Crop Mode Active</p>
          <p className="text-white/80 text-xs mt-1">
            Adjust the blue rectangle to set crop area
          </p>
        </div>
      )}

      {!isCropMode && activeImage && (
        <Button
          onClick={() => initializeCropMode(activeImage)}
          className="w-full"
          variant="default"
        >
          <Crop className="h-4 w-4 mr-2" />
          Start Cropping
        </Button>
      )}

      {isCropMode && (
        <div>
          <h3 className="text-sm font-medium text-white mb-3">
            Crop Aspect Ratios
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {ASPECT_RATIOS.map((ratio) => {
              const IconComponent = ratio.icon;

              return (
                <button
                  key={ratio.label}
                  onClick={() => applyAspectRatio(ratio.value)}
                  className={`text-center p-3 border rounded-lg transition-colors cursor-pointer ${selectedRatio === ratio.value ? 'border-white bg-white/5' : 'border-white/20 hover:border-white/50 hover:bg-white/5'}`}
                >
                  <IconComponent className="h-6 w-6 mx-auto mb-2 text-foreground" />
                  <div className="text-xs text-foreground">{ratio.label}</div>
                  {ratio.ratio && (
                    <div className="text-xs text-foreground/80">
                      {ratio.ratio}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isCropMode && (
        <div className="space-y-3 pt-4 border-t border-white/10">
          <Button onClick={applyCrop} className="w-full" variant="primary">
            <CheckCheck className="h-4 w-4 mr-2" />
            Apply Crop
          </Button>

          <Button
            onClick={() => exitCropMode()}
            variant="outline"
            className="w-full"
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
};

export default CropContent;
