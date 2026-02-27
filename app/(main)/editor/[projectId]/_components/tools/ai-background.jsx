import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCanvas } from '@/context/context';
import { FabricImage } from 'fabric';
import {
  Download,
  ImageIcon,
  Loader2,
  Palette,
  Search,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import { HexColorPicker } from 'react-colorful';
import { toast } from 'sonner';

const UNSPLASH_ACCESS_KEY = process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY;
const UNSPLASH_API_URL = 'https://api.unsplash.com';

const BackgroundControls = ({ project }) => {
  const { canvasEditor, processingMessage, setProcessingMessage } = useCanvas();
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [searchQuery, setSearchQuery] = useState('');
  const [unsplashImages, setUnsplashImages] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedImageId, setSelectedImageId] = useState(null);

  const getMainImage = () => {
    if (!canvasEditor) return null; // If canvas editor does not have anything, return null
    const objects = canvasEditor.getObjects(); // Get all objects on the canvas
    return objects.find((obj) => obj.type === 'image' || null); // Find the first image object
  };

  /**
   * Polls an ImageKit URL until the image is fully processed and ready to load.
   * ImageKit's e-bgremove is an async AI operation — the CDN may return a
   * non-image response (202 / processing page) until it's done.
   */
  const waitForImage = (url, { maxAttempts = 20, intervalMs = 2000 } = {}) => {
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

  const handleBackgroundRemoval = async () => {
    const mainImage = getMainImage();
    if (!mainImage || !project) return;

    setProcessingMessage('Removing background… this may take a few seconds');

    try {
      const currentImageUrl =
        project.currentImageUrl || project.originalImageUrl;

      const bgRemovedUrl = currentImageUrl.includes('ik.imagekit.io')
        ? `${currentImageUrl.split('?')[0]}?tr=e-bgremove`
        : currentImageUrl;

      // Wait until ImageKit finishes processing the background removal
      const readyUrl = await waitForImage(bgRemovedUrl);

      const processedImage = await FabricImage.fromURL(readyUrl, {
        crossOrigin: 'anonymous',
      });

      const currentProps = {
        left: mainImage.left,
        top: mainImage.top,
        scaleX: mainImage.scaleX,
        scaleY: mainImage.scaleY,
        angle: mainImage.angle,
        originX: mainImage.originX,
        originY: mainImage.originY,
      };

      canvasEditor.remove(mainImage);
      processedImage.set(currentProps);
      canvasEditor.add(processedImage);

      processedImage.setCoords();

      canvasEditor.setActiveObject(processedImage);
      canvasEditor.calcOffset();
      canvasEditor.requestRenderAll();
    } catch (error) {
      console.error('Error removing background:', error);
      toast.error('Failed to remove background. Please try again.');
    } finally {
      setProcessingMessage(null);
    }
  };

  const handleColorBackground = () => {
    if (!canvasEditor) return;

    canvasEditor.backgroundColor = backgroundColor;
    canvasEditor.requestRenderAll(); //Re-render to show change
  };

  const searchUnsplashImages = async () => {
    if (!searchQuery.trim() || !UNSPLASH_ACCESS_KEY) return;

    setIsSearching(true); // Show loading state

    try {
      const response = await fetch(
        `${UNSPLASH_API_URL}/search/photos?query=${encodeURIComponent(searchQuery)}&per_page=12`,
        {
          headers: {
            Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}`,
          },
        },
      );

      if (!response.ok) {
        toast.error('Failed to fetch images');
      }

      const data = await response.json();
      const uniqueResults = Array.from(
        new Map((data.results || []).map((img) => [img.id, img])).values(),
      );
      setUnsplashImages(uniqueResults);
    } catch (error) {
      console.error('Error searching Unsplash images:', error);
      toast.error('Failed to search images. Please try again.');
    } finally {
      setIsSearching(false); // Hide loading state
    }
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      searchUnsplashImages();
    }
  };

  const handleImageBackground = async (imageUrl, imageId) => {
    if (!canvasEditor) return;

    setSelectedImageId(imageId); // Show loading state for this specific image

    try {
      if (UNSPLASH_ACCESS_KEY) {
        fetch(`${UNSPLASH_API_URL}/photos/${imageId}/download`, {
          headers: { Authorization: `Client-ID ${UNSPLASH_ACCESS_KEY}` },
        }).catch(() => {}); // Silent fail - analytics tracking shouldn't break functionality
      }

      const fabricImage = await FabricImage.fromURL(imageUrl, {
        crossOrigin: 'anonymous', // Required for CORS
      });

      const canvasWidth = project.width; // Logical canvas width
      const canvasHeight = project.height; // Logical canvas height

      const scaleX = canvasWidth / fabricImage.width;
      const scaleY = canvasHeight / fabricImage.height;

      const scale = Math.max(scaleX, scaleY);

      fabricImage.set({
        scaleX: scale,
        scaleY: scale,
        originX: 'center',
        originY: 'center',
        left: canvasWidth / 2,
        top: canvasHeight / 2,
      });

      canvasEditor.backgroundImage = fabricImage;
      canvasEditor.requestRenderAll();
      setSelectedImageId(null); // Clear loading state
    } catch (error) {
      console.error('Error setting image background:', error);
      toast.error('Failed to set image background. Please try again.');
    } finally {
      setSelectedImageId(null); // Clear loading state
    }
  };

  const handleRemoveBackground = () => {
    if (!canvasEditor) return;

    canvasEditor.backgroundColor = null;
    canvasEditor.backgroundImage = null;
    canvasEditor.requestRenderAll();
  };

  return (
    <div className="space-y-6 relative h-full">
      <div>
        <div>
          <h3 className="text-sm font-medium text-white mb-2">
            AI Background Removal
          </h3>
          <p className="text-xs text-foreground mb-4">
            Automatically remove the background from your images using AI.
          </p>
        </div>

        <Button
          className="w-full"
          onClick={handleBackgroundRemoval}
          disabled={processingMessage || !getMainImage()} // Disable if processing or no image selected
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Remove Image Background
        </Button>

        {!getMainImage() && (
          <p className="text-xs text-amber-400">
            Please add an image to remove its background
          </p>
        )}
      </div>

      <Tabs defaultValue="color" className="w-full">
        <TabsList className="w-full grid grid-cols-2 bg-stone-700/50">
          <TabsTrigger
            value="color"
            className="data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            <Palette className="h-4 w-4 mr-2" />
            Color
          </TabsTrigger>
          <TabsTrigger
            value="image"
            className="data-[state=active]:bg-blue-500 data-[state=active]:text-white"
          >
            <ImageIcon className="h-4 w-4 mr-2" />
            Image
          </TabsTrigger>
        </TabsList>
        <TabsContent value="color" className="space-y-4 mt-6">
          <div>
            <h3 className="text-sm font-medium text-white mb-2">
              Solid Color Background
            </h3>
            <p className="text-xs text-foreground mb-4">
              Choose a solid color for your background.
            </p>
          </div>

          <div className="space-y-4">
            <HexColorPicker
              color={backgroundColor}
              onChange={setBackgroundColor}
              style={{ width: '100%' }}
            />

            <div className="flex items-center gap-2">
              <Input
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                placeholder="ffffff"
                className="flex-1 bg-stone border-white text-white"
              />
              <div
                className="w-10 h-10 rounded border border-white/20"
                style={{ backgroundColor }}
              />
            </div>
            <Button onClick={handleColorBackground} className="w-full">
              <Palette className="h-4 w-4 mr-2" />
              Apply Color
            </Button>
          </div>
        </TabsContent>
        <TabsContent value="image" className="space-y-4 mt-6">
          <div>
            <h3 className="text-sm font-medium text-white mb-2">
              Image Background
            </h3>
            <p className="text-xs text-foreground mb-4">
              Search and use high quality images as your background.
            </p>
          </div>

          <div className="flex gap-2">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleSearchKeyPress}
              placeholder="Search for background images..."
              className="flex-1 bg-stone border-white text-white"
            />
            <Button
              onClick={searchUnsplashImages}
              disabled={isSearching || !searchQuery.trim()}
            >
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </Button>
          </div>

          {unsplashImages?.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-foreground">
                Search Results({unsplashImages.length})
              </h4>

              <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                {unsplashImages.map((image) => {
                  return (
                    <div
                      key={image.id}
                      className="relative group cursor-pointer rounded-lg overflow-hidden border border-white/10 hover:border-cyan-400 transition-colors"
                      onClick={() =>
                        handleImageBackground(image.urls.regular, image.id)
                      }
                    >
                      <img
                        src={image.urls.small}
                        alt={image.alt_description || 'Background Image'}
                        className="w-full h-24 object-cover"
                      />
                      {selectedImageId === image.id && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <Loader2 className="h-5 w-5 animate-spin text-white" />
                        </div>
                      )}

                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <Download className="h-5 w-5 text-white" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!isSearching && unsplashImages?.length === 0 && searchQuery && (
            <div className="text-center py-8">
              <ImageIcon className="h-12 w-12 text-foreground mx-auto mb-3" />
              <p className="text-foreground text-sm">
                No images found for &apos;{searchQuery}&apos;
              </p>
              <p className="text-foreground text-xs">
                Try a different search term.
              </p>
            </div>
          )}

          {!searchQuery && unsplashImages?.length === 0 && (
            <div className="text-center py-8">
              <Search className="h-12 w-12 text-foreground mx-auto mb-3" />
              <p className="text-foreground text-sm">
                Search for background images
              </p>
              <p className="text-foreground text-xs">Powered by Unsplash</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      <div className="pt-4 border-t border-white/10  bottom-0 w-full">
        <Button
          onClick={handleRemoveBackground}
          className="w-full"
          variant="outline"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Clear Background
        </Button>
      </div>
    </div>
  );
};

export default BackgroundControls;
