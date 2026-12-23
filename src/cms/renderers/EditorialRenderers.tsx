import { useRetryButton } from '../../components/useRetryButton';
import { PublicationImage } from '../PublicationImage';
import { useEffect, useMemo, useState } from 'react';
import { EditorialArticlePage } from '../../editorial/EditorialArticlePage';
import { editorialDetailRoute } from '../../editorial/editorialRoutes';
import { nexusLocaleHref } from '../../runtime/nexusUi';

import {
  listEditorialArticles,
  type NexusEditorialArticle,
} from '../../api/editorialApi';
import { useOptionalNexusRuntimeConfig } from '../../runtime/NexusRuntimeConfigContext';
import { mediaImageSource } from '../referenceImages';
import type { CmsComponentContract } from '../cmsContract';
import { safeHref, strings, text } from './propertyReaders';

type Props = { readonly component: CmsComponentContract };
type Article = Record<string, unknown>;
const noArticles: readonly Article[] = [];
type ViewMode = 'grid' | 'list';
type SortMode = 'latest' | 'oldest' | 'title';

function listingHref(article: NexusEditorialArticle): string | undefined {
  if (!article.slug) return article.href;
  return article.contentTypeCode === 'BLOG'
    ? `/blog/${article.slug}`
    : `/news/${article.slug}`;
}

