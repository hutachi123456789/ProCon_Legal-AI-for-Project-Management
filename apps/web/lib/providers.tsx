'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { AuthSync } from '@/components/auth-sync';
import { LocalAuthSync } from '@/components/local-auth-sync';

const skipAuth = process.env.NEXT_PUBLIC_SKIP_AUTH === 'true';

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000, // 5 minutes
            refetchOnWindowFocus: true,
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {skipAuth ? <LocalAuthSync /> : <AuthSync />}
    </QueryClientProvider>
  );
}
