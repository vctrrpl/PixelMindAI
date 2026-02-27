'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { useCanvas } from '@/context/context';
import { IText } from 'fabric';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Trash2,
  Type,
  Underline,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';

const FONT_FAMILIES = [
  'Arial',
  'Arial Black',
  'Helvetica',
  'Times New Roman',
  'Courier New',
  'Georgia',
  'Verdana',
  'Comic Sans MS',
  'Impact',

  // Google Fonts
  'Inter',
  'Roboto',
  'Open Sans',
  'Lato',
  'Poppins',
  'Montserrat',
  'Nunito',
  'Raleway',
  'Playfair Display',
  'Merriweather',
  'Source Sans 3',
  'Ubuntu',
  'Oswald',
  'Rubik',
  'DM Sans',
  'Work Sans',
  'Fira Sans',
  'PT Sans',
  'Bebas Neue',
  'Quicksand',
  'Manrope',
  'Space Grotesk',
  'Libre Baskerville',
  'Titillium Web',
  'Cabin',
  'Hind',
  'Barlow',
  'Josefin Sans',
  'Crimson Text',
  'Karla',
];

const FONT_SIZES = { min: 8, max: 120, default: 20 };

const TextControls = () => {
  const { canvasEditor } = useCanvas();

  const [selectedText, setSelectedText] = useState(null); // Currently selected text object
  const [fontFamily, setFontFamily] = useState('Arial'); // Currently font family
  const [fontSize, setFontSize] = useState(FONT_SIZES.default); // Currently font size
  const [textColor, setTextColor] = useState('#000000'); // Currently text color
  const [textAlign, setTextAlign] = useState('left'); // Currently text alignment
  const [_, setChanged] = useState(0); // Used to force re-render for button states

  const updateSelectedText = useCallback(() => {
    if (!canvasEditor) return;

    const activeObject = canvasEditor.getActiveObject();

    if (activeObject && activeObject.type === 'i-text') {
      setSelectedText(activeObject);

      // Sync UI controls with the selected text's current properties
      setFontFamily(activeObject.fontFamily || 'Arial');
      setFontSize(activeObject.fontSize || FONT_SIZES.default);
      setTextColor(activeObject.fill || '#000000');
      setTextAlign(activeObject.textAlign || 'left');
    } else {
      // No text selected, clear the selected text state
      setSelectedText(null);
    }
  }, [canvasEditor]);

  useEffect(() => {
    if (!canvasEditor) return;

    queueMicrotask(updateSelectedText);

    const handleSelectionCreated = () => updateSelectedText(); // When user selects an object
    const handleSelectionUpdated = () => updateSelectedText(); // When selection changes to different object
    const handleSelectionCleared = () => setSelectedText(null); // When user deselects everything

    canvasEditor.on('selection:created', handleSelectionCreated);
    canvasEditor.on('selection:updated', handleSelectionUpdated);
    canvasEditor.on('selection:cleared', handleSelectionCleared);

    return () => {
      canvasEditor.off('selection:created', handleSelectionCreated);
      canvasEditor.off('selection:updated', handleSelectionUpdated);
      canvasEditor.off('selection:cleared', handleSelectionCleared);
    };
  }, [canvasEditor, updateSelectedText]);

  if (!canvasEditor) {
    return (
      <div className="p-4">
        <p className="text-foreground text-sm">Canvas not ready</p>
      </div>
    );
  }

  const addText = () => {
    if (!canvasEditor) return;

    const text = new IText('Edit this text', {
      left: canvasEditor.width / 2,
      top: canvasEditor.height / 2,
      originX: 'center',
      originY: 'center',
      fontFamily,
      fontSize,
      fill: textColor,
      textAlign,
      editable: true,
      selectable: true,
    });

    canvasEditor.add(text);
    canvasEditor.setActiveObject(text);
    canvasEditor.requestRenderAll();

    setTimeout(() => {
      text.enterEditing();
      text.selectAll();
    }, 100);
  };

  const applyFontFamily = (family) => {
    if (!selectedText) return;
    setFontFamily(family); // Update local state
    selectedText.set('fontFamily', family); // Update Fabric.js object property
    canvasEditor.requestRenderAll();
  };

  const applyFontSize = (size) => {
    if (!selectedText) return;

    // Handle both direct values and array values from slider component
    const newSize = Array.isArray(size) ? size[0] : size;
    setFontSize(newSize); // Update local state
    selectedText.set('fontSize', newSize); // Update Fabric.js object property
    canvasEditor.requestRenderAll();
  };

  const applyTextAlign = (alignment) => {
    if (!selectedText) return;
    setTextAlign(alignment);
    selectedText.set('textAlign', alignment);
    canvasEditor.requestRenderAll();
  };

  const applyTextColor = (color) => {
    if (!selectedText) return;
    setTextColor(color);
    selectedText.set('fill', color);
    canvasEditor.requestRenderAll();
  };

  const toggleFormat = (format) => {
    if (!selectedText) return;

    switch (format) {
      case 'bold': {
        // Toggle between normal and bold font weight
        const current = selectedText.fontWeight || 'normal';
        selectedText.set('fontWeight', current === 'bold' ? 'normal' : 'bold');
        break;
      }
      case 'italic': {
        // Toggle between normal and italic font style
        const current = selectedText.fontStyle || 'normal';
        selectedText.set(
          'fontStyle',
          current === 'italic' ? 'normal' : 'italic',
        );
        break;
      }
      case 'underline': {
        // Toggle between normal and underline text decoration
        const current = selectedText.underline || false;
        selectedText.set('underline', !current);
        break;
      }
    }

    canvasEditor.requestRenderAll();
    setChanged((c) => c + 1); // Force re-render for button states
  };

  const deleteSelectedText = () => {
    if (!canvasEditor || !selectedText) return;
    canvasEditor.remove(selectedText);
    canvasEditor.requestRenderAll();
    setSelectedText(null);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-medium text-white mb-2">Add Text</h3>
          <p className="text-xs text-foreground mb-4">
            Click to add editable text to your canvas
          </p>
        </div>
        <Button onClick={addText} className="w-full" variant="primary">
          <Type className="h-4 w-4 mr-2" />
          Add Text
        </Button>
      </div>

      {/* Text Editing Controls */}
      {selectedText && (
        <div className="border-t border-white/10 pt-6">
          <h3 className="text-sm font-medium text-white mb-4">
            Edit Selected Text
          </h3>
          <div className="space-y-2 mb-4">
            <label className="text-xs text-foreground">Font Family</label>

            <select
              value={fontFamily}
              onChange={(e) => applyFontFamily(e.target.value)}
              className="w-full px-3 py-2 my-2 bg-stone-700 border border-white/20 rounded text-white text-sm"
            >
              {FONT_FAMILIES.map((font) => (
                <option key={font} value={font}>
                  {font}
                </option>
              ))}
            </select>
          </div>

          {/* Font Size  Slider*/}
          <div className="space-y-2 mb-4">
            <div className="flex justify-between items-center mt-1">
              <label className="text-xs text-foreground">Font Size</label>
              <span className="text-xs text-foreground">{fontSize}px</span>
            </div>
            <Slider
              value={[fontSize]}
              onValueChange={applyFontSize}
              min={FONT_SIZES.min}
              max={FONT_SIZES.max}
              step={1}
              className="w-full"
            />
          </div>

          <div className="space-y-2 mb-4">
            <label className="text-xs text-foreground">Text Alignment</label>
            <div className="grid grid-cols-4 gap-2 mt-1">
              {[
                ['left', AlignLeft],
                ['center', AlignCenter],
                ['right', AlignRight],
                ['justify', AlignJustify],
              ].map(([align, Icon]) => (
                <Button
                  key={align}
                  onClick={() => applyTextAlign(align)}
                  variant={textAlign === align ? 'primary' : 'outline'}
                  size="sm"
                  className="w-full"
                >
                  <Icon className="h-4 w-4" />
                </Button>
              ))}
            </div>
          </div>

          {/* Text Color Picker */}
          <div className="space-y-2 mb-4">
            <label className="text-xs text-foreground">Text Color</label>
            <div className="flex gap-2">
              {/* Native Color Picker */}
              <input
                type="color"
                value={textColor}
                onChange={(e) => applyTextColor(e.target.value)}
                className="w-10 h-10 rounded-md border bg-transparent cursor-pointer"
              />
              {/* Text input for manual hex entry */}
              <Input
                value={textColor}
                placeholder="#000000"
                onChange={(e) => applyTextColor(e.target.value)}
                className="flex-1 bg-stone border-white/20 text-white text-sm"
              />
            </div>
          </div>

          {/* Text Formatting */}
          <div className="space-y-2 mb-4">
            <label className="text-xs text-white/70">Formatting</label>
            <div className="flex gap-2 py-2">
              <Button
                onClick={() => toggleFormat('bold')}
                variant={
                  selectedText.fontWeight === 'bold' ? 'default' : 'outline'
                }
                size="sm"
                className="flex-1"
              >
                <Bold className="h-4 w-4" />
              </Button>
              <Button
                onClick={() => toggleFormat('italic')}
                variant={
                  selectedText.fontStyle === 'italic' ? 'default' : 'outline'
                }
                size="sm"
                className="flex-1"
              >
                <Italic className="h-4 w-4" />
              </Button>
              <Button
                onClick={() => toggleFormat('underline')}
                variant={selectedText.underline ? 'default' : 'outline'}
                size="sm"
                className="flex-1"
              >
                <Underline className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Delete Text */}
          <Button
            onClick={deleteSelectedText}
            variant="outline"
            className="w-full text-red-400 border-red-400/20 hover:bg-red-400/10"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Text
          </Button>
        </div>
      )}
    </div>
  );
};

export default TextControls;
