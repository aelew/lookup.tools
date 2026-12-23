'use client';

import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { useQueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { PropsWithChildren } from 'react';

// IMPORTANT: put this component in the same Suspense boundary as its queries
// A restore before that boundary hydrates causes a hydration mismatch
export function PersistedQueries({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const persister = createAsyncStoragePersister({
    storage:
      typeof window !== 'undefined'
        ? window.localStorage //
        : undefined
  });

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
