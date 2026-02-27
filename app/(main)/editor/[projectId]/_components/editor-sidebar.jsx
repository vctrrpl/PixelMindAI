import { useCanvas } from '@/context/context';
import {
  Crop,
  Expand,
  Eye,
  Maximize2,
  Palette,
  Sliders,
  Text,
  Wand2,
  Video,
} from 'lucide-react';
import React from 'react';
import CropContent from './tools/crop';
import ResizeControls from './tools/resize';
import AdjustControls from './tools/adjust';
import BackgroundControls from './tools/ai-background';
import TextControls from './tools/text';
import AIExtendControls from './tools/ai-extend';
import { AIRetouch } from './tools/ai-retouch';
import { AIImageEdit } from './tools/ai-image-edit';
import { AIVideoGenerator } from './tools/ai-video-generator';

const TOOL_CONFIGS = {
  resize: {
    title: 'Resize',
    icon: Expand,
    description: 'Change project dimensions',
  },
  crop: {
    title: 'Crop',
    icon: Crop,
    description: 'Crop and trim your image',
  },
  adjust: {
    title: 'Adjust',
    icon: Sliders,
    description: 'Brightness, contrast, and more (Manual saving required)',
  },
  background: {
    title: 'Background',
    icon: Palette,
    description: 'Remove or change background',
  },
  ai_extender: {
    title: 'AI Image Extender',
    icon: Maximize2,
    description: 'Extend image boundaries with AI',
  },
  text: {
    title: 'Add Text',
    icon: Text,
    description: 'Customize in Various Fonts',
  },
  ai_retouch: {
    title: 'AI Retouch',
    icon: Eye,
    description: 'Enhance image quality with AI',
  },
  ai_image_edit: {
    title: 'AI Image Edit',
    icon: Wand2,
    description: 'Modify images with text prompts',
  },
  ai_video_generator: {
    title: 'AI Video Generator',
    icon: Video,
    description: 'Generate videos from text with Veo 3.1',
  },
};

const EditorSidebar = ({ project }) => {
  const { activeTool } = useCanvas();

  const toolConfig = TOOL_CONFIGS[activeTool];

  if (!toolConfig) {
    return null;
  }

  const Icon = toolConfig.icon;

  return (
    <div className="w-96 border-r flex flex-col bg-stone-900 overflow-y-auto">
      <div className="p-4 border-b">
        <div className="flex items-center gap-3 ">
          <Icon className="h-5 w-5 " />
          <h2 className="text-lg font-bold text-white">{toolConfig.title}</h2>
        </div>
        <p className="text-sm text-foreground mt-2">{toolConfig.description}</p>
      </div>

      <div className="flex-1 p-4">{renderToolConfig(activeTool, project)}</div>
    </div>
  );
};

function renderToolConfig(activeTool, project) {
  switch (activeTool) {
    case 'crop':
      return <CropContent />;
    case 'resize':
      return <ResizeControls project={project} />;
    case 'adjust':
      return <AdjustControls />;
    case 'background':
      return <BackgroundControls project={project} />;
    case 'text':
      return <TextControls project={project} />;
    case 'ai_extender':
      return <AIExtendControls project={project} />;
    case 'ai_retouch':
      return <AIRetouch project={project} />;
    case 'ai_image_edit':
      return <AIImageEdit project={project} />;
    case 'ai_video_generator':
      return <AIVideoGenerator />;
    default:
      return (
        <div className="text-foreground">Select a tool to get started</div>
      );
  }
}

export default EditorSidebar;
