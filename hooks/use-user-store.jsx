import { useUser } from '@clerk/nextjs';
import { useConvexAuth } from 'convex/react';
import { useEffect, useState } from 'react';
import { useMutation } from 'convex/react';
import { api } from '../convex/_generated/api';

export function useStoreUserEffect() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { user } = useUser();
  // When this state is set we know the server
  // has stored the user.
  const [userId, setUserId] = useState(null);
  const storeUser = useMutation(api.users.store);
  // Call the `storeUser` mutation function to store
  // the current user in the `users` table and return the `Id` value.
  useEffect(() => {
    // If the user is not logged in don't do anything
    if (!isAuthenticated || !user) {
      return;
    }

    // Store the user in the database.
    async function createUser() {
      // Map plan IDs or different labels to 'pro' or 'free'
      const rawPlan = user?.publicMetadata?.plan || 'free';
      let plan = 'free';

      if (rawPlan === 'pro' || String(rawPlan).toLowerCase() === 'pro') {
        plan = 'pro';
      }

      const id = await storeUser({ plan });
      setUserId(id);
    }
    createUser();
    return () => setUserId(null);
  }, [isAuthenticated, storeUser, user?.id, user?.publicMetadata?.plan, user]);
  // Combine the local state with the state from context
  return {
    isLoading: isLoading || (isAuthenticated && userId === null),
    isAuthenticated: isAuthenticated && userId !== null,
  };
}
