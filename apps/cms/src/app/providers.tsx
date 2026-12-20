import { ThemeProvider } from '@sarwa/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { createCmsApi } from '@/api/client';
import { createCmsAuth } from '@/auth';

export const queryClient = new QueryClient();
export const auth = createCmsAuth();
export type CmsContextValue = { api: ReturnType<typeof createCmsApi> };
export const CmsContext = createContext<CmsContextValue | null>(null);
export function useCms() {
  const value = useContext(CmsContext);
  if (!value) throw new Error('useCms must be used below CmsContext');
  return value;
}
export function AppProviders({ children }: PropsWithChildren) {
  const api = useMemo(() => createCmsApi(auth), []);
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme="light" language="en">
        <CmsContext value={{ api }}>{children}</CmsContext>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
