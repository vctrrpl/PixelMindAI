'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Wand2,
  Info,
  Sparkles,
  AlertTriangle,
  Loader2,
  Send,
} from 'lucide-react';
import { useCanvas } from '@/context/context';
import { FabricImage } from 'fabric';
import { useConvexMutation } from '@/hooks/use-convex-query';
import { api } from '@/convex/_generated/api';
import { toast } from 'sonner';

const QUICK_PROMPTS = [
  { label: '🕶️ Add sunglasses', prompt: 'add sunglasses to the person' },
  {
    label: '🌅 Make it sunset',
    prompt: 'change the lighting to a warm golden sunset',
  },
  { label: '❄️ Add snow', prompt: 'add snow falling and snow on the ground' },
  {
    label: '🌸 Add flowers',
    prompt: 'add beautiful flowers around the subject',
  },
  {
    label: '🎨 Make it painting',
    prompt: 'turn this into an oil painting style',
  },
  {
    label: '🌊 Add water reflection',
    prompt: 'add a water reflection below the subject',
  },
  {
    label: '🔥 Add dramatic lighting',
    prompt: 'add dramatic cinematic lighting',
  },
  {
    label: '🍂 Make it autumn',
    prompt: 'change the scene to autumn with orange and red leaves',
  },
];

export function AIImageEdit({ project }) {
  const { canvasEditor, setProcessingMessage } = useCanvas();
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { mutate: updateProject } = useConvexMutation(
    api.projects.updateProject,
  );

  const getMainImage = () =>
    canvasEditor?.getObjects().find((obj) => obj.type === 'image') || null;

  /**
   * Polls an ImageKit URL until the image is fully processed.
   * e-edit is an async AI operation — the CDN may return a non-image
   * response (202 / processing page) until it's done.
   */
  const waitForImage = (url, { maxAttempts = 30, intervalMs = 3000 } = {}) => {
    return new Promise((resolve, reject) => {
      let attempts = 0;

      const tryLoad = () => {
        attempts++;
        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => resolve(url);

        img.onerror = () => {
          if (attempts >= maxAttempts) {
            reject(
              new Error(
                `Image not ready after ${maxAttempts} attempts: ${url}`,
              ),
            );
          } else {
            setTimeout(tryLoad, intervalMs);
          }
        };

        img.src = `${url}&_t=${Date.now()}`; // cache-bust each poll
      };

      tryLoad();
    });
  };

  /**
   * Build the ImageKit e-edit URL with a base64-encoded prompt
   * to safely handle special characters (/, :, commas, etc.)
   */
  const buildEditUrl = (imageUrl, promptText) => {
    if (!imageUrl || !promptText) return imageUrl;

    // Use base64 encoding for prompts that may contain special characters
    const base64Prompt = btoa(promptText);
    const encodedPrompt = encodeURIComponent(base64Prompt);

    const [baseUrl] = imageUrl.split('?');
    return `${baseUrl}?tr=e-edit-prompte-${encodedPrompt}`;
  };

  const applyEdit = async () => {
    const mainImage = getMainImage();
    if (!mainImage || !project || !prompt.trim()) return;

    setIsProcessing(true);
    setProcessingMessage('Editing image with AI… this may take up to a minute');

    try {
      const currentImageUrl =
        project.currentImageUrl || project.originalImageUrl;

      const editedUrl = buildEditUrl(currentImageUrl, prompt.trim());

      // Wait until ImageKit finishes processing
      const readyUrl = await waitForImage(editedUrl);

      const editedImage = await FabricImage.fromURL(readyUrl, {
        crossOrigin: 'anonymous',
      });

      // Calculate the original visible size on canvas
      const originalVisualWidth = mainImage.width * mainImage.scaleX;
      const originalVisualHeight = mainImage.height * mainImage.scaleY;

      // Recalculate scale so the edited image matches the original visual size
      // (ImageKit e-edit returns different intrinsic dimensions: 1024x1024, 1536x1024, etc.)
      const newScaleX = originalVisualWidth / editedImage.width;
      const newScaleY = originalVisualHeight / editedImage.height;

      const imageProps = {
        left: mainImage.left,
        top: mainImage.top,
        originX: mainImage.originX,
        originY: mainImage.originY,
        angle: mainImage.angle,
        scaleX: newScaleX,
        scaleY: newScaleY,
        selectable: true,
        evented: true,
      };

      // Replace image on canvas
      canvasEditor.remove(mainImage);
      editedImage.set(imageProps);
      canvasEditor.add(editedImage);
      editedImage.setCoords();
      canvasEditor.setActiveObject(editedImage);
      canvasEditor.requestRenderAll();

      // Update project in database
      await updateProject({
        projectId: project._id,
        currentImageUrl: editedUrl,
        canvasState: canvasEditor.toJSON(),
        activeTransformations: `e-edit-prompt`,
      });

      toast.success('Image edited successfully!');
      setPrompt('');
    } catch (error) {
      console.error('Error editing image:', error);
      toast.error('Failed to edit image. Please try again.');
    } finally {
      setIsProcessing(false);
      setProcessingMessage(null);
    }
  };

  // Handle Enter key in textarea
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (prompt.trim() && !isProcessing) {
        applyEdit();
      }
    }
  };

  // Early returns
  if (!canvasEditor) {
    return <div className="p-4 text-white/70 text-sm">Canvas not ready</div>;
  }

  const mainImage = getMainImage();
  if (!mainImage) {
    return (
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-400 mt-0.5 shrink-0" />
          <div>
            <h3 className="text-amber-400 font-medium mb-1">No Image Found</h3>
            <p className="text-amber-300/80 text-sm">
              Please add an image to the canvas first to use AI Image Edit.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Prompt Input */}
      <div>
        <h3 className="text-sm font-medium text-white mb-2">
          Describe Your Edit
        </h3>
        <p className="text-xs text-white/60 mb-3">
          Tell AI what changes you want to make to the image.
        </p>
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g., Add sunglasses to the person, make the sky purple, add snow..."
            className="w-full min-h-[100px] p-3 pr-12 rounded-lg bg-stone-800 border border-white/20 text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400/30 resize-none transition-colors"
            disabled={isProcessing}
          />
          {prompt.trim() && !isProcessing && (
            <button
              onClick={applyEdit}
              className="absolute bottom-3 right-3 p-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-white transition-colors"
              title="Apply edit"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
          {isProcessing && (
            <div className="absolute bottom-3 right-3 p-2">
              <Loader2 className="h-4 w-4 text-cyan-400 animate-spin" />
            </div>
          )}
        </div>
      </div>

      {/* Quick Prompts */}
      <div>
        <h3 className="text-sm font-medium text-white mb-3">
          Quick Suggestions
        </h3>
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              onClick={() => setPrompt(item.prompt)}
              disabled={isProcessing}
              className={`px-3 py-1.5 rounded-full text-xs border transition-all ${
                prompt === item.prompt
                  ? 'border-cyan-400 bg-cyan-400/15 text-cyan-300'
                  : 'border-white/15 bg-stone-800/50 text-white/70 hover:border-white/30 hover:text-white'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Apply Button */}
      <Button
        onClick={applyEdit}
        className="w-full"
        variant="primary"
        disabled={!prompt.trim() || isProcessing}
      >
        {isProcessing ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Processing…
          </>
        ) : (
          <>
            <Wand2 className="h-4 w-4 mr-2" />
            Apply AI Edit
          </>
        )}
      </Button>

      {/* Information */}
      <div className="bg-stone-800/50 rounded-lg p-4">
        <h4 className="text-sm font-medium text-white mb-2 flex items-center gap-2">
          <Info className="h-4 w-4" />
          How AI Image Edit Works
        </h4>
        <div className="space-y-2 text-xs text-white/70">
          <p>
            • <strong>Describe changes:</strong> Tell the AI what to add,
            remove, or modify in your image
          </p>
          <p>
            • <strong>AI processing:</strong> The image is analyzed and modified
            based on your prompt
          </p>
          <p>
            • <strong>Output size:</strong> Results are 1024×1024 (square) or
            1536×1024 / 1024×1536 (landscape/portrait)
          </p>
          <p>
            • <strong>Be descriptive:</strong> More detailed prompts produce
            better results
          </p>
        </div>
      </div>
    </div>
  );
}
