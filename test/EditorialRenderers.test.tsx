import { PublicationImage } from '../src/cms/PublicationImage';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CmsComponentRenderer } from '../src/cms/RendererRegistry';
import type { CmsComponentContract } from '../src/cms/cmsContract';
import { NexusRuntimeConfigContext } from '../src/runtime/NexusRuntimeConfigContext';
import type {
  NexusHostMapping,
  NexusRuntimeConfig,
} from '../src/runtime/runtimeConfig';

const component = (
  renderer: string,
  properties: Record<string, unknown>,
): CmsComponentContract => ({
  code: 'editorial',
  typeCode: 'editorialType',
  active: true,
  renderer,
  rendererContractVersion: 1,
  rendererChannels: ['web'],
  rendererDeprecated: false,
  properties,
  slot: 'main',
  index: 0,
  components: [],
});

const runtimeConfig: NexusRuntimeConfig = {
  axisBaseUrl: 'http://localhost:3100',
  platformBaseUrl: 'http://localhost:4300',
  endpoints: {
    cms: 'http://localhost:4314/nodics/cms',
    editorial: 'http://localhost:4314/nodics/editorial',
  },
  enterpriseCode: 'default',
  defaultLocale: 'en',
  channel: 'web',
  clientContractVersion: 1,
  requestTimeoutMs: 5000,
  hostMappings: [],
};

