import { v } from 'convex/values';
import { mutation, query } from './_generated/server';

export const store = mutation({
  args: { plan: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error('Called storeUser without authentication present');
    }

    // Check if we've already stored this identity before
    const user = await ctx.db
      .query('users')
      .withIndex('by_token', (q) =>
        q.eq('tokenIdentifier', identity.tokenIdentifier),
      )
      .unique();

    if (user !== null) {
      // Normalize plan to either 'free' or 'pro'
      const rawPlan = args.plan || 'free';
      let normalizedPlan = 'free';
      if (
        rawPlan === 'pro' ||
        rawPlan === 'cplan_38N2IWUUQ75HoYaty3p3i9sBi6Y' ||
        String(rawPlan).toLowerCase() === 'pro'
      ) {
        normalizedPlan = 'pro';
      }

      // If we've seen this identity before but the name has changed, patch it.
      // For plan: only UPGRADE from free to pro, never downgrade.
      // This prevents page refresh from resetting pro users back to free.
      const patches = {};
      if (user.name !== identity.name) patches.name = identity.name;

      // Only update plan if upgrading (free -> pro), never downgrade (pro -> free)
      if (user.plan !== normalizedPlan && normalizedPlan === 'pro') {
        patches.plan = normalizedPlan;
      }

      if (Object.keys(patches).length > 0) {
        await ctx.db.patch(user._id, patches);
      }
      return user._id;
    }

    // If it's a new identity, create a new `User`.
    const rawPlan = args.plan || 'free';
    let normalizedPlan = 'free';
    if (
      rawPlan === 'pro' ||
      rawPlan === 'cplan_38N2IWUUQ75HoYaty3p3i9sBi6Y' ||
      String(rawPlan).toLowerCase() === 'pro'
    ) {
      normalizedPlan = 'pro';
    }

    return await ctx.db.insert('users', {
      name: identity.name ?? 'Anonymous',
      tokenIdentifier: identity.tokenIdentifier,
      email: identity.email,
      imageUrl: identity.pictureUrl,
      plan: normalizedPlan, // Use normalized plan
      projectsUsed: 0, // Initialize usage counters
      exportsThisMonth: 0,
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
    });
  },
});

export const getCurrentUser = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      // Return null instead of throwing - allows this query to be used on public pages
      return null;
    }

    const user = await ctx.db
      .query('users')
      .withIndex('by_token', (q) =>
        q.eq('tokenIdentifier', identity.tokenIdentifier),
      )
      .unique();

    // Return null if user not found in database yet
    return user;
  },
});
