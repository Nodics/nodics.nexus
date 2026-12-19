import { NexusRuntimeConfigContext } from '../src/runtime/NexusRuntimeConfigContext';
import { CmsComponentRenderer } from '../src/cms/RendererRegistry';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CmsPage } from '../src/app/CmsPage';
import type {
  NexusHostMapping,
  NexusRuntimeConfig,
} from '../src/runtime/runtimeConfig';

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
  hostMappings: [],
};

const mapping: NexusHostMapping = {
  hosts: ['localhost'],
  siteCode: 'nexusCorporateSite',
  experience: 'corporate',
};

function cmsComponent(
  code: string,
  renderer: string,
  properties: Record<string, unknown>,
  index: number,
) {
  return {
    code,
    typeCode: `${code}Type`,
    active: true,
    renderer,
    rendererContractVersion: 1,
    rendererChannels: ['web'],
    rendererDeprecated: false,
    properties,
    slot: 'main',
    index,
    components: [],
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Nexus CMS page', () => {
  it('shows a page-not-found state for unknown CMS routes', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 404 }),
    );

    render(<CmsPage config={config} mapping={mapping} path="/missing-page" />);

    expect(
      await screen.findByRole('heading', {
        name: 'This Nexus page does not exist.',
      }),
    ).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('id', 'main-content');
    main.focus();
    expect(main).toHaveFocus();
    expect(screen.queryByText(/CMS/i)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Go to home' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it.each(['http', 'network'])(
    'shows a service-unavailable state for a %s failure',
    async (failure) => {
      const request = vi.spyOn(globalThis, 'fetch');
      if (failure === 'network')
        request.mockRejectedValueOnce(new TypeError('Failed to fetch'));
      else
        request.mockResolvedValueOnce(
          new Response(JSON.stringify({}), { status: 503 }),
        );

      render(<CmsPage config={config} mapping={mapping} path="/support" />);

      expect(
        await screen.findByRole('heading', {
          name: 'Nexus is temporarily unavailable.',
        }),
      ).toBeInTheDocument();
      expect(screen.getByText(/cannot reach the service/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
      expect(
        screen.queryByText(/Failed to fetch|CMS delivery returned HTTP/),
      ).toBeNull();
    },
  );

  it('retries the same admitted CMS page only after an explicit action and renders recovered content', async () => {
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: {
              contractVersion: 0,
              site: mapping.siteCode,
              path: '/support',
              locale: 'en',
              channel: 'web',
              page: {
                code: 'support',
                renderer: 'nexus.page.standard',
                rendererContractVersion: 1,
                rendererChannels: ['web'],
                rendererDeprecated: false,
                templateContract: {
                  code: 'corporate',
                  renderer: 'nexus.template.corporate',
                  contractVersion: 1,
                },
                components: [
                  cmsComponent(
                    'supportContent',
                    'nexus.component.content',
                    {
                      heading: 'Published support',
                      body: 'Published response',
                    },
                    0,
                  ),
                ],
              },
            },
          }),
          { status: 200 },
        ),
      );
    render(<CmsPage config={config} mapping={mapping} path="/support" />);
    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(request).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Failed to fetch/)).toBeNull();
    fireEvent.click(retry);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(
      await screen.findByRole('heading', { name: 'Published support' }),
    ).toBeVisible();
    expect(request).toHaveBeenCalledTimes(2);
    expect(String(request.mock.calls[1]?.[0])).toBe(
      String(request.mock.calls[0]?.[0]),
    );
    expect(request.mock.calls[1]?.[1]).toMatchObject({
      credentials: 'omit',
      cache: 'no-store',
    });
  });

  it('shows a maintenance state for an unpublished home page route', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({}), { status: 404 }),
    );

    render(<CmsPage config={config} mapping={mapping} path="/" />);

    expect(
      await screen.findByRole('heading', {
        name: 'We are getting Nexus ready.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/complete a content update/i)).toBeInTheDocument();
    expect(screen.queryByText(/CMS/i)).toBeNull();
    expect(screen.queryByText(/Axis/i)).toBeNull();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  it.each(['nexus.component.page-hero', 'nexus.hero'])(
    'renders one page heading for the delivered hero renderer %s',
    async (renderer) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({
            result: {
              contractVersion: 0,
              site: mapping.siteCode,
              path: '/reviewed-page',
              locale: 'en',
              channel: 'web',
              page: {
                code: 'reviewed-page',
                name: 'Internal page name',
                renderer: 'nexus.page.standard',
                rendererContractVersion: 1,
                rendererChannels: ['web'],
                rendererDeprecated: false,
                templateContract: {
                  code: 'corporate',
                  renderer: 'nexus.template.corporate',
                  contractVersion: 0,
                },
                components: [
                  cmsComponent(
                    'reviewed-hero',
                    renderer,
                    {
                      title: 'Reviewed business heading',
                      body: 'Approved content',
                    },
                    0,
                  ),
                ],
              },
            },
          }),
        ),
      );
      render(
        <CmsPage config={config} mapping={mapping} path="/reviewed-page" />,
      );
      expect(
        await screen.findByRole('heading', {
          name: 'Reviewed business heading',
          level: 1,
        }),
      ).toBeVisible();
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(
        screen.queryByRole('heading', { name: 'Internal page name' }),
      ).not.toBeInTheDocument();
    },
  );

  it('uses the shared second-level banner fallback when a standard page has no delivered hero', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          result: {
            contractVersion: 0,
            site: 'nexusCorporateSite',
            path: '/support',
            locale: 'en',
            channel: 'web',
            page: {
              code: 'nexusSupportPage',
              name: 'Nodics Support',
              renderer: 'nexus.page.standard',
              rendererContractVersion: 1,
              rendererChannels: ['web'],
              rendererDeprecated: false,
              templateContract: {
                code: 'nexusCorporatePageTemplate',
                renderer: 'nexus.template.corporate',
                contractVersion: 1,
              },
              components: [],
            },
          },
        }),
        { status: 200 },
      ),
    );

    const { container } = render(
      <CmsPage config={config} mapping={mapping} path="/support" />,
    );

    expect(
      await screen.findByRole('heading', { name: 'Nodics Support' }),
    ).toBeInTheDocument();
    expect(container.querySelector('.secondary-page-hero')).toBeInTheDocument();
    expect(container.querySelector('.page-title')).not.toBeInTheDocument();
  });

  it('shows an actionable publishing state when the home page has no delivered components', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          result: {
            contractVersion: 0,
            site: 'nexusCorporateSite',
            path: '/',
            locale: 'en',
            channel: 'web',
            page: {
              code: 'nexusHomePage',
              name: 'Nodics Nexus',
              renderer: 'nexus.page.home',
              rendererContractVersion: 1,
              rendererChannels: ['web'],
              rendererDeprecated: false,
              templateContract: {
                code: 'nexusCorporatePageTemplate',
                renderer: 'nexus.template.corporate',
                contractVersion: 1,
              },
              components: [],
            },
          },
        }),
        { status: 200 },
      ),
    );

    render(<CmsPage config={config} mapping={mapping} path="/" />);

    expect(
      await screen.findByRole('heading', {
        name: 'We are getting Nexus ready.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/complete a content update/i)).toBeInTheDocument();
    expect(screen.queryByText(/Axis/i)).toBeNull();
  });

  it.each([0, 1])(
    'renders CMS shell records with supported template version %i',
    async (templateVersion) => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            result: {
              contractVersion: 0,
              site: 'nexusCorporateSite',
              path: '/',
              locale: 'en',
              channel: 'web',
              page: {
                code: 'nexusHomePage',
                name: 'Nodics Nexus',
                renderer: 'nexus.page.home',
                rendererContractVersion: 1,
                rendererChannels: ['web'],
                rendererDeprecated: false,
                templateContract: {
                  code: 'nexusCorporatePageTemplate',
                  renderer: 'nexus.template.corporate',
                  contractVersion: templateVersion,
                },
                components: [
                  cmsComponent(
                    'nexusCorporateSiteHeader',
                    'nexus.component.site-header',
                    {
                      brandLabel: 'NODICS',
                      brandSubtitle: 'NEXUS',
                      navigation: [
                        { label: 'Home', href: '/', id: 'home' },
                        { label: 'Docs', href: '/docs', id: 'wiki' },
                        { label: 'Axis', href: '{axisBaseUrl}', id: 'axis' },
                      ],
                    },
                    0,
                  ),
                  cmsComponent(
                    'nexusCorporateSiteFooter',
                    'nexus.component.site-footer',
                    {
                      brandSummary: 'CMS-owned shell summary',
                      contactHeading: 'Connect',
                      contactEmail: 'nodics.framework@gmail.com',
                      groups: [
                        {
                          title: 'Developers',
                          links: [
                            { label: 'API Reference', href: '/docs?tab=api' },
                          ],
                        },
                      ],
                      legalText: '© 2026 Nodics. All rights reserved.',
                      legalLinks: [{ label: 'Privacy', href: '/privacy' }],
                      socialLinks: [],
                    },
                    1,
                  ),
                  cmsComponent(
                    'nexusHomeAbout',
                    'nexus.component.content',
                    {
                      anchor: 'aboutus',
                      heading: 'About Nodics',
                      body: 'Body content',
                    },
                    2,
                  ),
                ],
              },
            },
          }),
          { status: 200 },
        ),
      );

      render(<CmsPage config={config} mapping={mapping} path="/" />);

      expect(
        await screen.findByRole('navigation', { name: 'Primary navigation' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Axis' })).toHaveAttribute(
        'href',
        'http://localhost:3100',
      );
      expect(screen.getByText('CMS-owned shell summary')).toBeInTheDocument();
      expect(screen.queryByText(/Unsupported content renderer/i)).toBeNull();
    },
  );
});

