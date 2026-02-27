'use client';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useCanvas } from '@/context/context';
import { api } from '@/convex/_generated/api';
import { useConvexMutation } from '@/hooks/use-convex-query';
import { FabricImage } from 'fabric';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Wand2 } from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';

const DIRECTIONS = [
  { key: 'top', label: 'Top', icon: ArrowUp },
  { key: 'bottom', label: 'Bottom', icon: ArrowDown },
  { key: 'left', label: 'Left', icon: ArrowLeft },
  { key: 'right', label: 'Right', icon: ArrowRight },
];

const FOCUS_MAP = {
  left: 'fo-right', // Original image stays on right when extending left
  right: 'fo-left', // Original image stays on left when extending right
  top: 'fo-bottom', // Original image stays on bottom when extending top
  bottom: 'fo-top', // Original image stays on top when extending bottom
};

const AIExtendControls = ({ project }) => {
  const { canvasEditor, setProcessingMessage } = useCanvas();
  const [selectedDirection, setSelectedDirection] = useState(null);
  const [extensionAmount, setExtensionAmount] = useState(200);

  const { mutate: updateProject } = useConvexMutation(
    api.projects.updateProject,
  );

  const getMainImage = () =>
    canvasEditor?.getObjects().find((obj) => obj.type === 'image') || null;

  const getImageSrc = (image) =>
    image?.getSrc?.() || image?._element?.src || image?.src;

  const hasBackgroundRemoval = () => {
    const imageSrc = getImageSrc(getMainImage());

    return (
      imageSrc?.includes('e-bgremove') || // ImageKit background removal
      imageSrc?.includes('e-removedotbg') || // Alternative background removal
      imageSrc?.includes('e-changebg')
    ); // Background change (also removes original)
  };

  if (hasBackgroundRemoval()) {
    return (
      <div className="bg-blue-500/10 border border-cyan-500/20 rounded-lg p-4">
        <h3 className="text-cyan-400 font-medium mb-2">
          Extension Not Available
        </h3>
        <p className="text-foreground text-sm">
          AI Extension cannot be used on images with removed backgrounds. Use
          extension first, then remove background.
        </p>
      </div>
    );
  }

  const calculateDimensions = () => {
    const image = getMainImage();
    if (!image || !selectedDirection) return { width: 0, height: 0 };

    const currentWidth = image.width * (image.scaleX || 1);
    const currentHeight = image.height * (image.scaleY || 1);

    const isHorizontal = ['left', 'right'].includes(selectedDirection);
    const isVertical = ['top', 'bottom'].includes(selectedDirection);

    return {
      // Add extension amount only to the relevant dimension
      width: Math.round(currentWidth + (isHorizontal ? extensionAmount : 0)),
      height: Math.round(currentHeight + (isVertical ? extensionAmount : 0)),
    };
  };

  const selectDirection = (direction) => {
    // Toggle selection - if same direction is clicked, deselect it
    setSelectedDirection((prev) => (prev === direction ? null : direction));
  };

  const buildExtensionUrl = (imageUrl, { useAiFill = true } = {}) => {
    const baseUrl = imageUrl.split('?')[0];
    const { width, height } = calculateDimensions();

    const transformations = [
      `w-${width}`,
      `h-${height}`,
      'cm-pad_resize',
    ];

    if (useAiFill) transformations.unshift('bg-genfill');

    const focus = FOCUS_MAP[selectedDirection];
    if (focus) transformations.push(focus);

    return `${baseUrl}?tr=${transformations.join(',')}`;
  };

  const validateImageUrl = async (url) => {
    const response = await fetch(url, { method: 'HEAD' });
    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.startsWith('image/')) {
      throw new Error(`ImageKit returned ${response.status}: not a valid image`);
    }
  };

  const applyExtension = async () => {
    const mainImage = getMainImage();
    if (!mainImage || !selectedDirection) return;

    setProcessingMessage('Applying AI extension...');

    try {
      const currentImageUrl = getImageSrc(mainImage);
      const aiUrl = buildExtensionUrl(currentImageUrl, { useAiFill: true });

      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/28b4e903-d2d9-4e53-a676-cb6c88bb53bb',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'5672f5'},body:JSON.stringify({sessionId:'5672f5',hypothesisId:'fix-v2',location:'ai-extend.jsx:applyExtension',message:'Starting extension',data:{currentImageUrl,aiUrl,selectedDirection,extensionAmount},timestamp:Date.now()})}).catch(()=>{});
      // #endregion

      let finalUrl = aiUrl;
      let usedFallback = false;

      try {
        await validateImageUrl(aiUrl);
      } catch {
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/28b4e903-d2d9-4e53-a676-cb6c88bb53bb',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'5672f5'},body:JSON.stringify({sessionId:'5672f5',hypothesisId:'fix-v2-fallback',location:'ai-extend.jsx:fallback',message:'AI genfill failed, falling back to pad_resize',timestamp:Date.now()})}).catch(()=>{});
        // #endregion

        usedFallback = true;
        finalUrl = buildExtensionUrl(currentImageUrl, { useAiFill: false });
        setProcessingMessage('AI fill unavailable, extending with solid background...');
      }

      const extendedImage = await FabricImage.fromURL(finalUrl, {
        crossOrigin: 'anonymous',
      });

      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/28b4e903-d2d9-4e53-a676-cb6c88bb53bb',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'5672f5'},body:JSON.stringify({sessionId:'5672f5',hypothesisId:'fix-v2-loaded',location:'ai-extend.jsx:imageLoaded',message:'FabricImage loaded from real URL',data:{width:extendedImage.width,height:extendedImage.height,usedFallback,src:extendedImage.getSrc?.()?.substring(0,120)},timestamp:Date.now()})}).catch(()=>{});
      // #endregion

      const scale = Math.min(
        project.width / extendedImage.width,
        project.height / extendedImage.height,
        1,
      );

      extendedImage.set({
        left: project.width / 2,
        top: project.height / 2,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
        selectable: true,
        evented: true,
      });

      canvasEditor.remove(mainImage);
      canvasEditor.add(extendedImage);
      canvasEditor.setActiveObject(extendedImage);
      canvasEditor.requestRenderAll();

      await updateProject({
        projectId: project._id,
        currentImageUrl: finalUrl,
        canvasState: canvasEditor.toJSON(),
      });

      if (usedFallback) {
        toast.info('Extended with solid background — AI generative fill is not available on your ImageKit plan.');
      } else {
        toast.success('Image extended with AI fill!');
      }
      setSelectedDirection(null);
    } catch (error) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/28b4e903-d2d9-4e53-a676-cb6c88bb53bb',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'5672f5'},body:JSON.stringify({sessionId:'5672f5',hypothesisId:'fix-v2-error',location:'ai-extend.jsx:catch',message:'Extension fully failed',data:{errorMessage:error?.message,errorName:error?.name},timestamp:Date.now()})}).catch(()=>{});
      // #endregion
      console.error('Error applying extension:', error);
      toast.error('Failed to extend image. Please try again.');
    } finally {
      setProcessingMessage(null);
    }
  };

  const { width: newWidth, height: newHeight } = calculateDimensions();
  const currentImage = getMainImage();

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-white mb-3">
          Select Extension Direction
        </h3>
        <p className="text-xs text-foreground mb-3">
          Choose one direction to extend the image
        </p>

        <div className="grid grid-cols-2 gap-3">
          {DIRECTIONS.map(({ key, label, icon: Icon }) => {
            return (
              <Button
                key={key}
                onClick={() => selectDirection(key)}
                variant={selectedDirection === key ? 'primary' : 'outline'}
                className={`flex items-center gap-2 ${selectedDirection === key ? 'bg-cyan-500 hover:bg-syan-600' : ''}`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-sm text-white">Extension Amount</label>
          <span className="text-xs text-white/70">{extensionAmount}px</span>
        </div>
        <Slider
          value={[extensionAmount]}
          onValueChange={([value]) => setExtensionAmount(value)}
          min={50}
          max={500}
          step={25}
          className="w-full"
          disabled={!selectedDirection}
        />
      </div>

      {selectedDirection && currentImage && (
        <div className="bg-stone-700/30 rounded-lg p-3">
          <h4 className="text-sm font-medium text-white mb-2">
            Extension Preview
          </h4>

          <div className="text-xs text-white/70 space-y-1">
            <div>
              Current:{' '}
              {Math.round(currentImage.width * (currentImage.scaleX || 1))} x{' '}
              {Math.round(currentImage.height * (currentImage.scaleY || 1))}
              px
            </div>

            <div className="text-cyan-400">
              Extended: {newWidth} x {newHeight}px
            </div>

            <div className="text-white/50">
              Canvas: {project.width} x {project.height}px (unchanged)
            </div>

            <div className="text-cyan-300">
              Direction:{' '}
              {DIRECTIONS.find((d) => d.key === selectedDirection)?.label}
            </div>
          </div>
        </div>
      )}

      <Button
        onClick={applyExtension}
        disabled={!selectedDirection}
        className="w-full"
        variant="primary"
      >
        <Wand2 className="h-4 w-4 mr-2" /> Apply Extension
      </Button>
    </div>
  );
};

export default AIExtendControls;
