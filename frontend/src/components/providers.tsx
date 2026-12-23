'use client';

import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { PropsWithChildren } from 'react';
import { ThemeProvider } from 'tanstack-theme-kit';

export function Providers({
  queryClient,
  children
}: PropsWithChildren<{ queryClient: QueryClient }>) {
  return (
    <ThemeProvider
      enableSystem
      attribute="class"
      defaultTheme="system"
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
}
