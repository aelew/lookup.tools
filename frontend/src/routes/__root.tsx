import { type QueryClient } from '@tanstack/react-query';
import {
  createRootRouteWithContext,
  HeadContent,
  Scripts
} from '@tanstack/react-router';
import type { PropsWithChildren } from 'react';

import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { Logo } from '@/components/layout/logo';
import { Providers } from '@/components/providers';
import { APP_NAME, t } from '@/lib/meta';
import styles from '../styles.css?url';

interface RootRouteContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RootRouteContext>()({
  shellComponent: RootDocument,
  head: () => ({
    meta: [
      { title: t() },
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'color-scheme', content: 'light dark' },
      { name: 'apple-mobile-web-app-title', content: APP_NAME }
    ],
    links: [
      {
        rel: 'stylesheet',
        href: styles
      },
      {
        rel: 'icon',
        type: 'image/png',
        href: '/favicon-96x96.png',
        sizes: '96x96'
      },
      {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/favicon.svg'
      },
      {
        rel: 'shortcut icon',
        href: '/favicon.ico'
      },
      {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: '/apple-touch-icon.png'
      },
      {
        rel: 'manifest',
        href: '/site.webmanifest'
      }
    ]
  })
});

function RootDocument({ children }: PropsWithChildren) {
  const { queryClient } = Route.useRouteContext();

  return (
    <html lang="en" suppressHydrationWarning={import.meta.env.DEV}>
      <head>
        <HeadContent />
        <style>{`
          html:not(.light, .dark) {
            color-scheme: light dark;
            background-color: light-dark(white, oklch(0.145 0 0));
          }
        `}</style>
        {import.meta.env.VITE_MAIN_INSTANCE === '1' && (
          <>
            <script
              src="https://pa.aelew.dev/js/pa-riSECZHCgWmjtqo3VRd0P.js"
              async
            />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()`
              }}
            />
          </>
        )}
      </head>
      <body className="relative flex min-h-screen flex-col">
        <Providers queryClient={queryClient}>
          <Header />
          <main className="container-layout flex-1">{children}</main>
          <Footer />
        </Providers>
        <Logo className="pointer-events-none fixed top-1/6 left-1/3 -z-50 size-48 opacity-5 select-none sm:size-64 lg:top-1/10 lg:size-128" />
        <Scripts />
      </body>
    </html>
  );
}
