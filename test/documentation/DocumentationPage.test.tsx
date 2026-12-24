import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentationPage } from '../../src/documentation/DocumentationPage';
import type { NexusRuntimeConfig } from '../../src/runtime/runtimeConfig';
import { resolveCmsPage } from '../../src/cms/cmsClient';
import type { CmsResolvedPageContract } from '../../src/cms/cmsContract';

vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn(async () => ({
      svg: '<svg data-testid="rendered-docs-diagram" viewBox="0 0 120 40"><text>Rendered diagram</text></svg>',
    })),
  },
}));

vi.mock('../../src/cms/cmsClient', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/cms/cmsClient')>()),
  resolveCmsPage: vi.fn(),
}));

vi.mock('../../src/documentation/ReadOnlyApiReference', () => ({
  ReadOnlyApiReference: () => (
    <section aria-label="Read-only API reference">API reader</section>
  ),
}));

const config: NexusRuntimeConfig = {
  axisBaseUrl: 'http://localhost:3100',
  platformBaseUrl: 'http://localhost:4300',
  endpoints: {
    cms: 'http://localhost:4310/nodics/cms',
  },
  enterpriseCode: 'default',
  defaultLocale: 'en',
  channel: 'web',
  clientContractVersion: 1,
  requestTimeoutMs: 5000,
  documentationSources: [
    {
      path: '/docs/nodics-kickoff',
      site: 'kickoffDocumentationSite',
      title: 'Nodics Kickoff',
    },
  ],
  hostMappings: [],
};

