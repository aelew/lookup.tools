import { useQuery } from '@tanstack/react-query';

import { DataContextMenu } from '@/components/data-context-menu';
import { ToolQueryState } from '@/components/tool-query-state';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { getToolQueryOptions } from '@/lib/query';

interface ReverseDNSResponse {
  data: {
    name: string;
    records: Array<{ hostname: string; ttl: number }>;
  };
}

export function ReverseDNSCard({ address }: { address: string }) {
  const query = useQuery(
    getToolQueryOptions<ReverseDNSResponse>('reverse-dns', address)
  );
  const result = query.data?.data;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Reverse DNS</CardTitle>
          {result && (
            <CardDescription className="font-mono break-all">
              {result.name}
            </CardDescription>
          )}
        </CardHeader>
        {result && (
          <CardContent>
            {result.records.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hostname</TableHead>
                    <TableHead className="text-right">TTL</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.records.map(({ hostname, ttl }) => (
                    <TableRow key={hostname}>
                      <TableCell>
                        <DataContextMenu type="domain" value={hostname}>
                          {hostname}
                        </DataContextMenu>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {ttl}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-muted-foreground text-sm">
                No PTR records found.
              </p>
            )}
          </CardContent>
        )}
      </Card>
      {!result && <ToolQueryState query={query} />}
    </>
  );
}
