'use client';

import { api } from '@/convex/_generated/api';
import { useConvexQuery } from '@/hooks/use-convex-query';
import { FloatingShapes } from '@/components/floating-shapes';
import { Plus, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { PropagateLoader } from 'react-spinners';
import NewProjectModal from './_components/new-project-modal';
import ProjectGrid from './_components/project-grid';

const Dashboard = () => {
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);

  const { data: projects, isLoading } = useConvexQuery(
    api.projects.getUserProjects,
  );

  console.log(projects);

  return (
    <div className="relative py-24 sm:py-32 px-4">
      <FloatingShapes />
      <div className="max-w-6xl mx-auto ">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-8">
          <div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4 text-balance">
              Your Projects
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl  text-pretty">
              Manage and organize your AI-powered image editing projects
            </p>
          </div>
          <button
            onClick={() => setShowNewProjectModal(true)}
            className="self-start group flex items-center gap-2 px-8 py-4 text-primary-foreground bg-primary rounded-full font-medium hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-white/10 cursor-pointer"
            data-cursor-hover
          >
            Create New Project
            <Plus className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <PropagateLoader color={'white'} />
          </div>
        ) : projects && projects.length > 0 ? (
          <>
            <ProjectGrid projects={projects} />
          </>
        ) : (
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-4 text-balance">
              Create Your First Project
            </h3>
            <p className="text-muted-foreground text-lg mb-4">
              Upload an image to get started with our powerful AI tools
            </p>
            <button
              onClick={() => setShowNewProjectModal(true)}
              className="group flex items-center gap-2 px-8 py-4 text-primary-foreground bg-primary rounded-full font-medium hover:bg-primary/90 transition-all hover:shadow-lg hover:shadow-white/10 cursor-pointer"
              data-cursor-hover
            >
              Start Creating
              <Sparkles className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        )}

        <NewProjectModal
          isOpen={showNewProjectModal}
          onClose={() => setShowNewProjectModal(false)}
        />
      </div>
    </div>
  );
};

export default Dashboard;
