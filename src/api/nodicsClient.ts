/** Preserves HTTP evidence for public route handling without parsing error text. */
export class NodicsApiError extends Error {
  constructor(readonly status: number) {
    super(`Nodics API returned HTTP ${status}`);
    this.name = 'NodicsApiError';
  }
}

export interface NodicsClientInput {
  readonly baseUrl: string;
  readonly enterpriseCode: string;
  readonly timeoutMs: number;
  readonly signal?: AbortSignal;
}

/** Allocates a fresh browser operation identity for an independent request. */
export function nexusRequestId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    return `nexus-${crypto.randomUUID()}`;
  return `nexus-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function endpoint(baseUrl: string, path: string): URL {
  if (path.startsWith('/')) return new URL(path, baseUrl);
  return new URL(path, baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
}

/** Reject conflicting owner evidence before projecting public content or an intake receipt. */
export function isNodicsResponse(
  value: unknown,
): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const body = value as Record<string, unknown>;
  return (
    body.success !== false &&
    body.failed !== true &&
    body.acknowledged !== false &&
    !body.error &&
    !(typeof body.code === 'string' && body.code.startsWith('ERR_')) &&
    (body.errors === undefined ||
      (Array.isArray(body.errors) && !body.errors.length)) &&
    !('data' in body && 'result' in body)
  );
}

/** Request a JSON response through the configured public API and surface failures. */
export async function requestNodicsJson<T>(
  input: NodicsClientInput & {
    readonly path: string;
    readonly method?: 'GET' | 'POST';
    readonly body?: unknown;
    readonly headers?: Record<string, string>;
  },
  fetchImplementation: typeof fetch = fetch,
): Promise<T> {
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(
    () => controller.abort(),
    input.timeoutMs,
  );
  const abort = () => controller.abort();
  input.signal?.addEventListener('abort', abort, { once: true });
  try {
    const response = await fetchImplementation(
      endpoint(input.baseUrl, input.path),
      {
        body: input.body === undefined ? undefined : JSON.stringify(input.body),
        cache: 'no-store',
        credentials: 'omit',
        headers: {
          Accept: 'application/json',
          'x-correlation-id':
            input.headers?.['x-correlation-id'] || nexusRequestId(),
          'x-enterprise-code': input.enterpriseCode,
          ...(input.body === undefined
            ? {}
            : { 'content-type': 'application/json' }),
          ...(input.headers || {}),
        },
        method: input.method || 'GET',
        redirect: 'error',
        signal: controller.signal,
      },
    );
    const payload: unknown = await response.json().catch(() => undefined);
    if (!response.ok) throw new NodicsApiError(response.status);
    if (!isNodicsResponse(payload))
      throw new Error('Nodics API returned an invalid response envelope');
    return (
      'data' in payload
        ? payload.data
        : 'result' in payload
          ? payload.result
          : payload
    ) as T;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Nodics API timed out');
    throw error instanceof Error ? error : new Error('Nodics API failed');
  } finally {
    globalThis.clearTimeout(timeout);
    input.signal?.removeEventListener('abort', abort);
  }
}
