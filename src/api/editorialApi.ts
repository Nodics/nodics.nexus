import { editorialDetailRoute } from '../editorial/editorialRoutes';
import { requestNodicsJson, type NodicsClientInput } from './nodicsClient';

export interface NexusEditorialArticle {
  readonly siteCode?: string;
  readonly localeCode?: string;
  readonly articleCode?: string;
  readonly author?: string;
  readonly contentTypeCode?: string;
  readonly slug?: string;
  readonly title?: string;
  readonly summary?: string;
  readonly body?: string;
  readonly href?: string;
  readonly publishedAt?: string;
  readonly imageAlt?: string;
  readonly referenceImageCode?: string;
  readonly special?: boolean;
  readonly specialFrom?: string;
  readonly specialLabel?: string;
  readonly specialRank?: number;
  readonly specialUntil?: string;
  readonly specialVariant?: string;
  readonly takeaways?: readonly string[];
}

function stringValue(
  input: Record<string, unknown>,
  ...keys: readonly string[]
): string | undefined {
  for (const key of keys) {
    const value = input[key];
    if (typeof value === 'string' && value) return value;
  }
  return undefined;
}

function bodyText(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return undefined;
  const record = value as Record<string, unknown>;
  const blocks = Array.isArray(record.blocks) ? record.blocks : [];
  const text = blocks
    .map((block) =>
      block && typeof block === 'object' && !Array.isArray(block)
        ? (block as Record<string, unknown>).text
        : undefined,
    )
    .filter((item): item is string => typeof item === 'string' && Boolean(item))
    .join('\n\n');
  return text || undefined;
}

function approvedByline(input: Record<string, unknown>): string | undefined {
  const { authorCodes, authors } = input;
  if (
    !Array.isArray(authorCodes) ||
    !Array.isArray(authors) ||
    !authors.length ||
    authors.length > 20 ||
    authors.length !== authorCodes.length ||
    new Set(authorCodes).size !== authorCodes.length
  )
    return undefined;
  const names: string[] = [];
  for (const [index, entry] of authors.entries()) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry))
      return undefined;
    const { code, displayName } = entry as Record<string, unknown>;
    if (
      Object.keys(entry).length !== 2 ||
      typeof code !== 'string' ||
      code !== authorCodes[index] ||
      !/^[A-Za-z][A-Za-z0-9._-]{0,127}$/.test(code) ||
      typeof displayName !== 'string' ||
      !displayName ||
      displayName !== displayName.trim() ||
      displayName.length > 256 ||
      [...displayName].some(
        (c) =>
          c.charCodeAt(0) < 32 ||
          (c.charCodeAt(0) >= 127 && c.charCodeAt(0) <= 159),
      )
    )
      return undefined;
    names.push(displayName);
  }
  return names.join(
    typeof input.localeCode === 'string' && input.localeCode.startsWith('ar')
      ? '، '
      : ', ',
  );
}

function article(value: unknown): NexusEditorialArticle | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return undefined;
  const input = value as Record<string, unknown>;
  const slug = stringValue(input, 'slug');
  const optional = <K extends keyof NexusEditorialArticle>(
    key: K,
    candidate: NexusEditorialArticle[K] | undefined,
  ): Partial<NexusEditorialArticle> =>
    candidate === undefined ? {} : { [key]: candidate };
  return {
    ...optional('articleCode', stringValue(input, 'articleCode')),
    ...optional('author', approvedByline(input)),
    ...optional('siteCode', stringValue(input, 'siteCode')),
    ...optional('localeCode', stringValue(input, 'localeCode')),
    ...optional('body', bodyText(input.body)),
    ...optional('publishedAt', stringValue(input, 'publishFrom')),
    ...optional('contentTypeCode', stringValue(input, 'contentTypeCode')),
    ...optional('href', slug ? `/articles/${slug}` : undefined),
    ...optional('imageAlt', stringValue(input, 'imageAlt')),
    ...optional(
      'referenceImageCode',
      stringValue(input, 'referenceImageCode', 'featuredMediaCode'),
    ),
    ...optional(
      'special',
      typeof input.special === 'boolean' ? input.special : undefined,
    ),
    ...optional('specialFrom', stringValue(input, 'specialFrom')),
    ...optional('specialLabel', stringValue(input, 'specialLabel')),
    ...optional(
      'specialRank',
      typeof input.specialRank === 'number' &&
        Number.isFinite(input.specialRank)
        ? input.specialRank
        : undefined,
    ),
    ...optional('specialUntil', stringValue(input, 'specialUntil')),
    ...optional('specialVariant', stringValue(input, 'specialVariant')),
    ...optional('slug', slug),
    ...optional('summary', stringValue(input, 'summary')),
    ...optional(
      'takeaways',
      Array.isArray(input.takeaways)
        ? input.takeaways.filter(
            (item): item is string => typeof item === 'string' && Boolean(item),
          )
        : undefined,
    ),
    ...optional('title', stringValue(input, 'title')),
  };
}

/** Request the public Editorial snapshot for an article, respecting withdrawal. */
export async function getEditorialArticle(
  input: NodicsClientInput & {
    readonly siteCode: string;
    readonly localeCode: string;
    readonly channel: string;
    readonly slug: string;
  },
): Promise<NexusEditorialArticle | undefined> {
  const path = new URL(
    `v0/delivery/articles/${encodeURIComponent(input.slug)}`,
    `${input.baseUrl}/`,
  );
  path.searchParams.set('siteCode', input.siteCode);
  path.searchParams.set('localeCode', input.localeCode);
  path.searchParams.set('channel', input.channel);
  const response = await requestNodicsJson<unknown>({
    ...input,
    path: path.pathname + path.search,
  });
  return article(response);
}

/** Retrieve published articles for the requested site and language. */
export async function listEditorialArticles(
  input: NodicsClientInput & {
    readonly siteCode: string;
    readonly localeCode: string;
    readonly channel: string;
    readonly contentTypeCode?: string;
    readonly limit?: number;
  },
): Promise<readonly NexusEditorialArticle[]> {
  const articlePath = input.contentTypeCode
    ? `v0/delivery/types/${encodeURIComponent(input.contentTypeCode)}/articles`
    : 'v0/delivery/articles';
  const path = new URL(articlePath, `${input.baseUrl}/`);
  path.searchParams.set('siteCode', input.siteCode);
  path.searchParams.set('localeCode', input.localeCode);
  path.searchParams.set('channel', input.channel);
  path.searchParams.set('limit', String(input.limit || 8));
  const response = await requestNodicsJson<{
    readonly items?: readonly unknown[];
  }>({ ...input, path: path.pathname + path.search });
  return (response.items || [])
    .map(article)
    .filter((item): item is NexusEditorialArticle =>
      Boolean(
        item?.articleCode &&
        (item.contentTypeCode === 'BLOG' || item.contentTypeCode === 'NEWS') &&
        item.slug &&
        editorialDetailRoute(
          (item.contentTypeCode === 'BLOG' ? '/blog/' : '/news/') + item.slug,
        ) &&
        item.title &&
        item.siteCode === input.siteCode &&
        item.localeCode === input.localeCode &&
        (!input.contentTypeCode ||
          item.contentTypeCode === input.contentTypeCode),
      ),
    )
    .slice(0, input.limit || 8);
}