const runtimeMapping: NexusHostMapping = {
  hosts: ['localhost'],
  siteCode: 'nexusCorporateSite',
  experience: 'corporate',
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Editorial renderers', () => {
  it.each([
    'nexus.component.news-carousel',
    'nexus.component.blog-carousel',
    'nexus.editorial.listing',
    'nexus.editorial.detail',
    'nexus.editorial.card',
  ])('suppresses %s without a selected runtime', (renderer) => {
    const row = {
      title: 'Unpublished CMS copy',
      summary: 'Private summary',
      href: '/news/held',
    };
    render(
      <CmsComponentRenderer
        channel="web"
        component={component(renderer, {
          ...row,
          items: [row],
          articles: [row],
        })}
      />,
    );
    expect(screen.queryByText(row.title)).toBeNull();
    expect(screen.queryByText(row.summary)).toBeNull();
    expect(document.querySelector('a[href="/news/held"]')).toBeNull();
  });

  it.each(['error', 'one-pixel'])(
    'keeps a published article accessible after optional media %s',
    async (failure) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({
            result: {
              items: [
                {
                  siteCode: runtimeMapping.siteCode,
                  localeCode: 'en',
                  articleCode: 'article',
                  slug: 'published',
                  contentTypeCode: 'NEWS',
                  title: 'Published article',
                  featuredMediaCode: 'nodicsFeaturesArchitecture',
                  imageAlt: 'Article preview',
                },
              ],
            },
          }),
        ),
      );
      const { container } = render(
        <NexusRuntimeConfigContext.Provider
          value={{ config: runtimeConfig, mapping: runtimeMapping }}
        >
          <CmsComponentRenderer
            channel="web"
            component={component('nexus.component.news-carousel', {
              href: '/news',
              linkLabel: 'View all news',
            })}
          />
        </NexusRuntimeConfigContext.Provider>,
      );
      const image = await screen.findByRole('img', { name: 'Article preview' });
      if (failure === 'error') fireEvent.error(image);
      else {
        Object.defineProperties(image, {
          naturalWidth: { value: 1 },
          naturalHeight: { value: 1 },
        });
        fireEvent.load(image);
      }
      expect(container.querySelector('.blog-publication-image')).toBeNull();
      expect(
        screen.getByRole('link', { name: 'Published article' }),
      ).toHaveAttribute('href', '/news/published');
      expect(
        screen.getByRole('link', { name: 'View all news' }),
      ).toHaveAttribute('href', '/news');
    },
  );

  it('suppresses CMS-authored home editorial items when the owner returns an empty article list', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          result: { items: [], limit: 4 },
          responseCode: '200',
        }),
        { status: 200 },
      ),
    );

    render(
      <NexusRuntimeConfigContext.Provider
        value={{ config: runtimeConfig, mapping: runtimeMapping }}
      >
        <CmsComponentRenderer
          channel="web"
          component={component('nexus.component.news-carousel', {
            kicker: 'News',
            heading: 'Latest news',
            href: '/news',
            linkLabel: 'View all news',
            items: [
              {
                label: 'News',
                title: 'Backend-owned fallback news',
                summary: 'A safe fallback summary.',
                href: '/news/backend-owned-fallback-news',
                linkLabel: 'Read news',
              },
            ],
          })}
        />
      </NexusRuntimeConfigContext.Provider>,
    );

    expect(
      screen.getByRole('heading', { name: 'Latest news' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: 'Backend-owned fallback news' }),
    ).toBeNull();
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledTimes(1));
    expect(
      screen.queryByRole('link', { name: 'Backend-owned fallback news' }),
    ).toBeNull();
  });

  it('removes a previous News listing while the selected Site changes and rejects foreign results', async () => {
    const item = {
      articleCode: 'owner-article',
      title: 'Original published title',
      siteCode: 'nexusCorporateSite',
      localeCode: 'en',
      contentTypeCode: 'NEWS',
      slug: 'original-story',
    };
    let release!: (v: Response) => void;
    const fetcher = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: { items: [item] } })),
      )
      .mockImplementation(
        () =>
          new Promise((r) => {
            release = r;
          }),
      );
    const view = (siteCode: string) => (
      <NexusRuntimeConfigContext.Provider
        value={{
          config: runtimeConfig,
          mapping: { ...runtimeMapping, siteCode },
        }}
      >
        <CmsComponentRenderer
          channel="web"
          component={component('nexus.editorial.listing', {
            contentTypeCode: 'NEWS',
            articles: [{ title: 'Unpublished CMS suggestion' }],
          })}
        />
      </NexusRuntimeConfigContext.Provider>
    );
    const { rerender } = render(view(runtimeMapping.siteCode));
    expect(
      await screen.findByRole('heading', { name: 'Original published title' }),
    ).toBeVisible();
    rerender(view('otherSite'));
    expect(screen.queryByText('Original published title')).toBeNull();
    expect(screen.queryByText('Unpublished CMS suggestion')).toBeNull();
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    release(new Response(JSON.stringify({ result: { items: [item] } })));
    expect(
      await screen.findByText('No articles matched your filters.'),
    ).toBeVisible();
    expect(screen.queryByText('Original published title')).toBeNull();
  });
  it('shows the full owner-approved quote and ignores unverified CMS attribution', async () => {
    const longQuote =
      'Nodics gives enterprise teams a reusable foundation for platform capability, delivery governance, operational visibility, and AI-assisted implementation while still allowing each customer project to own its journey-specific extensions, integrations, content, and release decisions. The value is not only speed; it is the ability to keep architecture boundaries visible, make backend contracts inspectable, and move from prototype energy into a maintainable production platform without rebuilding the same controls every time.';

    expect(longQuote.length).toBeGreaterThan(500);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          result: [
            {
              publicText: longQuote,
              attribution: { name: 'Approved speaker' },
            },
          ],
        }),
        { status: 200 },
      ),
    );
    render(
      <NexusRuntimeConfigContext.Provider
        value={{
          config: {
            ...runtimeConfig,
            endpoints: {
              ...runtimeConfig.endpoints,
              engagement: 'https://engagement.example/nodics/engagementApi',
            },
          },
          mapping: runtimeMapping,
        }}
      >
        <CmsComponentRenderer
          channel="web"
          component={component('nexus.component.testimonials', {
            items: [
              {
                quote: 'Unverified source',
                name: 'Unverified speaker',
                avatarReferenceImageCode: 'private-portrait',
              },
            ],
          })}
        />
      </NexusRuntimeConfigContext.Provider>,
    );
    expect(screen.queryByText('Unverified speaker')).toBeNull();
    expect(await screen.findByText(`“${longQuote}”`)).toBeVisible();
    expect(screen.getByText('Approved speaker')).toBeVisible();
    expect(screen.queryByText('Unverified speaker')).toBeNull();
    expect(screen.queryByRole('img', { name: /star/i })).toBeNull();
  });

  it('renders an embedded card from the owner and escapes its text', async () => {
    const title = '<script>alert(1)</script>';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          result: {
            siteCode: runtimeMapping.siteCode,
            localeCode: 'en',
            articleCode: 'example',
            slug: 'example',
            contentTypeCode: 'NEWS',
            title,
            body: 'Verified body',
          },
        }),
      ),
    );
    render(
      <NexusRuntimeConfigContext.Provider
        value={{ config: runtimeConfig, mapping: runtimeMapping }}
      >
        <CmsComponentRenderer
          channel="web"
          component={component('nexus.editorial.card', {
            href: '/news/example',
            title: 'Unpublished CMS copy',
          })}
        />
      </NexusRuntimeConfigContext.Provider>,
    );
    expect(await screen.findByText(title)).toBeVisible();
    expect(screen.queryByText('Unpublished CMS copy')).toBeNull();
    expect(document.querySelector('script')).toBeNull();
  });

  it('shows the current published Editorial body even when it is shorter than older CMS copy', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          result: {
            siteCode: 'nexusCorporateSite',
            articleCode: 'reviewed-blog',
            localeCode: 'en',
            body: { blocks: [{ text: 'Short live detail.' }] },
            contentTypeCode: 'BLOG',
            slug: 'architecture-story',
            summary: 'Live summary',
            title: 'Architecture story',
          },
          responseCode: '200',
        }),
        { status: 200 },
      ),
    );
    window.history.pushState({}, '', '/blog/architecture-story');

    const richCmsBody =
      'This is the richer CMS-authored detail copy that explains architecture, ownership, governance, observability, resilience, and production readiness in enough depth for a public Nodics article.';

    render(
      <NexusRuntimeConfigContext.Provider
        value={{ config: runtimeConfig, mapping: runtimeMapping }}
      >
        <CmsComponentRenderer
          channel="web"
          component={component('nexus.editorial.detail', {
            bodyText: richCmsBody,
            contentTypeCode: 'BLOG',
            summary: 'CMS summary',
            title: 'Architecture story',
          })}
        />
      </NexusRuntimeConfigContext.Provider>,
    );

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalledTimes(1));

    expect(screen.getByText('Short live detail.')).toBeInTheDocument();
    expect(screen.queryByText(richCmsBody)).toBeNull();
  });
});

