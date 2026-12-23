import { useQuery } from '@tanstack/react-query';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { ChevronDownIcon, InfoIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { DataContextMenu } from '@/components/data-context-menu';
import { Map } from '@/components/map';
import { ToolQueryState } from '@/components/tool-query-state';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { getToolMetadata } from '@/lib/meta';
import { getToolQueryOptions } from '@/lib/query';
import type {
  PhoneLineType,
  PhoneLookupResponse,
  PhoneNetwork
} from '@/types/tools/phone';

export const Route = createFileRoute('/_tool/phone')({
  component: RouteComponent,
  head: ({ match: { search } }) => ({
    meta: getToolMetadata('phone', !!search.q)
  })
});

type PhoneResult = PhoneLookupResponse['data'];

const LINE_TYPE_LABELS: Record<PhoneLineType, string> = {
  landline: 'Landline',
  mobile: 'Mobile',
  landline_or_mobile: 'Landline or mobile',
  toll_free: 'Toll-free',
  premium_rate: 'Premium rate',
  shared_cost: 'Shared cost',
  voip: 'VoIP',
  personal: 'Personal number',
  pager: 'Pager',
  business: 'Business',
  voicemail: 'Voicemail',
  unknown: 'Unknown line type'
};

function getLineTypeLabel(result: PhoneResult) {
  const label = LINE_TYPE_LABELS[result.line_type];

  return result.is_line_type_inferred ? `Likely ${label.toLowerCase()}` : label;
}

function getSummary({ carrier, country, location }: PhoneResult) {
  const place = location?.name ?? country?.name;

  if (carrier && place) {
    return `Issued by ${carrier.name} in ${place}`;
  }
  if (carrier) {
    return `Issued by ${carrier.name}`;
  }
  if (place) {
    return `Issued in ${place}`;
  }

  return 'Not tied to a single place';
}

function getLocalTime(timeZones: Array<string>) {
  const now = new Date();
  const times = new Set(
    timeZones.map((timeZone) =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
        timeZoneName: 'shortOffset',
        timeZone
      }).format(now)
    )
  );

  // numbers that span several offsets have no single local time
  return times.size === 1 ? [...times][0] : null;
}

function formatDate(value: string | null) {
  if (!value) {
    return null;
  }

  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString(
    'en-US',
    { dateStyle: 'medium', timeZone: 'UTC' }
  );
}

function RouteComponent() {
  const { q } = Route.useSearch();

  if (!q) {
    throw notFound();
  }

  return <PhoneResults phone={q} />;
}

function PhoneResults({ phone }: { phone: string }) {
  const query = useQuery(
    getToolQueryOptions<PhoneLookupResponse>('phone', phone)
  );
  const result = query.data?.data;

  if (!result) {
    return <ToolQueryState query={query} />;
  }

  const { latitude, longitude } = result.location ?? {};
  const hasCoordinates = latitude != null && longitude != null;

  return (
    <section className="grid gap-4 md:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-4">
        <PhoneOverview result={result} />
        {result.network && (
          <NetworkDetails
            coordinates={hasCoordinates ? `${latitude}, ${longitude}` : null}
            network={result.network}
          />
        )}
      </div>
      {hasCoordinates && (
        <figure className="grid content-start gap-2">
          <Card className="aspect-square min-h-80 p-1">
            <Map
              key={`${latitude},${longitude}`}
              location={{ latitude, longitude }}
            />
          </Card>
          <figcaption className="text-muted-foreground text-xs">
            Calling area for {result.network?.prefix}
          </figcaption>
        </figure>
      )}
    </section>
  );
}

function PhoneOverview({ result }: { result: PhoneResult }) {
  const { carrier, country, location } = result;
  const localTime = getLocalTime(result.time_zones);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-xl tracking-tight tabular-nums">
            {result.international}
          </CardTitle>
          <Badge variant="secondary">{getLineTypeLabel(result)}</Badge>
        </div>
        <CardDescription>{getSummary(result)}</CardDescription>
      </CardHeader>

      <CardContent className="grid gap-4">
        <DetailsTable
          rows={{
            Carrier: carrier ? (
              <>
                <p>{carrier.name}</p>
                {carrier.legal_name && (
                  <p className="text-muted-foreground whitespace-normal">
                    {carrier.legal_name}
                  </p>
                )}
              </>
            ) : result.is_partial ? (
              'Temporarily unavailable'
            ) : (
              'Unknown'
            ),
            Location: location?.name,
            Country: country && `${country.name} (${result.calling_code})`,
            'Local Time': localTime && (
              <>
                <p>{localTime}</p>
                {result.time_zones.length === 1 && (
                  <p className="text-muted-foreground">
                    {result.time_zones[0].replaceAll('_', ' ')}
                  </p>
                )}
              </>
            ),
            'National Format': (
              <DataContextMenu value={result.national}>
                {result.national}
              </DataContextMenu>
            ),
            'E.164 Format': (
              <DataContextMenu value={result.e164}>
                {result.e164}
              </DataContextMenu>
            )
          }}
        />

        {(carrier || location || result.is_partial) && (
          <p className="text-muted-foreground flex gap-2">
            <InfoIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
              {result.is_partial
                ? "Carrier details aren't available right now. Try again later."
                : 'These details come from when the number was issued. Its owner may have moved or switched carriers since, and the line may not be active.'}
            </span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function NetworkDetails({
  coordinates,
  network
}: {
  coordinates: string | null;
  network: PhoneNetwork;
}) {
  return (
    <Card>
      <Collapsible defaultOpen>
        <CardHeader>
          <CollapsibleTrigger className="group focus-visible:ring-ring/50 flex w-full cursor-pointer items-center justify-between gap-2 text-left outline-none focus-visible:ring-[3px]">
            <CardTitle>Network Details</CardTitle>
            <ChevronDownIcon
              aria-hidden="true"
              className="text-muted-foreground size-4 transition-transform group-data-panel-open:rotate-180 motion-reduce:transition-none"
            />
          </CollapsibleTrigger>
        </CardHeader>
        <CollapsibleContent>
          <CardContent className="pt-4">
            <DetailsTable
              rows={{
                'Number Block': network.prefix,
                'Rate Center': network.rate_center,
                Coordinates: coordinates,
                'Local Incumbent': network.incumbent_carrier,
                Switch: [network.switch_name, network.switch]
                  .filter(Boolean)
                  .join(' · '),
                'Carrier Code (OCN)': network.ocn,
                'Service Area (LATA)': network.lata,
                'In Service Since': formatDate(network.effective_date),
                'Last Updated': formatDate(network.updated_at)
              }}
            />
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

function DetailsTable({ rows }: { rows: Record<string, ReactNode> }) {
  return (
    <Table>
      <TableBody className="[&>tr>td:first-child]:w-[1%] [&>tr>td:first-child]:align-top [&>tr>td:first-child]:font-medium [&>tr>td:first-child]:whitespace-nowrap">
        {Object.entries(rows).map(
          ([label, value]) =>
            value && (
              <TableRow key={label}>
                <TableCell>{label}</TableCell>
                <TableCell>{value}</TableCell>
              </TableRow>
            )
        )}
      </TableBody>
    </Table>
  );
}