describe('Nexus documentation page', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.mocked(resolveCmsPage).mockReset();
  });

  it('retries the public API reader without granting an execution action', async () => {
    const { ReadOnlyApiReference } = await vi.importActual<
      typeof import('../../src/documentation/ReadOnlyApiReference')
    >('../../src/documentation/ReadOnlyApiReference');
    const read = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(
        Response.json({
          openapi: '3.0.0',
          info: { title: 'Local API', version: '1.0.0' },
          paths: {},
        }),
      );
    vi.stubGlobal('fetch', read);
    try {
      render(<ReadOnlyApiReference config={config} />);
      fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
      expect(
        await screen.findByRole('heading', { name: 'Local API' }),
      ).toBeVisible();
      expect(read).toHaveBeenCalledTimes(2);
      for (const [url, options] of read.mock.calls) {
        expect(String(url)).toBe(
          config.platformBaseUrl + '/nodics/system/v0/contract/openapi',
        );
        expect(options?.credentials).toBe('omit');
        expect(options?.method ?? 'GET').toBe('GET');
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each([
    'matching',
    'unavailable',
    'foreign site',
    'foreign locale',
    'article excluded',
    'foreign template version',
  ])(
    'uses only the matching published library for a single-route article (%s)',
    async (variant) => {
      const current = '/docs/framework/corrections';
      const root = '/docs/framework';
      const page = (
        path: string,
        items: string[],
      ): CmsResolvedPageContract => ({
        contractVersion: 0,
        site: 'nodicsDocumentationSite',
        path,
        locale: 'en',
        channel: 'web',
        page: {
          code: 'page',
          name: 'Current article',
          renderer: 'documentation.page.article',
          rendererContractVersion: 1,
          rendererChannels: ['web'],
          rendererDeprecated: false,
          templateContract: {
            code: 'article',
            renderer: 'documentation.template.article',
            contractVersion: 0,
          },
          components: [
            {
              code: 'nav',
              typeCode: 'nav',
              active: true,
              renderer: 'documentation.component.navigation',
              rendererContractVersion: 1,
              rendererChannels: ['web'],
              rendererDeprecated: false,
              properties: {
                title: 'Framework',
                items: items.map((route) => ({
                  title: route === current ? 'Current topic' : 'Another topic',
                  route,
                })),
              },
              slot: 'navigation',
              index: 0,
              components: [],
            },
          ],
        },
      });
      const article = page(current, [current]);
      const library = page(
        root,
        variant === 'article excluded'
          ? [root + '/other']
          : [current, root + '/other'],
      );
      const read = vi
        .mocked(resolveCmsPage)
        .mockImplementation(async (request) => {
          if (request.path === current) return article;
          if (request.path === root && variant !== 'unavailable')
            return {
              ...library,
              page:
                variant === 'foreign template version'
                  ? {
                      ...library.page,
                      templateContract: {
                        ...library.page.templateContract,
                        contractVersion: 9,
                      },
                    }
                  : library.page,
              site: variant === 'foreign site' ? 'anotherSite' : library.site,
              locale: variant === 'foreign locale' ? 'ar' : library.locale,
            };
          throw new Error('Public library unavailable');
        });
      render(<DocumentationPage config={config} path={current} />);
      await screen.findByRole('link', { name: 'Current topic' });
      await waitFor(() =>
        expect(read).toHaveBeenCalledWith(
          expect.objectContaining({
            site: 'nodicsDocumentationSite',
            path: root,
            locale: 'en',
            channel: 'web',
          }),
        ),
      );
      if (variant === 'matching')
        expect(
          await screen.findByRole('link', { name: 'Another topic' }),
        ).toBeVisible();
      else
        expect(
          screen.queryByRole('link', { name: 'Another topic' }),
        ).toBeNull();
    },
  );

  it('keeps the hero and strip mounted, hides old content and ignores late route responses', async () => {
    const pageFor = (path: string): CmsResolvedPageContract => ({
      contractVersion: 0,
      site: 'nodicsDocumentationSite',
      path,
      locale: 'en',
      channel: 'web',
      page: {
        code: path,
        name: path,
        renderer: 'documentation.page.article',
        rendererContractVersion: 1,
        rendererChannels: ['web'],
        rendererDeprecated: false,
        templateContract: {
          code: 'article',
          renderer: 'documentation.template.article',
          contractVersion: 1,
        },
        components: [],
      },
    });
    let completeSlow!: (page: CmsResolvedPageContract) => void;
    let completeNext!: (page: CmsResolvedPageContract) => void;
    vi.mocked(resolveCmsPage).mockImplementation(({ path }) => {
      if (path.endsWith('/slow'))
        return new Promise((resolve) => {
          completeSlow = resolve;
        });
      if (path.endsWith('/next'))
        return new Promise((resolve) => {
          completeNext = resolve;
        });
      return Promise.resolve(pageFor(path));
    });
    const view = render(
      <DocumentationPage config={config} path="/docs/framework/start" />,
    );
    await screen.findByRole('heading', { name: '/docs/framework/start' });
    const hero = view.container.querySelector('.docs-detail-hero');
    const strip = screen.getByRole('navigation', {
      name: 'Documentation areas',
    });
    view.rerender(
      <DocumentationPage config={config} path="/docs/framework/slow" />,
    );
    expect(screen.getByText('Loading documentation…')).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: '/docs/framework/start' }),
    ).toBeNull();
    expect(view.container.querySelector('.docs-detail-hero')).toBe(hero);
    expect(
      screen.getByRole('navigation', { name: 'Documentation areas' }),
    ).toBe(strip);
    view.rerender(
      <DocumentationPage config={config} path="/docs/framework/next" />,
    );
    await act(async () => completeSlow(pageFor('/docs/framework/slow')));
    expect(
      screen.queryByRole('heading', { name: '/docs/framework/slow' }),
    ).toBeNull();
    expect(screen.getByText('Loading documentation…')).toBeVisible();
    await act(async () => completeNext(pageFor('/docs/framework/next')));
    expect(
      screen.getByRole('heading', { name: '/docs/framework/next' }),
    ).toBeVisible();
    expect(
      screen.getByRole('navigation', { name: 'Documentation areas' }),
    ).toBe(strip);
    view.rerender(<DocumentationPage config={config} path="/docs/swaggers" />);
    expect(view.container.querySelector('.docs-detail-hero')).toBe(hero);
    expect(
      screen.getByRole('navigation', { name: 'Documentation areas' }),
    ).toBe(strip);
    expect(resolveCmsPage).toHaveBeenCalledTimes(6);
  });

  it.each(['/docs/swaggers', '/docs/api'])(
    'shares the documentation shell at %s even when CMS is unavailable',
    async (path) => {
      vi.mocked(resolveCmsPage).mockRejectedValue(new Error('CMS unavailable'));
      const { container } = render(
        <DocumentationPage config={config} path={path} />,
      );
      const hero = container.querySelector('.docs-detail-hero')!;
      const strip = container.querySelector('.docs-source-navigation')!;
      expect(
        screen.getByRole('heading', { level: 1, name: 'Swagger' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('navigation', { name: 'Breadcrumb' }),
      ).toHaveTextContent('Home');
      expect(
        hero.compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(container.querySelector('.docs-api-layout')).toContainElement(
        screen.getByRole('region', { name: 'Read-only API reference' }),
      );
      expect(
        screen.getByRole('region', { name: 'Read-only API reference' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Swagger' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(
        await screen.findByRole('button', {
          name: 'Retry documentation links',
        }),
      ).toBeInTheDocument();
    },
  );

  it('retains cross-source navigation when the current article cannot load', async () => {
    vi.mocked(resolveCmsPage).mockRejectedValue(new Error('CMS unavailable'));
    render(
      <DocumentationPage config={config} path="/docs/nodics-axis/missing" />,
    );
    expect(
      await screen.findByRole('heading', { name: 'Documentation unavailable' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Documentation areas' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Swagger' })).toHaveAttribute(
      'href',
      '/docs/swaggers',
    );
    await screen.findByRole('button', { name: 'Retry documentation links' });
  });

  it('loads the documentation gateway from CMS', async () => {
    vi.mocked(resolveCmsPage).mockResolvedValue({
      contractVersion: 0,
      site: 'nodicsDocumentationSite',
      path: '/docs',
      locale: 'en',
      channel: 'web',
      page: {
        code: 'nodicsDocsGatewayPage',
        name: 'Nodics Documentation',
        renderer: 'documentation.page.article',
        rendererContractVersion: 1,
        rendererChannels: ['web'],
        rendererDeprecated: false,
        templateContract: {
          code: 'nodicsDocumentationArticleTemplate',
          renderer: 'documentation.template.article',
          contractVersion: 1,
        },
        components: [
          {
            code: 'nodicsDocumentationNavigation',
            typeCode: 'nodicsDocumentationNavigationComponentType',
            active: true,
            renderer: 'documentation.component.navigation',
            rendererContractVersion: 1,
            rendererChannels: ['web'],
            rendererDeprecated: false,
            properties: {
              title: 'Nodics Documentation',
              searchLabel: 'Search documentation',
              searchPlaceholder: 'Search topics',
              items: [
                {
                  title: 'Nodics Documentation',
                  route: '/docs',
                  sectionTitle: 'Start Here',
                  groupTitle: 'Legacy group should not render',
                  subgroupTitle: 'Legacy subgroup should not render',
                  sectionOrder: 1,
                  audience: ['administrator'],
                  searchText: 'setup publication',
                  order: 10,
                },
              ],
            },
            slot: 'navigation',
            index: 5,
            components: [],
          },
          {
            code: 'nodicsDocsGatewayArticle',
            typeCode: 'nodicsDocumentationArticleComponentType',
            active: true,
            renderer: 'documentation.component.article',
            rendererContractVersion: 1,
            rendererChannels: ['web'],
            rendererDeprecated: false,
            properties: {
              title: 'Nodics Documentation',
              sectionTitle: 'Start Here',
              summary:
                'Choose the correct documentation entry point and setup path.',
              audience: ['administrator'],
              maturityState: 'operational',
              accessMode: 'PUBLIC',
              lifecycleState: 'ONLINE',
              blocks: [
                {
                  kind: 'paragraph',
                  text: 'Documentation is delivered from CMS content.',
                },
              ],
            },
            slot: 'article',
            index: 10,
            components: [],
          },
        ],
      },
    });

    render(<DocumentationPage config={config} path="/docs" />);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Nodics Documentation',
      }),
    ).toBeInTheDocument();
    expect(resolveCmsPage).toHaveBeenCalledWith(
      expect.objectContaining({
        site: 'nodicsDocumentationSite',
        path: '/docs',
      }),
    );
    expect(
      screen.getByText('Documentation is delivered from CMS content.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Legacy group should not render'),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Legacy subgroup should not render'),
    ).not.toBeInTheDocument();
    const resizer = screen.getByRole('separator', {
      name: 'Resize documentation navigation',
    });
    expect(resizer).toHaveAttribute('aria-valuenow', '320');
    fireEvent.pointerDown(resizer, { clientX: 320 });
    fireEvent.pointerMove(document, { clientX: 420 });
    fireEvent.pointerUp(document);
    expect(resizer).toHaveAttribute('aria-valuenow', '420');
  });

  it('renders enterprise page anatomy and visual documentation blocks from CMS', async () => {
    vi.mocked(resolveCmsPage).mockResolvedValue({
      contractVersion: 0,
      site: 'nodicsDocumentationSite',
      path: '/docs/framework/runtime-governance',
      locale: 'en',
      channel: 'web',
      page: {
        code: 'nodicsDocsRuntimeGovernancePage',
        name: 'Runtime Governance',
        renderer: 'documentation.page.article',
        rendererContractVersion: 1,
        rendererChannels: ['web'],
        rendererDeprecated: false,
        templateContract: {
          code: 'nodicsDocumentationArticleTemplate',
          renderer: 'documentation.template.article',
          contractVersion: 1,
        },
        components: [
          {
            code: 'nodicsDocumentationNavigation',
            typeCode: 'nodicsDocumentationNavigationComponentType',
            active: true,
            renderer: 'documentation.component.navigation',
            rendererContractVersion: 1,
            rendererChannels: ['web'],
            rendererDeprecated: false,
            properties: {
              title: 'Nodics Documentation',
              searchLabel: 'Search documentation',
              searchPlaceholder: 'Search topics',
              items: [
                {
                  title: 'Runtime Governance',
                  route: '/docs/framework/runtime-governance',
                  sectionTitle:
                    'Runtime Governance and Dynamic Change Management',
                  audience: ['business', 'developer'],
                  searchText: 'runtime governance visualRequirements',
                },
              ],
            },
            slot: 'navigation',
            index: 5,
            components: [],
          },
          {
            code: 'nodicsDocsRuntimeGovernanceArticle',
            typeCode: 'nodicsDocumentationArticleComponentType',
            active: true,
            renderer: 'documentation.component.article',
            rendererContractVersion: 1,
            rendererChannels: ['web'],
            rendererDeprecated: false,
            properties: {
              title: 'Runtime Governance',
              sectionTitle: 'Runtime Governance and Dynamic Change Management',
              summary:
                'How runtime changes are governed, visualized, and published.',
              audience: ['business', 'developer'],
              maturityState: 'operational',
              accessMode: 'PUBLIC',
              lifecycleState: 'STAGED',
              visualRequirements: ['data-flow', 'configuration-table'],
              headings: [
                { level: 2, text: 'Runtime flow', anchor: 'runtime-flow' },
              ],
              blocks: [
                {
                  kind: 'heading',
                  level: 2,
                  text: 'Runtime flow',
                  anchor: 'runtime-flow',
                },
                {
                  kind: 'diagram',
                  title: 'Runtime change propagation',
                  text: 'flowchart LR\\nAxis --> Platform\\nPlatform --> Nodes',
                },
                {
                  kind: 'paragraph',
                  text: '[Read setup](/docs/framework/setup) and [Unsafe](javascript:alert%281%29)',
                },
                {
                  kind: 'image',
                  mediaCode: 'runtime-diagram',
                  alt: 'Runtime overview',
                },
                {
                  kind: 'image',
                  source: 'javascript:alert(1)',
                  alt: 'Unsafe image',
                },
                {
                  kind: 'image',
                  mediaCode: 'https://untrusted.test/image.png',
                  source: '/documentation/allowed.png',
                  alt: 'Invalid Media reference',
                },
                {
                  kind: 'table',
                  headers: ['Decision', 'Evidence'],
                  rows: [['Runtime change', 'Approved and published']],
                },
              ],
            },
            slot: 'article',
            index: 10,
            components: [],
          },
        ],
      },
    });

    const { container } = render(
      <DocumentationPage
        config={config}
        path="/docs/framework/runtime-governance"
      />,
    );

    expect(
      await screen.findByRole('heading', { name: 'Runtime Governance' }),
    ).toBeInTheDocument();
    const search = screen.getByRole('searchbox', {
      name: 'Search documentation',
    });
    fireEvent.change(search, { target: { value: '  governance  runtime ' } });
    expect(
      screen.getByRole('link', { name: 'Runtime Governance' }),
    ).toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'governance nonexistent' } });
    expect(
      screen.queryByRole('link', { name: 'Runtime Governance' }),
    ).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: '' } });
    expect(screen.getByText('operational')).toBeInTheDocument();
    expect(screen.getByText('PUBLIC')).toBeInTheDocument();
    expect(screen.queryByText('STAGED')).not.toBeInTheDocument();
    expect(screen.queryByText('Visual contract')).not.toBeInTheDocument();
    expect(resolveCmsPage).toHaveBeenCalledWith(
      expect.objectContaining({
        site: 'nodicsDocumentationSite',
        path: '/docs/framework/runtime-governance',
      }),
    );
    expect(screen.getByText('Runtime change propagation')).toBeInTheDocument();
    await waitFor(() =>
      expect(
        container.querySelector('[data-testid="rendered-docs-diagram"]'),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read setup' })).toHaveAttribute(
      'href',
      '/docs/framework/setup',
    );
    expect(
      screen.queryByRole('link', { name: 'Unsafe' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Runtime overview' }),
    ).toHaveAttribute(
      'src',
      'http://localhost:4310/nodics/media/v0/content/runtime-diagram',
    );
    expect(
      screen.getByRole('img', { name: 'Runtime overview' }),
    ).toHaveAttribute('crossorigin', 'anonymous');
    expect(
      screen.queryByRole('img', { name: 'Invalid Media reference' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: 'Unsafe image' }),
    ).not.toBeInTheDocument();

    const panel = screen.getByRole('article', { name: 'Runtime Governance' });
    const sidebar = screen.getByRole('complementary', {
      name: 'Documentation navigation',
    });
    const layout = container.querySelector('.docs-layout')!;
    const alignWorkspace = vi.fn();
    Object.defineProperty(layout, 'scrollIntoView', { value: alignWorkspace });
    vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue({
      top: 100,
    } as DOMRect);
    vi.spyOn(
      screen.getByRole('heading', { name: 'Runtime flow' }),
      'getBoundingClientRect',
    ).mockReturnValue({ top: 400 } as DOMRect);
    panel.scrollTop = 25;
    sidebar.scrollTop = 55;
    fireEvent.click(screen.getByRole('link', { name: 'Runtime flow' }));
    expect(panel.scrollTop).toBe(309);
    expect(sidebar.scrollTop).toBe(55);
    expect(alignWorkspace).toHaveBeenCalledWith({
      block: 'start',
      behavior: 'instant',
    });
    expect(window.location.hash).toBe('#runtime-flow');
    window.history.replaceState({}, '', '/');
  });
});