function articleDate(article: Article): number {
  const value = text(article, 'date') || text(article, 'publishedAt');
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

function articleTags(article: Article): readonly string[] {
  return strings(article, 'tags');
}

function numberValue(article: Article, key: string, fallback = 0): number {
  const value = article[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function booleanValue(article: Article, key: string): boolean {
  const value = article[key];
  return value === true || value === 'true';
}

function isWithinWindow(article: Article): boolean {
  const now = Date.now();
  const from = text(article, 'specialFrom');
  const until = text(article, 'specialUntil');
  const fromTime = from ? Date.parse(from) : Number.NaN;
  const untilTime = until ? Date.parse(until) : Number.NaN;
  return (
    (!from || (Number.isFinite(fromTime) && fromTime <= now)) &&
    (!until || (Number.isFinite(untilTime) && untilTime >= now))
  );
}

function isSpecialArticle(article: Article): boolean {
  return booleanValue(article, 'special') && isWithinWindow(article);
}

function specialRank(article: Article): number {
  return numberValue(article, 'specialRank', 9999);
}

function articleSearchText(article: Article): string {
  return [
    text(article, 'contentTypeCode'),
    text(article, 'category'),
    text(article, 'title'),
    text(article, 'summary'),
    text(article, 'author'),
    ...articleTags(article),
  ]
    .join(' ')
    .toLowerCase();
}

function displayDate(article: Article): string {
  const value = text(article, 'date') || text(article, 'publishedAt');
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return value;
  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(time));
}

const ArticleCard = ({
  cmsBaseUrl,
  article,
  viewMode = 'grid',
}: {
  readonly cmsBaseUrl?: string | undefined;
  readonly article: Article;
  readonly viewMode?: ViewMode;
}) => {
  const href = safeHref(text(article, 'href') || text(article, 'slug'));
  const source = mediaImageSource(
    text(article, 'referenceImageCode'),
    cmsBaseUrl,
  );
  const tags = articleTags(article).slice(0, 4);
  const label = text(article, 'contentTypeCode', 'Article');
  return (
    <article className={`editorial-card editorial-card-${viewMode}`}>
      {source ? (
        <a className="editorial-card-media" href={href || '#'}>
          <PublicationImage
            src={source}
            alt={text(article, 'imageAlt')}
            loading="lazy"
          />
          <span>{text(article, 'category', label)}</span>
        </a>
      ) : null}
      <div className="editorial-card-copy">
        <div className="editorial-card-meta">
          <span>{label}</span>
          {text(article, 'author') ? (
            <span>{text(article, 'author')}</span>
          ) : null}
          {displayDate(article) ? <span>{displayDate(article)}</span> : null}
        </div>
        <h3>{text(article, 'title')}</h3>
        <p>{text(article, 'summary')}</p>
        {tags.length ? (
          <div className="editorial-card-tags">
            {tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        ) : null}
        {href ? <a href={href}>Read article</a> : null}
      </div>
    </article>
  );
};

const SpecialBand = ({
  articles,
  cmsBaseUrl,
  viewMode,
}: {
  readonly articles: readonly Article[];
  readonly cmsBaseUrl?: string | undefined;
  readonly viewMode: ViewMode;
}) =>
  articles.length ? (
    <div className="editorial-special-band" aria-label="Special highlights">
      <div className="editorial-special-intro">
        <span>Special</span>
        <h3>Highlighted by the Nodics team</h3>
        <p>
          Business users can mark important news or blog posts as special from
          Axis. Nexus reads that backend-managed flag and promotes the item
          here.
        </p>
      </div>
      <div className="editorial-special-grid">
        {articles.map((article, index) => (
          <div
            className={`editorial-special-card editorial-special-${text(
              article,
              'specialVariant',
              'gold',
            )}`}
            key={`${text(article, 'code')}-special-${index}`}
          >
            <span className="editorial-special-label">
              {text(article, 'specialLabel', 'Featured')}
            </span>
            <ArticleCard
              article={article}
              cmsBaseUrl={cmsBaseUrl}
              viewMode={viewMode}
            />
          </div>
        ))}
      </div>
    </div>
  ) : null;

const Listing = ({
  component,
  className = '',
}: Props & { className?: string }) => {
  const runtime = useOptionalNexusRuntimeConfig();
  const p = component.properties;
  const contentTypeCode = text(p, 'contentTypeCode');
  const [attempt, setAttempt] = useState(0);
  const identity = JSON.stringify([
    runtime?.config,
    runtime?.mapping.siteCode,
    contentTypeCode,
    attempt,
  ]);
  const [delivery, setDelivery] = useState<{
    identity: string;
    articles?: readonly Article[];
  }>();
  const current = delivery?.identity === identity ? delivery : undefined;
  const retryButton = useRetryButton(!current, () => {
    setAttempt((value) => value + 1);
  });
  const configuredDefaultView =
    text(p, 'defaultView') === 'list' ? 'list' : 'grid';
  const [viewMode, setViewMode] = useState<ViewMode>(configuredDefaultView);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const cmsBaseUrl = runtime?.config.endpoints.cms;
  const liveListingAvailable = Boolean(
    runtime?.config.endpoints.editorial &&
    runtime.mapping.siteCode &&
    runtime.config.defaultLocale &&
    runtime.config.channel &&
    runtime.config.enterpriseCode &&
    runtime.config.requestTimeoutMs &&
    contentTypeCode,
  );
  useEffect(() => {
    const editorialBaseUrl = runtime?.config.endpoints.editorial;
    const siteCode = runtime?.mapping.siteCode;
    const localeCode = runtime?.config.defaultLocale;
    const channel = runtime?.config.channel;
    const enterpriseCode = runtime?.config.enterpriseCode;
    const requestTimeoutMs = runtime?.config.requestTimeoutMs;
    if (!liveListingAvailable) return undefined;
    const controller = new AbortController();
    listEditorialArticles({
      baseUrl: editorialBaseUrl ?? '',
      channel: channel ?? '',
      contentTypeCode,
      enterpriseCode: enterpriseCode ?? '',
      limit: 48,
      localeCode: localeCode ?? '',
      signal: controller.signal,
      siteCode: siteCode ?? '',
      timeoutMs: requestTimeoutMs ?? 10_000,
    })
      .then((articles) => {
        if (!controller.signal.aborted) {
          setDelivery({
            identity,
            articles: articles.map((article) => ({
              ...article,
              code: article.articleCode,
              href: listingHref(article),
            })),
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setDelivery({ identity });
        }
      });
    return () => controller.abort();
  }, [contentTypeCode, liveListingAvailable, runtime, identity]);
  const articles = current?.articles ?? noArticles;
  const categories = useMemo(
    () =>
      Array.from(
        new Set(
          articles.map((article) => text(article, 'category')).filter(Boolean),
        ),
      ).sort((first, second) => first.localeCompare(second)),
    [articles],
  );
  const visibleArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return articles
      .filter((article) =>
        category === 'all' ? true : text(article, 'category') === category,
      )
      .filter((article) =>
        normalizedQuery
          ? articleSearchText(article).includes(normalizedQuery)
          : true,
      )
      .sort((first, second) => {
        if (sortMode === 'title')
          return text(first, 'title').localeCompare(text(second, 'title'));
        const direction = sortMode === 'oldest' ? 1 : -1;
        return (articleDate(first) - articleDate(second)) * direction;
      });
  }, [articles, category, query, sortMode]);
  const specialArticles = visibleArticles
    .filter(isSpecialArticle)
    .sort((first, second) => {
      const rankDelta = specialRank(first) - specialRank(second);
      return rankDelta || articleDate(second) - articleDate(first);
    });
  const regularArticles = visibleArticles.filter(
    (article) => !isSpecialArticle(article),
  );
  const featuredArticle = viewMode === 'list' ? regularArticles[0] : undefined;
  const remainingArticles =
    viewMode === 'list' ? regularArticles.slice(1) : regularArticles;

  return (
    <section
      className={`editorial-section editorial-index ${className}`.trim()}
      aria-labelledby={`${component.code}-title`}
    >
      <div className="section-wrap">
        <div className="editorial-index-heading">
          <header className="section-heading">
            <p className="eyebrow">{text(p, 'kicker')}</p>
            <h2 id={`${component.code}-title`}>{text(p, 'heading')}</h2>
          </header>
          {text(p, 'body') ? <p>{text(p, 'body')}</p> : null}
        </div>

        <div className="editorial-index-toolbar">
          <label className="editorial-search">
            <span>Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={text(p, 'searchPlaceholder', 'Search articles')}
              type="search"
            />
          </label>
          <label>
            <span>Category</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Sort</span>
            <select
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
            >
              <option value="latest">Latest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title A-Z</option>
            </select>
          </label>
          <div className="editorial-view-toggle" aria-label="View mode">
            <button
              className={viewMode === 'grid' ? 'is-active' : ''}
              type="button"
              onClick={() => setViewMode('grid')}
            >
              Grid
            </button>
            <button
              className={viewMode === 'list' ? 'is-active' : ''}
              type="button"
              onClick={() => setViewMode('list')}
            >
              List
            </button>
          </div>
        </div>

        <div className="editorial-index-summary">
          <span>
            {visibleArticles.length}{' '}
            {visibleArticles.length === 1 ? 'item' : 'items'}
          </span>
          <span>{text(p, 'contentTypeCode', 'EDITORIAL')}</span>
        </div>

        <SpecialBand
          articles={specialArticles}
          cmsBaseUrl={cmsBaseUrl}
          viewMode={viewMode}
        />

        {featuredArticle ? (
          <div className="editorial-featured-panel">
            <ArticleCard
              article={featuredArticle}
              cmsBaseUrl={cmsBaseUrl}
              viewMode="list"
            />
          </div>
        ) : visibleArticles.length === 0 ? (
          <div className="editorial-empty-state">
            <p>
              {runtime &&
              (!liveListingAvailable || (current && !current.articles))
                ? runtime.config.defaultLocale.startsWith('ar')
                  ? 'المقالات غير متاحة مؤقتًا.'
                  : 'Articles are temporarily unavailable.'
                : runtime && !current
                  ? runtime.config.defaultLocale.startsWith('ar')
                    ? 'جارٍ جلب المقالات…'
                    : 'Loading published articles…'
                  : text(
                      p,
                      'emptyMessage',
                      'No articles matched your filters.',
                    )}
            </p>
            {liveListingAvailable && current && !current.articles ? (
              <button type="button" {...retryButton}>
                {runtime?.config.defaultLocale.startsWith('ar')
                  ? 'حاول مرة أخرى'
                  : 'Try again'}
              </button>
            ) : null}
          </div>
        ) : null}

        {remainingArticles.length ? (
          <div className={`editorial-grid editorial-grid-${viewMode}`}>
            {remainingArticles.map((article, index) => (
              <ArticleCard
                cmsBaseUrl={cmsBaseUrl}
                article={article}
                viewMode={viewMode}
                key={`${text(article, 'code')}-${index}`}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
};

/** List published editorial entries for the current section. */
export function EditorialListingRenderer(props: Props) {
  return <Listing {...props} />;
}

/** Present an article summary and its reader link. */
export function EditorialCardRenderer({ component }: Props) {
  const runtime = useOptionalNexusRuntimeConfig();
  const route = articleReference(component);
  if (!runtime || !route) return null;
  return (
    <EditorialArticlePage
      config={runtime.config}
      mapping={runtime.mapping}
      route={route}
      renderArticle={(article) => (
        <ArticleCard
          article={{
            ...article,
            href: nexusLocaleHref(
              listingHref(article) || '',
              runtime.config.defaultLocale,
            ),
          }}
          cmsBaseUrl={runtime.config.endpoints.cms}
        />
      )}
    />
  );
}

/** Display the featured published article. */
export function EditorialFeaturedRenderer(props: Props) {
  return <Listing {...props} className="editorial-featured" />;
}

/** Show the most recent articles available to the reader. */
export function EditorialLatestRenderer(props: Props) {
  return <Listing {...props} className="editorial-latest" />;
}

/** Render editorial categories and topic navigation. */
export function EditorialTaxonomyRenderer(props: Props) {
  return <Listing {...props} className="editorial-taxonomy" />;
}

/** Present the author information supplied for publication. */
export function EditorialAuthorRenderer(props: Props) {
  return <Listing {...props} className="editorial-author" />;
}

/** Offer related published articles for the current reader context. */
export function EditorialRelatedRenderer(props: Props) {
  return <Listing {...props} className="editorial-related" />;
}

/** Display the articles associated with the selected series. */
export function EditorialSeriesRenderer(props: Props) {
  return <Listing {...props} className="editorial-series" />;
}

function articleReference(component: CmsComponentContract) {
  const props = component.properties;
  const href = text(props, 'href');
  const type = text(props, 'contentTypeCode');
  const slug = text(props, 'slug');
  return (
    editorialDetailRoute(href) ??
    (slug && (type === 'BLOG' || type === 'NEWS')
      ? editorialDetailRoute((type === 'BLOG' ? '/blog/' : '/news/') + slug)
      : undefined)
  );
}

/** Present the selected public article and its published metadata. */
export function EditorialDetailRenderer({ component }: Props) {
  const runtime = useOptionalNexusRuntimeConfig();
  const route =
    editorialDetailRoute(window.location.pathname) ??
    articleReference(component);
  if (!runtime || !route) return null;
  return (
    <EditorialArticlePage
      config={runtime.config}
      mapping={runtime.mapping}
      route={route}
    />
  );
}
