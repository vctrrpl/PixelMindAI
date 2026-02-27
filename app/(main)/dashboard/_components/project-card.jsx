import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/convex/_generated/api';
import { useConvexMutation } from '@/hooks/use-convex-query';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2 } from 'lucide-react';
import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';

const ProjectCard = ({ project, onEdit }) => {
  const { mutate: deleteProject, isLoading } = useConvexMutation(
    api.projects.deleteProject,
  );

  const handleDelete = async () => {
    const confirmed = confirm(
      `Are you sure you want to delete ${project.title}? This action cannot be undone`,
    );

    if (!confirmed) return;

    try {
      await deleteProject({ projectId: project._id });
      toast.success('Project deleted successfully');
    } catch (error) {
      console.error('Error deleting project:', error);
      toast.error('Failed to delete project');
    }
  };

  const lastUpdated = formatDistanceToNow(new Date(project.updatedAt), {
    addSuffix: true,
  });

  return (
    <Card className="py-0 gap-0 group relative bg-slate-800/50 hover:border-white/20 transition-transform duration-200 transform hover:scale-105 overflow-hidden">
      <div className="aspect-video bg-stone relative overflow-hidden">
        {project.thumbnailUrl && (
          <img
            src={project.thumbnailUrl}
            alt={project.title}
            className="w-full h-full object-cover"
          />
        )}

        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={onEdit}
            className="gap-2"
          >
            <Edit className="w-4 h-4" />
            Edit
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            className="gap-2"
            disabled={isLoading}
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </Button>
        </div>
      </div>
      <CardContent className="p-6">
        <h3 className="font-bold text-lg mb-1 text-foreground truncate">
          {project.title}
        </h3>

        <div className="flex items-center justify-between text-sm text-white/70">
          <span>{lastUpdated}</span>
          <Badge variant="secondary" className="text-xs bg-stone text-white/70">
            {project.width}x{project.height}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProjectCard;
