import { Link } from '@tanstack/react-router';
import { ArrowLeftIcon } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function NotFound() {
  return (
    <section className="mx-auto max-w-3xl py-12 sm:py-24">
      <Card className="grid gap-0 py-0 md:grid-cols-[19rem_1fr]">
        <div
          className="bg-primary/5 grid min-h-44 place-items-center border-b bg-[radial-gradient(color-mix(in_oklab,var(--primary)_25%,transparent)_1px,transparent_1px)] bg-size-[16px_16px] bg-center md:border-r md:border-b-0"
          aria-hidden="true"
        >
          <span className="bg-card text-primary before:border-primary/50 after:border-primary/50 relative px-5 py-2 text-7xl leading-none font-semibold tracking-tighter tabular-nums before:absolute before:top-0 before:left-0 before:size-4 before:border-t before:border-l after:absolute after:right-0 after:bottom-0 after:size-4 after:border-r after:border-b sm:text-8xl">
            404
          </span>
        </div>
        <CardContent className="flex flex-col items-start justify-center gap-6 p-6 sm:p-10 md:min-h-68">
          <hgroup className="grid gap-2">
            <h1 className="text-3xl font-semibold tracking-tighter sm:text-4xl">
              <span className="sr-only">404. </span>Page not found
            </h1>
            <p className="text-muted-foreground max-w-xs text-base text-pretty">
              The page may have moved, or the address may have a typo.
            </p>
          </hgroup>
          <Link
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
            to="/"
          >
            <ArrowLeftIcon aria-hidden="true" data-icon="inline-start" />
            Return home
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
