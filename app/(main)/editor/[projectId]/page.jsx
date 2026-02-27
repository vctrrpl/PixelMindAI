'use client';

import { CanvasContext } from '@/context/context';
import { api } from '@/convex/_generated/api';
import { useConvexQuery } from '@/hooks/use-convex-query';
import { Monitor } from 'lucide-react';
import { useParams } from 'next/navigation';
import React, { useState } from 'react';
import { PropagateLoader, RingLoader } from 'react-spinners';
import CanvasEditor from './_components/canvas';
import { EditorTopBar as EditorTopbar } from './_components/editor-topbar';
import EditorSidebar from './_components/editor-sidebar';

const Editor = () => {
  const params = useParams();
  const projectId = params.projectId;

  const [canvasEditor, setCanvasEditor] = useState(null);
  const [processingMessage, setProcessingMessage] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);

  const [activeTool, setActiveTool] = useState('resize');

  const {
    data: project,
    isLoading,
    error,
  } = useConvexQuery(api.projects.getProject, { projectId });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <PropagateLoader className="mb-2 justify-center" color={'white'} />
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-2">
            Project Not Found
          </h1>
          <p className="text-muted-foreground">
            The project you are trying to access does not exist or has been
            deleted.
          </p>
        </div>
      </div>
    );
  }

  return (
    <CanvasContext.Provider
      value={{
        canvasEditor,
        setCanvasEditor,
        activeTool,
        onToolChange: setActiveTool,
        processingMessage,
        setProcessingMessage,
        videoPreview,
        setVideoPreview,
      }}
    >
      <div className="lg:hidden min-h-screen flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <Monitor className="h-20 w-20 mx-auto text-cyan-400 mb-6" />
          <h1 className="text-2xl font-bold mb-4">Desktop Required</h1>
          <p className="text-lg text-muted-foreground mb-2">
            This editor is only usable on desktop
          </p>
          <p className="text-sm text-muted-foreground">
            Please use a larger screen to access the full editing experience.
          </p>
        </div>
      </div>

      <div className="hidden lg:block min-h-screen bg-slate-900">
        <div className="flex flex-col h-screen">
          {processingMessage && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center">
              <div className="rounded-lg p-6 flex flex-col items-center gap-4">
                <RingLoader color="white" />
                <div className="text-center">
                  <p className="text-white font-medium">{processingMessage}</p>
                  <p className="text-muted-foreground text-sm mt-1">
                    Please wait, do not switch tabs or navigate away
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Top Bar */}
          <EditorTopbar project={project} />

          {/* Sidebar */}
          <div className="flex flex-1 overflow-hidden">
            <EditorSidebar project={project} />

            <div className="flex-1 bg-slate-900">
              <CanvasEditor project={project} />
            </div>
          </div>
        </div>
      </div>
    </CanvasContext.Provider>
  );
};

export default Editor;