describe('published contact and testimonial intake', () => {
  it('renders Arabic private testimonial fields and receipt in the visitor locale', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async (url) =>
        new Response(
          JSON.stringify({
            result: String(url).endsWith('/public/testimonial-candidates')
              ? { referenceCode: 'browser-receipt' }
              : { structure: { fields: [] } },
          }),
        ),
    );
    const component = cmsComponent(
      'nexusContactContent',
      'nexus.component.contact',
      { heading: 'عنوان منشور', testimonialHeading: 'مشاركة تجربة' },
      0,
    );
    const { container } = render(
      <NexusRuntimeConfigContext.Provider
        value={{
          config: {
            ...config,
            defaultLocale: 'ar',
            endpoints: {
              ...config.endpoints,
              engagement: 'http://localhost:4300/nodics/engagement',
            },
          },
          mapping,
        }}
      >
        <CmsComponentRenderer component={component} channel="web" />
      </NexusRuntimeConfigContext.Provider>,
    );
    const form = container.querySelector<HTMLFormElement>(
      '.contact-testimonial-form',
    )!;
    expect(screen.getByRole('textbox', { name: 'الاسم' })).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: 'البريد الإلكتروني للعمل' }),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'مشاركة تجربتك' })).toBeVisible();
    fireEvent.change(
      screen.getByRole('textbox', { name: 'تجربتك مع Nodics' }),
      { target: { value: 'تجربة اختبار خاصة' } },
    );
    fireEvent.submit(form);
    await waitFor(() =>
      expect(form).toHaveTextContent(
        'شكرًا لك. استلمنا ملاحظتك الخاصة. المرجع: browser-receipt',
      ),
    );
  });

  it.each([
    ['.contact-form', 'message', '/public/contact-submissions'],
    [
      '.contact-testimonial-form',
      'testimonial',
      '/public/testimonial-candidates',
    ],
  ])(
    'keeps an uncertain retry tied to its original submission in %s',
    async (selector, fieldName, endpoint) => {
      const submissions: string[] = [];
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
        if (String(url).endsWith(endpoint)) {
          submissions.push(
            new Headers(init?.headers).get('idempotency-key') || '',
          );
          if (submissions.length === 1)
            throw new Error('Acknowledgment interrupted');
          if (submissions.length === 2)
            return new Response(
              JSON.stringify({ result: { referenceCode: ' ' } }),
            );
          if (submissions.length === 3)
            return new Response(
              JSON.stringify({
                failed: true,
                result: { referenceCode: 'stale' },
              }),
            );
          return new Response(
            JSON.stringify({ result: { referenceCode: 'accepted' } }),
          );
        }
        return new Response(
          JSON.stringify({
            result: {
              code: 'nexus-contact-v1',
              definitionCode: 'nexus-contact',
              version: 1,
              structure: { fields: [{ name: 'message', type: 'textarea' }] },
            },
          }),
        );
      });
      const component = cmsComponent(
        'nexusContactContent',
        'nexus.component.contact',
        {
          heading: 'Published heading',
          body: 'Published body',
          testimonialHeading: 'Published testimonial form',
          formFields: [
            { name: 'message', label: 'Your message', multiline: true },
          ],
        },
        0,
      );
      const { container } = render(
        <NexusRuntimeConfigContext.Provider
          value={{
            config: {
              ...config,
              endpoints: {
                ...config.endpoints,
                engagement: 'http://localhost:4300/nodics/engagement',
              },
            },
            mapping,
          }}
        >
          <CmsComponentRenderer component={component} channel="web" />
        </NexusRuntimeConfigContext.Provider>,
      );
      expect(
        screen.getByRole('heading', { name: 'Published heading' }),
      ).toBeVisible();
      const form = container.querySelector<HTMLFormElement>(selector)!;
      await waitFor(() =>
        expect(form.querySelector('button[type="submit"]')).toBeEnabled(),
      );
      const field = form.querySelector<HTMLTextAreaElement>(
        `[name="${fieldName}"]`,
      )!;
      fireEvent.change(field, { target: { value: 'Original request' } });
      for (let attempt = 1; attempt <= 3; attempt++) {
        fireEvent.submit(form);
        await waitFor(() => {
          expect(submissions).toHaveLength(attempt);
          expect(form).toHaveTextContent(/submission is not available/i);
          expect(form.querySelector('button[type="submit"]')).toBeEnabled();
        });
        expect(field.value).toBe('Original request');
      }
      fireEvent.submit(form);
      await waitFor(() => expect(form).toHaveTextContent('accepted'));
      fireEvent.change(field, { target: { value: 'Next request' } });
      fireEvent.submit(form);
      await waitFor(() => expect(submissions).toHaveLength(5));
      expect(submissions[0]).toBeTruthy();
      expect(new Set(submissions.slice(0, 4)).size).toBe(1);
      expect(submissions[4]).not.toBe(submissions[0]);
    },
  );
});