it('keeps the requested Arabic locale on live Editorial detail links', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        responseCode: '200',
        result: {
          items: [
            {
              siteCode: 'nexusCorporateSite',
              articleCode: 'verified-news',
              localeCode: 'ar',
              contentTypeCode: 'NEWS',
              slug: 'reviewed-news',
              title: 'خبر معتمد',
              summary: 'ملخص معتمد',
            },
          ],
        },
      }),
      { status: 200 },
    ),
  );
  render(
    <NexusRuntimeConfigContext.Provider
      value={{
        config: { ...runtimeConfig, defaultLocale: 'ar' },
        mapping: runtimeMapping,
      }}
    >
      <CmsComponentRenderer
        channel="web"
        component={component('nexus.component.news-carousel', { items: [] })}
      />
    </NexusRuntimeConfigContext.Provider>,
  );
  expect(
    await screen.findByRole('link', { name: 'خبر معتمد' }),
  ).toHaveAttribute('href', '/news/reviewed-news?lang=ar');
  expect(screen.getByRole('link', { name: 'اقرأ المزيد' })).toHaveAttribute(
    'href',
    '/news/reviewed-news?lang=ar',
  );
});

it('uses anonymous CORS only for public assets on the selected Media receiver', () => {
  const receiver = new URL(runtimeConfig.endpoints.cms).origin;
  render(
    <NexusRuntimeConfigContext.Provider
      value={{ config: runtimeConfig, mapping: runtimeMapping }}
    >
      <PublicationImage
        alt="Governed"
        src={receiver + '/nodics/media/v0/content/reviewed'}
      />
      <PublicationImage
        alt="Other receiver"
        src="https://other.example/nodics/media/v0/content/reviewed"
      />
      <PublicationImage alt="Site asset" src="/assets/nodics/docs-hero.png" />
    </NexusRuntimeConfigContext.Provider>,
  );
  expect(screen.getByAltText('Governed')).toHaveAttribute(
    'crossorigin',
    'anonymous',
  );
  expect(screen.getByAltText('Other receiver')).not.toHaveAttribute(
    'crossorigin',
  );
  expect(screen.getByAltText('Site asset')).not.toHaveAttribute('crossorigin');
});
