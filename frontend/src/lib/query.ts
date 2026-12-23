import { queryOptions, type UseQueryResult } from '@tanstack/react-query';
import ky, { isHTTPError } from 'ky';

import type { ToolKey } from './meta';

export const api = ky.create({
  prefixUrl: import.meta.env.VITE_API_BASE_URL,
  timeout: 15_000
});

type LookupTool = ToolKey | 'reverse-dns';
type LookupResponse = { data: unknown; emptyMessage?: string };
type EmptyLookupResponse = { data: null; emptyMessage: string };

export type LookupQuery = Pick<
  UseQueryResult<LookupResponse>,
  'status' | 'data'
>;

export function getLookupState({ status, data }: LookupQuery) {
  if (status === 'success' && data?.emptyMessage) {
    return { status: 'empty' as const, message: data.emptyMessage };
  }

  return { status };
}

const EMPTY_ERRORS: Partial<
  Record<LookupTool, { status: number; error: string; message?: string }>
> = {
  dns: { status: 404, error: 'Domain not found' },
  whois: { status: 404, error: 'Domain not found' },
  phone: {
    status: 400,
    error: 'Phone number is invalid',
    message: 'Check the number and country code, then try again.'
  }
};

async function fetchLookup<T extends LookupResponse>(
  tool: LookupTool,
  q?: string
): Promise<T | EmptyLookupResponse> {
  try {
    return await api
      .get(`v1/resolve/${tool}`, { searchParams: { q } })
      .json<T>();
  } catch (error) {
    const emptyError = EMPTY_ERRORS[tool];

    if (
      emptyError &&
      isHTTPError(error) &&
      error.response.status === emptyError.status
    ) {
      const body = await error.response
        .clone()
        .json()
        .catch(() => null);

      if (
        body !== null &&
        typeof body === 'object' &&
        'error' in body &&
        body.error === emptyError.error
      ) {
        return {
          data: null,
          emptyMessage: emptyError.message ?? emptyError.error
        };
      }
    }

    throw error;
  }
}

function selectLookupResponse<T extends LookupResponse>(
  tool: LookupTool,
  response: T | EmptyLookupResponse
) {
  const { data } = response;

  if (tool === 'subdomains' && Array.isArray(data) && data.length === 0) {
    return { data: null, emptyMessage: 'No subdomains found' };
  }

  if (
    tool === 'dns' &&
    data !== null &&
    typeof data === 'object' &&
    Object.values(data).every(
      (records) => Array.isArray(records) && records.length === 0
    )
  ) {
    return { data: null, emptyMessage: 'No DNS records found' };
  }

  return response;
}

export function getToolQueryOptions<T extends LookupResponse>(
  tool: LookupTool,
  q?: string
) {
  return queryOptions({
    enabled: !!q,
    queryKey: [tool, q],
    queryFn: () => fetchLookup<T>(tool, q),
    select: (response) => selectLookupResponse(tool, response)
  });
}
