import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

// Helper function to get the current authenticated user
async function getCurrentUser(ctx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error('Not authenticated');
  }

  const user = await ctx.db
    .query('users')
    .withIndex('by_token', (q) =>
      q.eq('tokenIdentifier', identity.tokenIdentifier),
    )
    .unique();

  if (!user) {
    throw new Error('User not found');
  }

  return user;
}

export const create = mutation({
  args: {
    title: v.string(),
    originalImageUrl: v.optional(v.string()),
    currentImageUrl: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    width: v.number(),
    height: v.number(),
    canvasState: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    if (user.plan === 'free') {
      const projectCount = await ctx.db
        .query('projects')
        .withIndex('by_user', (q) => q.eq('userId', user._id))
        .collect();

      if (projectCount.length >= 3) {
        throw new Error('Upgrade to Pro plan to create more projects');
      }
    }

    const projectId = await ctx.db.insert('projects', {
      title: args.title,
      userId: user._id,
      originalImageUrl: args.originalImageUrl,
      currentImageUrl: args.currentImageUrl,
      thumbnailUrl: args.thumbnailUrl,
      width: args.width,
      height: args.height,
      canvasState: args.canvasState,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Update user's project count
    await ctx.db.patch(user._id, {
      projectsUsed: user.projectsUsed + 1,
      lastActiveAt: Date.now(),
    });

    return projectId;
  },
});

export const getUserProjects = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return []; // Return empty array for unauthenticated users
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_token', (q) =>
        q.eq('tokenIdentifier', identity.tokenIdentifier),
      )
      .unique();

    if (!user) {
      return []; // Return empty array if user not found
    }

    const projects = await ctx.db
      .query('projects')
      .withIndex('by_user_updated', (q) => q.eq('userId', user._id))
      .order('desc')
      .collect();

    return projects;
  },
});

export const deleteProject = mutation({
  args: { projectId: v.id('projects') },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    if (project.userId !== user._id) {
      throw new Error('Access denied');
    }

    await ctx.db.delete(args.projectId);

    await ctx.db.patch(user._id, {
      projectsUsed: Math.max(0, user.projectsUsed - 1),
      lastActiveAt: Date.now(),
    });

    return { success: true };
  },
});

export const getProject = query({
  args: { projectId: v.id('projects') },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null; // Return null for unauthenticated users (still loading auth)
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_token', (q) =>
        q.eq('tokenIdentifier', identity.tokenIdentifier),
      )
      .unique();

    if (!user) {
      return null; // Return null if user not found
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      return null; // Return null if project not found
    }

    if (project.userId !== user._id) {
      return null; // Return null if access denied
    }

    return project;
  },
});

export const updateProject = mutation({
  args: {
    projectId: v.id('projects'),
    canvasState: v.optional(v.any()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
    currentImageUrl: v.optional(v.string()),
    thumbnailUrl: v.optional(v.string()),
    activeTransformations: v.optional(v.string()),
    backgroundRemoved: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error('Project not found');
    }

    if (!user || project.userId !== user._id) {
      throw new Error('Access denied');
    }

    const updateData = {
      updatedAt: Date.now(),
    };

    if (args.canvasState !== undefined) {
      updateData.canvasState = args.canvasState;
    }

    if (args.width !== undefined) {
      updateData.width = args.width;
    }

    if (args.height !== undefined) {
      updateData.height = args.height;
    }

    if (args.currentImageUrl !== undefined) {
      updateData.currentImageUrl = args.currentImageUrl;
    }

    if (args.thumbnailUrl !== undefined) {
      updateData.thumbnailUrl = args.thumbnailUrl;
    }

    if (args.activeTransformations !== undefined) {
      updateData.activeTransformations = args.activeTransformations;
    }

    if (args.backgroundRemoved !== undefined) {
      updateData.backgroundRemoved = args.backgroundRemoved;
    }

    await ctx.db.patch(args.projectId, updateData);

    return args.projectId;
  },
});
