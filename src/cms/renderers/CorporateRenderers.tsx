import { useRetryButton } from '../../components/useRetryButton';
import { PublicationImage } from '../PublicationImage';
import { nexusRequestId } from '../../api/nodicsClient';
import { useCarouselMotion } from './useCarouselMotion';
import { useNexusUi, nexusLocaleHref, nexusUi } from '../../runtime/nexusUi';
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';

import {
  getContactForm,
  listTestimonials,
  submitContact,
  submitTestimonialCandidate,
  type NexusContactFormField,
} from '../../api/engagementApi';
import { listEditorialArticles } from '../../api/editorialApi';
import { useOptionalNexusRuntimeConfig } from '../../runtime/NexusRuntimeConfigContext';
import { componentIsVisible } from '../componentVisibility';
import type { CmsComponentContract } from '../cmsContract';
import { mediaImageSource, referenceImageSource } from '../referenceImages';
import { items, safeHref, strings, text } from './propertyReaders';

type Props = { readonly component: CmsComponentContract };
type TestimonialCard = {
  quote?: unknown;
  name?: unknown;
  role?: unknown;
  avatarReferenceImageCode?: unknown;
  avatarAlt?: unknown;
};
type EditorialCard = {
  label?: unknown;
  title?: unknown;
  summary?: unknown;
  href?: unknown;
  linkLabel?: unknown;
  referenceImageCode?: unknown;
  imageAlt?: unknown;
};

/** Optional editorial media must not leave an empty frame or focusable link. */
const EditorialPreviewImage = ({
  source,
  href,
  title,
  alt,
}: {
  source: string;
  href?: string;
  title: string;
  alt: string;
}) => {
  const [failed, setFailed] = useState(false);
  const ui = useNexusUi();
  if (failed) return null;
  const preview = (
    <PublicationImage
      src={source}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      onLoad={({ currentTarget }) => {
        if (
          currentTarget.naturalWidth === 1 &&
          currentTarget.naturalHeight === 1
        )
          setFailed(true);
      }}
    />
  );
  return (
    <div className="blog-publication-image">
      {href ? (
        <a href={href} aria-label={`${ui.open} ${title}`}>
          {preview}
        </a>
      ) : (
        preview
      )}
    </div>
  );
};

const Link = ({
  href,
  label,
  primary = false,
}: {
  href: string;
  label: string;
  primary?: boolean;
}) => {
  const safe = safeHref(href);
  return safe ? (
    <a className={`button${primary ? ' button-primary' : ''}`} href={safe}>
      {label}
    </a>
  ) : null;
};
const Header = ({ component }: Props) => (
  <header className="section-heading">
    <p className="eyebrow">{text(component.properties, 'kicker')}</p>
    <h2>
      {text(
        component.properties,
        'title',
        text(component.properties, 'heading'),
      )}
    </h2>
  </header>
);
const ReferenceImage = ({
  component,
  className = '',
}: Props & { className?: string }) => {
  const runtime = useOptionalNexusRuntimeConfig();
  const source = referenceImageSource(
    text(component.properties, 'referenceImageCode'),
    runtime?.config.endpoints.cms,
  );
  return source ? (
    <PublicationImage
      className={`reference-image ${className}`.trim()}
      src={source}
      alt={text(component.properties, 'imageAlt')}
      loading="lazy"
    />
  ) : null;
};

const BannerImages = ({
  slides,
  activeSlide,
  transitionEffect,
}: {
  readonly slides: readonly CmsComponentContract[];
  readonly activeSlide: number;
  readonly transitionEffect: number;
}) => {
  const runtime = useOptionalNexusRuntimeConfig();
  return (
    <div className="hero-slideshow" aria-hidden="true">
      {slides.map((slide, index) => {
        const source = referenceImageSource(
          text(slide.properties, 'referenceImageCode'),
          runtime?.config.endpoints.cms,
        );
        return source ? (
          <PublicationImage
            className={`hero-reference-image${index === activeSlide ? ` is-active effect-${transitionEffect}` : ''}`}
            src={index === activeSlide ? source : undefined}
            alt=""
            loading={index === activeSlide ? 'eager' : 'lazy'}
            decoding="async"
            fetchPriority={index === 0 ? 'high' : 'auto'}
            key={slide.code}
          />
        ) : null;
      })}
    </div>
  );
};

function BannerSlideContent({
  component,
  headingId,
}: Props & { readonly headingId: string }) {
  const p = component.properties;
  return (
    <>
      <p className="eyebrow">{text(p, 'title')}</p>
      <h1 id={headingId}>{text(p, 'heading')}</h1>
      <p className="hero-summary">{text(p, 'subheading')}</p>
      <div className="actions">
        {items(p, 'buttons').map((button, index) => (
          <Link
            primary={text(button, 'style') === 'PRIMARY'}
            href={text(button, 'href')}
            label={text(button, 'label')}
            key={`${text(button, 'label')}-${index}`}
          />
        ))}
      </div>
    </>
  );
}

/** Render the visual and text for one published banner slide. */
export function BannerSlideRenderer({ component }: Props) {
  const runtime = useOptionalNexusRuntimeConfig();
  const source = referenceImageSource(
    text(component.properties, 'referenceImageCode'),
    runtime?.config.endpoints.cms,
  );
  return (
    <section
      className="hero"
      aria-labelledby={`${component.code}-title`}
      style={
        {
          '--hero-image-duration': '1800ms',
          '--hero-text-duration': '1400ms',
        } as CSSProperties
      }
    >
      {source ? (
        <div className="hero-slideshow" aria-hidden="true">
          <PublicationImage
            className="hero-reference-image is-active effect-0"
            src={source}
            alt=""
          />
        </div>
      ) : null}
      <div className="hero-content effect-0 is-visible">
        <BannerSlideContent
          component={component}
          headingId={`${component.code}-title`}
        />
      </div>
    </section>
  );
}

/** Display the hero image and heading for a public page. */
export function PageHeroRenderer({ component }: Props) {
  const p = component.properties;
  const runtime = useOptionalNexusRuntimeConfig();
  const source = referenceImageSource(
    text(p, 'referenceImageCode'),
    runtime?.config.endpoints.cms,
  );
  const currentLabel = text(
    p,
    'breadcrumbLabel',
    text(p, 'title', text(p, 'heading')),
  );
  const parentHref = text(p, 'breadcrumbParentHref');
  const parentLabel = text(p, 'breadcrumbParentLabel');
  const showParent = /^\/(?!\/)[^\\\s]*$/u.test(parentHref) && parentLabel;
  return (
    <section
      className={`secondary-page-hero${text(p, 'imageTreatment') === 'soft-focus' ? ' secondary-page-hero-soft-focus' : ''}`}
      aria-labelledby={`${component.code}-title`}
    >
      {source ? (
        <PublicationImage src={source} alt={text(p, 'imageAlt')} />
      ) : null}
      <div className="secondary-page-hero-shade" aria-hidden="true" />
      <div className="secondary-page-hero-copy">
        <p className="eyebrow">{text(p, 'kicker', 'Nodics Nexus')}</p>
        <h1 id={`${component.code}-title`}>
          {text(p, 'title', text(p, 'heading'))}
        </h1>
        <nav className="secondary-page-breadcrumbs" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">›</span>
          {showParent ? (
            <>
              <a href={parentHref}>{parentLabel}</a>
              <span aria-hidden="true">›</span>
            </>
          ) : null}
          <strong>{currentLabel}</strong>
        </nav>
        <p>{text(p, 'body')}</p>
      </div>
    </section>
  );
}

/** Present the supplied banner slides with navigation controls. */
export function BannerCarouselRenderer({ component }: Props) {
  const ui = useNexusUi();
  const motion = useCarouselMotion();
  const p = component.properties;
  const slides = component.components.filter(
    (child) =>
      child.renderer === 'nexus.component.banner-slide' &&
      componentIsVisible(child),
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [transitionEffect, setTransitionEffect] = useState(0);
  const [textVisible, setTextVisible] = useState(true);
  const configuredInterval = p.rotationIntervalMs;
  const intervalMs =
    typeof configuredInterval === 'number'
      ? Math.min(15000, Math.max(2000, configuredInterval))
      : 10000;
  const configuredFade = p.fadeDurationMs;
  const fadeDurationMs =
    typeof configuredFade === 'number'
      ? Math.min(3000, Math.max(400, configuredFade))
      : 1400;
  const configuredImageTransition = p.imageTransitionMs;
  const imageTransitionMs =
    typeof configuredImageTransition === 'number'
      ? Math.min(4000, Math.max(600, configuredImageTransition))
      : 1800;
  const automaticRotation = p.automaticRotation !== false;
  const randomTransitions = text(p, 'transitionStrategy') === 'RANDOM';

  useEffect(() => {
    if (motion.stopped || !automaticRotation || slides.length < 2)
      return undefined;
    let slideTimeout: number | undefined;
    let revealTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setTextVisible(false);
      slideTimeout = window.setTimeout(() => {
        setTransitionEffect((current) =>
          randomTransitions
            ? (current + 1 + Math.floor(Math.random() * 2)) % 3
            : (current + 1) % 3,
        );
        setActiveSlide((current) => (current + 1) % slides.length);
        revealTimeout = window.setTimeout(() => setTextVisible(true), 80);
      }, fadeDurationMs);
    }, intervalMs);
    return () => {
      window.clearInterval(interval);
      if (slideTimeout !== undefined) window.clearTimeout(slideTimeout);
      if (revealTimeout !== undefined) window.clearTimeout(revealTimeout);
    };
  }, [
    motion.stopped,
    automaticRotation,
    fadeDurationMs,
    intervalMs,
    randomTransitions,
    slides.length,
  ]);

  if (!slides.length)
    return (
      <section className="contract-error" role="alert">
        This banner carousel has no compatible slides.
      </section>
    );
  const activeComponent = slides[activeSlide] ?? slides[0];

  return (
    <section
      className="hero"
      aria-labelledby={`${activeComponent.code}-title`}
      style={
        {
          '--hero-image-duration': `${imageTransitionMs}ms`,
          '--hero-text-duration': `${fadeDurationMs}ms`,
        } as CSSProperties
      }
    >
      {slides.length > 1 ? (
        <div className="hero-controls">
          <button
            type="button"
            className="carousel-control"
            aria-label={ui.previous}
            onClick={() => {
              motion.setPaused(true);
              setTextVisible(true);
              setActiveSlide((v) => (v - 1 + slides.length) % slides.length);
            }}
          >
            ←
          </button>
          {automaticRotation && !motion.reduced ? (
            <button
              type="button"
              className="carousel-control"
              onClick={() => {
                setTextVisible(true);
                motion.setPaused(!motion.paused);
              }}
            >
              {motion.paused ? ui.resumeRotation : ui.pauseRotation}
            </button>
          ) : null}
          <button
            type="button"
            className="carousel-control"
            aria-label={ui.next}
            onClick={() => {
              motion.setPaused(true);
              setTextVisible(true);
              setActiveSlide((v) => (v + 1) % slides.length);
            }}
          >
            →
          </button>
        </div>
      ) : null}
      <BannerImages
        slides={slides}
        activeSlide={activeSlide}
        transitionEffect={transitionEffect}
      />
      <div className="hero-grid" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div
        className={`hero-content effect-${transitionEffect}${textVisible || motion.stopped ? ' is-visible' : ' is-hidden'}`}
        key={activeSlide}
      >
        <BannerSlideContent
          component={activeComponent}
          headingId={`${activeComponent.code}-title`}
        />
      </div>
    </section>
  );
}

/** Render the published body of a content section. */
export function ContentRenderer({ component }: Props) {
  const ui = useNexusUi();
  const p = component.properties;
  const href = text(p, 'href');
  const anchor = text(p, 'anchor');
  const metrics = items<{ value?: unknown; label?: unknown }>(p, 'metrics');
  const detailItems = items<{
    title?: unknown;
    text?: unknown;
    eyebrow?: unknown;
  }>(p, 'detailItems');
  const policySections = items<{
    title?: unknown;
    body?: unknown;
    items?: unknown;
  }>(p, 'policySections');
  const policyHighlights = items<{ label?: unknown; value?: unknown }>(
    p,
    'policyHighlights',
  );
  const isAboutSection = anchor === 'aboutus';
  const isAboutStorySection = anchor === 'about-story';
  const isAboutPromiseSection = anchor === 'about-promise';
  const isFeatureArchitectureSection = anchor === 'feature-architecture';
  const isFeatureJourneySection = anchor === 'feature-journey';
  const isProductOperatingSection = anchor === 'product-operating-model';
  const isSupportRequestSection = anchor === 'support-request-checklist';
  const isDeveloperOverviewSection = anchor === 'developer-overview';
  const isPolicySection = policySections.length > 0;
  if (isDeveloperOverviewSection) {
    const developerOverviewKicker = 'Developer foundation';
    const developerOverviewHeading =
      'Build faster without losing engineering control.';
    const developerOverviewBody =
      'Nodics gives developers a governed starting point for enterprise delivery: reusable capabilities, visible contracts, AI-assisted workflows, and clear project boundaries that stay understandable as teams customize.';
    return (
      <section className="developer-overview-section" id={anchor || undefined}>
        <div className="developer-overview-heading">
          <div className="developer-overview-title">
            <header className="section-heading">
              <p className="eyebrow">{developerOverviewKicker}</p>
              <h2>{developerOverviewHeading}</h2>
            </header>
          </div>
          <div className="developer-overview-statement">
            <p>{developerOverviewBody}</p>
          </div>
        </div>
        <div className="developer-overview-body">
          <div className="developer-overview-image-frame">
            <ReferenceImage
              component={component}
              className="content-reference-image"
            />
          </div>
          <div className="developer-overview-panel">
            {detailItems.length ? (
              <div className="content-detail-grid">
                {detailItems.map((item, index) => (
                  <article key={`${component.code}-detail-${index}`}>
                    <small>
                      {typeof item.eyebrow === 'string'
                        ? item.eyebrow
                        : String(index + 1).padStart(2, '0')}
                    </small>
                    <h3>{typeof item.title === 'string' ? item.title : ''}</h3>
                    <p>{typeof item.text === 'string' ? item.text : ''}</p>
                  </article>
                ))}
              </div>
            ) : null}
            {metrics.length ? (
              <div className="about-metrics" aria-label={ui.principles}>
                {metrics.map((metric, index) => (
                  <div key={`${component.code}-metric-${index}`}>
                    <strong>
                      {typeof metric.value === 'string' ? metric.value : ''}
                    </strong>
                    <span>
                      {typeof metric.label === 'string' ? metric.label : ''}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
            {href ? (
              <Link href={href} label={text(p, 'linkLabel', 'Learn more')} />
            ) : null}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section
      className={`content-section${isAboutSection ? ' about-section' : ''}${isAboutStorySection ? ' about-detail-section' : ''}${isAboutPromiseSection ? ' about-promise-section' : ''}${isFeatureArchitectureSection ? ' feature-architecture-section' : ''}${isFeatureJourneySection ? ' feature-journey-section' : ''}${isProductOperatingSection ? ' product-operating-section' : ''}${isSupportRequestSection ? ' support-request-section' : ''}${isDeveloperOverviewSection ? ' developer-overview-section' : ''}${isPolicySection ? ' policy-section' : ''}`}
      id={anchor || undefined}
    >
      <div
        className={
          isAboutSection
            ? 'about-visual'
            : isAboutStorySection ||
                isAboutPromiseSection ||
                isFeatureArchitectureSection ||
                isFeatureJourneySection ||
                isProductOperatingSection ||
                isSupportRequestSection ||
                isDeveloperOverviewSection
              ? 'about-page-visual'
              : isPolicySection
                ? 'policy-aside'
                : undefined
        }
      >
        <ReferenceImage
          component={component}
          className="content-reference-image"
        />
        {isPolicySection ? (
          <div className="policy-summary-card">
            <span>{text(p, 'effectiveLabel', 'Current local preview')}</span>
            <strong>
              {text(p, 'effectiveDate', 'Effective in local preview')}
            </strong>
            <p>{text(p, 'summary')}</p>
            {policyHighlights.length ? (
              <div className="policy-highlights">
                {policyHighlights.map((highlight, index) => (
                  <div key={`${component.code}-highlight-${index}`}>
                    <small>
                      {typeof highlight.label === 'string'
                        ? highlight.label
                        : ''}
                    </small>
                    <b>
                      {typeof highlight.value === 'string'
                        ? highlight.value
                        : ''}
                    </b>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        {isAboutSection ? (
          <div className="about-visual-mark" aria-hidden="true">
            <div className="about-mark-meta">
              <span>01</span>
              <small>Platform DNA</small>
            </div>
            <div className="about-mark-symbol">
              <svg viewBox="0 0 64 64">
                <path
                  d="M24 6H14l-4 4v14l-6 6v4l6 6v14l4 4h10M40 6h10l4 4v14l6 6v4l-6 6v14l-4 4H40"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  strokeWidth="4"
                />
                <text
                  x="32"
                  y="48"
                  fill="#FFFFFF"
                  fontFamily="Times New Roman, Times, serif"
                  fontSize="45"
                  fontWeight="400"
                  textAnchor="middle"
                  transform="translate(32 0) scale(.84 1) translate(-32 0)"
                >
                  N
                </text>
              </svg>
            </div>
            <div className="about-mark-caption">
              <strong>Built for evolution</strong>
              <small>Modular · Secure · Composable</small>
            </div>
          </div>
        ) : null}
      </div>
      <div
        className={
          isAboutSection
            ? 'about-copy'
            : isAboutStorySection ||
                isAboutPromiseSection ||
                isFeatureArchitectureSection ||
                isFeatureJourneySection ||
                isProductOperatingSection ||
                isSupportRequestSection ||
                isDeveloperOverviewSection
              ? 'about-page-copy'
              : isPolicySection
                ? 'policy-copy'
                : undefined
        }
      >
        <Header component={component} />
        <p className="section-body">{text(p, 'body')}</p>
        {detailItems.length ? (
          <div className="content-detail-grid">
            {detailItems.map((item, index) => (
              <article key={`${component.code}-detail-${index}`}>
                <small>
                  {typeof item.eyebrow === 'string'
                    ? item.eyebrow
                    : String(index + 1).padStart(2, '0')}
                </small>
                <h3>{typeof item.title === 'string' ? item.title : ''}</h3>
                <p>{typeof item.text === 'string' ? item.text : ''}</p>
              </article>
            ))}
          </div>
        ) : null}
        {policySections.length ? (
          <div className="policy-section-list">
            {policySections.map((section, index) => {
              const sectionItems = Array.isArray(section.items)
                ? section.items.filter(
                    (item): item is string => typeof item === 'string',
                  )
                : [];
              return (
                <article key={`${component.code}-policy-${index}`}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <h3>
                      {typeof section.title === 'string' ? section.title : ''}
                    </h3>
                    {typeof section.body === 'string' ? (
                      <p>{section.body}</p>
                    ) : null}
                    {sectionItems.length ? (
                      <ul>
                        {sectionItems.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
        {metrics.length ? (
          <div className="about-metrics" aria-label={ui.principles}>
            {metrics.map((metric, index) => (
              <div key={`${component.code}-metric-${index}`}>
                <strong>
                  {typeof metric.value === 'string' ? metric.value : ''}
                </strong>
                <span>
                  {typeof metric.label === 'string' ? metric.label : ''}
                </span>
              </div>
            ))}
          </div>
        ) : null}
        {href ? (
          <Link href={href} label={text(p, 'linkLabel', 'Learn more')} />
        ) : null}
      </div>
    </section>
  );
}

/** Present a collection of cards using the configured links and visuals. */
export function CardsRenderer({ component }: Props) {
  const p = component.properties;
  const anchor = text(p, 'anchor');
  const isFeaturesSection = anchor === 'features';
  const isProductsSection = anchor === 'products';
  const isSupportSection = anchor === 'support';
  const isEcosystemSection = anchor === 'ecosystem';
  const isAboutPrinciplesSection = anchor === 'about-principles';
  const isAboutMvpSection = anchor === 'about-mvp-scale';
  const isFeatureOverviewSection = anchor === 'feature-overview';
  const isFeaturePillarsSection = anchor === 'feature-pillars';
  const isFeatureCapabilitiesSection = anchor === 'feature-capabilities';
  const isFeatureMvpSection = anchor === 'feature-mvp-scale';
  const isProductOverviewSection = anchor === 'product-overview';
  const isProductSuiteSection = anchor === 'product-suite';
  const isProductReadinessSection = anchor === 'product-readiness';
  const isSupportOverviewSection = anchor === 'support-overview';
  const isSupportPathsSection = anchor === 'support-paths';
  const isSupportResponseSection = anchor === 'support-response-model';
  const isSupportBoundariesSection = anchor === 'support-boundaries';
  const isDeveloperLocalSection = anchor === 'developer-local-journey';
  const isDeveloperAiSection = anchor === 'developer-ai-assisted';
  const isDeveloperOwnershipSection = anchor === 'developer-ownership';
  const isEcosystemOverviewSection = anchor === 'ecosystem-overview';
  const isEcosystemRolesSection = anchor === 'ecosystem-roles';
  const isEcosystemContributionSection = anchor === 'ecosystem-contribution';
  const isEcosystemJourneySection = anchor === 'ecosystem-journey';
  const isFeaturePageSection =
    isFeatureOverviewSection ||
    isFeaturePillarsSection ||
    isFeatureCapabilitiesSection ||
    isFeatureMvpSection;
  const isProductPageSection =
    isProductOverviewSection ||
    isProductSuiteSection ||
    isProductReadinessSection;
  const isSupportPageSection =
    isSupportOverviewSection ||
    isSupportPathsSection ||
    isSupportResponseSection ||
    isSupportBoundariesSection;
  const isDeveloperPageSection =
    isDeveloperLocalSection ||
    isDeveloperAiSection ||
    isDeveloperOwnershipSection;
  const isEcosystemPageSection =
    isEcosystemOverviewSection ||
    isEcosystemRolesSection ||
    isEcosystemContributionSection ||
    isEcosystemJourneySection;
  const cards = items<{
    title?: unknown;
    text?: unknown;
    symbol?: unknown;
  }>(p, 'items');
  return (
    <section
      className={`band${isFeaturesSection ? ' features-section' : ''}${isProductsSection ? ' products-section' : ''}${isSupportSection ? ' support-section' : ''}${isEcosystemSection ? ' ecosystem-section' : ''}${isAboutPrinciplesSection ? ' about-principles-section' : ''}${isAboutMvpSection ? ' about-mvp-section' : ''}${isFeatureOverviewSection ? ' feature-overview-section' : ''}${isFeaturePillarsSection ? ' feature-pillars-section' : ''}${isFeatureCapabilitiesSection ? ' feature-capabilities-section' : ''}${isFeatureMvpSection ? ' feature-mvp-section' : ''}${isProductOverviewSection ? ' product-overview-section' : ''}${isProductSuiteSection ? ' product-suite-section' : ''}${isProductReadinessSection ? ' product-readiness-section' : ''}${isSupportOverviewSection ? ' support-overview-section' : ''}${isSupportPathsSection ? ' support-paths-section' : ''}${isSupportResponseSection ? ' support-response-section' : ''}${isSupportBoundariesSection ? ' support-boundaries-section' : ''}${isDeveloperLocalSection ? ' developer-local-section' : ''}${isDeveloperAiSection ? ' developer-ai-section' : ''}${isDeveloperOwnershipSection ? ' developer-ownership-section' : ''}${isEcosystemOverviewSection ? ' ecosystem-overview-section' : ''}${isEcosystemRolesSection ? ' ecosystem-roles-section' : ''}${isEcosystemContributionSection ? ' ecosystem-contribution-section' : ''}${isEcosystemJourneySection ? ' ecosystem-journey-section' : ''}`}
      id={anchor || undefined}
    >
      <div className="section-wrap">
        <div
          className={
            isFeaturesSection
              ? 'features-intro'
              : isEcosystemSection ||
                  isAboutMvpSection ||
                  isFeaturePageSection ||
                  isProductPageSection ||
                  isSupportPageSection ||
                  isDeveloperPageSection ||
                  isEcosystemPageSection
                ? 'ecosystem-intro'
                : undefined
          }
        >
          <Header component={component} />
          {isEcosystemSection ? (
            <div className="ecosystem-statement">
              <p>{text(p, 'body')}</p>
              {strings(p, 'statements').map((statement) => (
                <span key={statement}>{statement}</span>
              ))}
            </div>
          ) : isAboutMvpSection ? (
            <div className="mvp-scale-statement">
              <p>{text(p, 'body')}</p>
              <span>Fast prototype</span>
              <span>Governed foundation</span>
              <span>Scalable product</span>
            </div>
          ) : isFeaturePageSection ||
            isProductPageSection ||
            isSupportPageSection ||
            isDeveloperPageSection ||
            isEcosystemPageSection ? (
            <div className="feature-page-statement">
              <p>{text(p, 'body')}</p>
              {!isFeatureOverviewSection &&
              !isProductOverviewSection &&
              !isSupportOverviewSection &&
              !isDeveloperLocalSection &&
              !isEcosystemOverviewSection ? (
                <>
                  <span>
                    {isSupportPageSection
                      ? 'Evidence-led'
                      : isDeveloperPageSection
                        ? 'AI-assisted'
                        : isEcosystemPageSection
                          ? 'Shared'
                          : 'Reusable'}
                  </span>
                  <span>
                    {isSupportPageSection
                      ? 'Impact-based'
                      : isDeveloperPageSection
                        ? 'Contract-aware'
                        : isEcosystemPageSection
                          ? 'Owned'
                          : 'Governed'}
                  </span>
                  <span>
                    {isSupportPageSection
                      ? 'Contract-aware'
                      : isDeveloperPageSection
                        ? 'Project-owned'
                        : isEcosystemPageSection
                          ? 'Evolving'
                          : 'Extensible'}
                  </span>
                </>
              ) : null}
            </div>
          ) : isFeaturesSection ? (
            <div className="features-visual">
              <ReferenceImage
                component={component}
                className="band-reference-image"
              />
            </div>
          ) : (
            <ReferenceImage
              component={component}
              className="band-reference-image"
            />
          )}
        </div>
        {(isProductsSection || isSupportSection) && text(p, 'body') ? (
          <p
            className={
              isProductsSection ? 'products-intro-copy' : 'support-intro-copy'
            }
          >
            {text(p, 'body')}
          </p>
        ) : null}
        <div
          className={`card-grid${isFeaturesSection ? ' features-grid' : ''}${isProductsSection ? ' products-grid' : ''}${isSupportSection ? ' support-grid' : ''}${isEcosystemSection ? ' ecosystem-grid' : ''}${isAboutPrinciplesSection ? ' about-principles-grid' : ''}${isAboutMvpSection ? ' mvp-scale-grid' : ''}${isFeatureOverviewSection ? ' feature-overview-grid' : ''}${isFeaturePillarsSection ? ' feature-pillars-grid' : ''}${isFeatureCapabilitiesSection ? ' feature-capabilities-grid' : ''}${isFeatureMvpSection ? ' feature-mvp-grid' : ''}${isProductOverviewSection ? ' product-overview-grid' : ''}${isProductSuiteSection ? ' product-suite-grid' : ''}${isProductReadinessSection ? ' product-readiness-grid' : ''}${isSupportOverviewSection ? ' support-overview-grid' : ''}${isSupportPathsSection ? ' support-paths-grid' : ''}${isSupportResponseSection ? ' support-response-grid' : ''}${isSupportBoundariesSection ? ' support-boundaries-grid' : ''}${isDeveloperLocalSection ? ' developer-local-grid' : ''}${isDeveloperAiSection ? ' developer-ai-grid' : ''}${isDeveloperOwnershipSection ? ' developer-ownership-grid' : ''}${isEcosystemOverviewSection ? ' ecosystem-overview-grid' : ''}${isEcosystemRolesSection ? ' ecosystem-roles-grid' : ''}${isEcosystemContributionSection ? ' ecosystem-contribution-grid' : ''}${isEcosystemJourneySection ? ' ecosystem-journey-grid' : ''}`}
        >
          {cards.map((card, index) => (
            <article
              className={`feature-card${isEcosystemSection ? ' ecosystem-card' : ''}${isAboutMvpSection ? ' mvp-scale-card' : ''}${isFeaturePageSection || isProductPageSection || isSupportPageSection || isDeveloperPageSection || isEcosystemPageSection ? ' feature-page-card' : ''}`}
              key={`${component.code}-${index}`}
              tabIndex={isSupportSection ? 0 : undefined}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              {isFeaturesSection ||
              isProductsSection ||
              isSupportSection ||
              isAboutPrinciplesSection ||
              isAboutMvpSection ||
              isFeaturePageSection ||
              isProductPageSection ||
              isSupportPageSection ||
              isDeveloperPageSection ||
              isEcosystemPageSection ? (
                <strong className="feature-symbol" aria-hidden="true">
                  {typeof card.symbol === 'string' ? card.symbol : 'N'}
                </strong>
              ) : null}
              <h3>{typeof card.title === 'string' ? card.title : ''}</h3>
              <p>{typeof card.text === 'string' ? card.text : ''}</p>
            </article>
          ))}
        </div>
        {text(p, 'href') ? (
          <Link
            href={text(p, 'href')}
            label={text(p, 'linkLabel', 'Learn more')}
          />
        ) : null}
      </div>
    </section>
  );
}

/** Render the technologies described by the published section. */
export function TechnologyRenderer({ component }: Props) {
  return (
    <section
      className="technology"
      id={text(component.properties, 'anchor', 'technology')}
    >
      <div className="section-wrap">
        <div className="technology-grid">
          <div className="technology-visual">
            <ReferenceImage
              component={component}
              className="technology-reference-image"
            />
            <div className="technology-visual-code" aria-hidden="true">
              <span>01</span>
              <i />
              <small>Architecture in motion</small>
            </div>
          </div>
          <div>
            <Header component={component} />
            <div className="technology-list">
              {strings(component.properties, 'items').map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Present the repository information and links supplied for the GitHub section. */
export function GithubRenderer({ component }: Props) {
  const p = component.properties;
  const repositories = items<{
    name?: unknown;
    description?: unknown;
    href?: unknown;
    linkLabel?: unknown;
    role?: unknown;
  }>(p, 'repositories');
  return (
    <section className="github-section" id="github">
      <div className="section-wrap">
        <div className="github-heading-grid">
          <Header component={component} />
          <div className="github-intro-copy">
            <p>{text(p, 'body')}</p>
            {safeHref(text(p, 'organizationHref')) ? (
              <a
                className="github-organization-link"
                href={safeHref(text(p, 'organizationHref'))}
                target="_blank"
                rel="noreferrer"
              >
                {text(p, 'organizationLabel', 'Explore GitHub')}
                <span aria-hidden="true">↗</span>
              </a>
            ) : null}
          </div>
        </div>
        {text(p, 'developerHeading') ? (
          <div className="github-developer-journey">
            <ReferenceImage
              component={component}
              className="github-developer-image"
            />
            <div className="github-developer-copy">
              <p className="eyebrow">
                {text(p, 'developerKicker', 'Developer experience')}
              </p>
              <h3>{text(p, 'developerHeading')}</h3>
              <p>{text(p, 'developerBody')}</p>
              {text(p, 'developerHref') ? (
                <Link
                  href={text(p, 'developerHref')}
                  label={text(p, 'developerLinkLabel', 'Developer journey')}
                />
              ) : null}
            </div>
          </div>
        ) : null}
        {text(p, 'repositoryIntro') ? (
          <p className="repository-intro">{text(p, 'repositoryIntro')}</p>
        ) : null}
        <div className="repository-grid">
          {repositories.map((repository, index) => {
            const name =
              typeof repository.name === 'string' ? repository.name : '';
            const href =
              typeof repository.href === 'string'
                ? safeHref(repository.href)
                : undefined;
            const linkLabel =
              typeof repository.linkLabel === 'string'
                ? repository.linkLabel
                : 'View repository';
            return (
              <article key={name}>
                <div className="repository-meta">
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <small>
                    {typeof repository.role === 'string'
                      ? repository.role
                      : 'Open source'}
                  </small>
                </div>
                <h3>{name}</h3>
                <p>
                  {typeof repository.description === 'string'
                    ? repository.description
                    : ''}
                </p>
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer">
                    {linkLabel} <b aria-hidden="true">↗</b>
                  </a>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/** Render public testimonials in the configured section. */
export function TestimonialsRenderer({ component }: Props) {
  const motion = useCarouselMotion();
  const ui = useNexusUi();
  const p = component.properties;
  const runtime = useOptionalNexusRuntimeConfig();
  const [published, setPublished] = useState<{
    scope: string;
    items: readonly TestimonialCard[];
  }>();
  const [active, setActive] = useState(0);
  const region = text(p, 'region', 'global');
  const limit = Number(text(p, 'limit', '8')) || 8;
  const engagementBaseUrl = runtime?.config.endpoints.engagement;
  const channel = runtime?.config.channel;
  const enterpriseCode = runtime?.config.enterpriseCode;
  const locale = runtime?.config.defaultLocale;
  const requestTimeoutMs = runtime?.config.requestTimeoutMs;
  const scope = JSON.stringify([
    engagementBaseUrl,
    enterpriseCode,
    channel,
    locale,
    region,
    limit,
  ]);
  const testimonials = published?.scope === scope ? published.items : [];

  useEffect(() => {
    if (
      !engagementBaseUrl ||
      !channel ||
      !enterpriseCode ||
      !locale ||
      !requestTimeoutMs
    )
      return undefined;
    const controller = new AbortController();
    listTestimonials({
      baseUrl: engagementBaseUrl,
      channel,
      enterpriseCode,
      limit,
      locale,
      region,
      signal: controller.signal,
      timeoutMs: requestTimeoutMs,
    })
      .then((response) => {
        if (!controller.signal.aborted) {
          setPublished({ scope, items: response });
          setActive(0);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setPublished({ scope, items: [] });
      });
    return () => controller.abort();
  }, [
    channel,
    engagementBaseUrl,
    enterpriseCode,
    limit,
    locale,
    requestTimeoutMs,
    region,
    scope,
  ]);

  useEffect(() => {
    if (motion.stopped || testimonials.length < 2) return undefined;
    const timer = window.setInterval(
      () => setActive((value) => (value + 1) % testimonials.length),
      11000,
    );
    return () => window.clearInterval(timer);
  }, [motion.stopped, testimonials.length]);

  const activeTestimonial = testimonials[active] || testimonials[0];
  const activeAvatar =
    activeTestimonial &&
    typeof activeTestimonial.avatarReferenceImageCode === 'string'
      ? referenceImageSource(
          activeTestimonial.avatarReferenceImageCode,
          runtime?.config.endpoints.cms,
        )
      : '';
  const move = (direction: number) => {
    if (!testimonials.length) return;
    setActive(
      (value) =>
        (value + direction + testimonials.length) % testimonials.length,
    );
  };
  const mosaicItems = testimonials.length
    ? Array.from(
        { length: 18 },
        (_, index) => testimonials[index % testimonials.length],
      )
    : [];

  return (
    <section className="testimonials testimonial-showcase" id="testimonials">
      {mosaicItems.length ? (
        <div className="testimonial-mosaic" aria-hidden="true">
          {mosaicItems.map((testimonial, index) => {
            const source =
              typeof testimonial.avatarReferenceImageCode === 'string'
                ? referenceImageSource(
                    testimonial.avatarReferenceImageCode,
                    runtime?.config.endpoints.cms,
                  )
                : '';
            return source ? (
              <PublicationImage
                src={source}
                alt=""
                loading="lazy"
                key={`${String(testimonial.name)}-mosaic-${index}`}
              />
            ) : (
              <span key={`testimonial-mosaic-placeholder-${index}`}>N</span>
            );
          })}
        </div>
      ) : null}
      <div
        className="section-wrap testimonial-stage"
        onFocusCapture={(event) => {
          if (
            event.target instanceof HTMLElement &&
            !event.target.closest('.carousel-control')
          )
            motion.setPaused(true);
        }}
      >
        {testimonials.length > 1 && !motion.reduced ? (
          <button
            className="carousel-control"
            type="button"
            onClick={() => motion.setPaused(!motion.paused)}
          >
            {motion.paused ? ui.resumeRotation : ui.pauseRotation}
          </button>
        ) : null}
        {testimonials.length ? (
          <>
            <button
              className="testimonial-arrow testimonial-arrow-prev"
              type="button"
              onClick={() => move(-1)}
              aria-label={ui.previousTestimonial}
            >
              ←
            </button>
            <div
              className="testimonial-carousel"
              aria-live={motion.stopped ? 'polite' : 'off'}
            >
              <figure key={`${String(activeTestimonial.name)}-${active}`}>
                <div className="testimonial-proof">
                  {activeAvatar ? (
                    <PublicationImage
                      className="testimonial-avatar"
                      src={activeAvatar}
                      alt={
                        typeof activeTestimonial.avatarAlt === 'string'
                          ? activeTestimonial.avatarAlt
                          : ''
                      }
                      loading="lazy"
                    />
                  ) : (
                    <span
                      className="testimonial-avatar-placeholder"
                      aria-hidden="true"
                    >
                      N
                    </span>
                  )}
                </div>
                <blockquote>
                  “
                  {typeof activeTestimonial.quote === 'string'
                    ? activeTestimonial.quote
                    : ''}
                  ”
                </blockquote>
                <figcaption>
                  <strong>
                    {typeof activeTestimonial.name === 'string'
                      ? activeTestimonial.name
                      : ''}
                  </strong>
                  <small>
                    {typeof activeTestimonial.role === 'string'
                      ? activeTestimonial.role
                      : ''}
                  </small>
                </figcaption>
              </figure>
              <div
                className="testimonial-dots"
                aria-label={ui.chooseTestimonial}
              >
                {testimonials.map((testimonial, index) => (
                  <button
                    className={index === active ? 'is-active' : ''}
                    type="button"
                    onClick={() => setActive(index)}
                    aria-label={`${ui.showTestimonial} ${index + 1}`}
                    aria-current={index === active ? 'true' : undefined}
                    key={`${String(testimonial.name)}-${index}`}
                  />
                ))}
              </div>
            </div>
            <button
              className="testimonial-arrow testimonial-arrow-next"
              type="button"
              onClick={() => move(1)}
              aria-label={ui.nextTestimonial}
            >
              →
            </button>
          </>
        ) : (
          <div className="testimonial-empty">
            <p>{text(p, 'emptyMessage', ui.noPublishedTestimonials)}</p>
          </div>
        )}
      </div>
    </section>
  );
}

function CarouselControls({
  active,
  count,
  label,
  onMove,
}: {
  readonly active: number;
  readonly count: number;
  readonly label: string;
  readonly onMove: (direction: number) => void;
}) {
  const ui = useNexusUi();
  return (
    <div className="carousel-controls">
      <span>{`${String(active + 1).padStart(2, '0')} / ${String(count).padStart(2, '0')}`}</span>
      <button
        type="button"
        onClick={() => onMove(-1)}
        aria-label={`${ui.previous} ${label}`}
      >
        ←
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        aria-label={`${ui.next} ${label}`}
      >
        →
      </button>
    </div>
  );
}

function EditorialCarousel({
  component,
  variant,
}: Props & { readonly variant: 'news' | 'blogs' }) {
  const ui = useNexusUi();
  const runtime = useOptionalNexusRuntimeConfig();
  const [delivery, setDelivery] = useState<{
    identity: string;
    entries?: readonly EditorialCard[];
  }>();
  const [active, setActive] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);
  const motion = useCarouselMotion();
  const [attempt, setAttempt] = useState(0);
  const [publicationStepPx, setPublicationStepPx] = useState(0);
  const [publicationResetting, setPublicationResetting] = useState(false);
  const publicationGridRef = useRef<HTMLDivElement>(null);
  const limit = Number(text(component.properties, 'limit', '4')) || 4;
  const autoIntervalMs =
    Number(text(component.properties, 'autoIntervalMs', '9000')) || 9000;
  const contentTypeCode = variant === 'news' ? 'NEWS' : 'BLOG';
  const channel = runtime?.config.channel;
  const editorialBaseUrl = runtime?.config.endpoints.editorial;
  const enterpriseCode = runtime?.config.enterpriseCode;
  const localeCode = runtime?.config.defaultLocale;
  const requestTimeoutMs = runtime?.config.requestTimeoutMs;
  const siteCode = runtime?.mapping.siteCode;
  const hasLiveEditorial =
    Boolean(editorialBaseUrl) &&
    Boolean(channel) &&
    Boolean(enterpriseCode) &&
    Boolean(localeCode) &&
    Boolean(requestTimeoutMs) &&
    Boolean(siteCode);
  const identity = JSON.stringify([
    editorialBaseUrl,
    siteCode,
    enterpriseCode,
    localeCode,
    channel,
    contentTypeCode,
    limit,
    attempt,
  ]);
  const current = delivery?.identity === identity ? delivery : undefined;
  const liveStatus = !current ? 'idle' : current.entries ? 'ready' : 'failed';
  const retryButton = useRetryButton(!current, () => {
    setAttempt((value) => value + 1);
  });
  const entries = current?.entries ?? [];
  const safeActive = entries.length ? Math.min(active, entries.length - 1) : 0;
  const entry = entries[safeActive];
  const move = (direction: number) => {
    if (!entries.length) return;
    setActive((value) => (value + direction + entries.length) % entries.length);
  };

  useEffect(() => {
    if (
      !editorialBaseUrl ||
      !channel ||
      !enterpriseCode ||
      !localeCode ||
      !requestTimeoutMs ||
      !siteCode
    )
      return undefined;
    const controller = new AbortController();
    listEditorialArticles({
      baseUrl: editorialBaseUrl,
      channel,
      contentTypeCode,
      enterpriseCode,
      limit,
      localeCode,
      signal: controller.signal,
      siteCode,
      timeoutMs: requestTimeoutMs,
    })
      .then((articles) => {
        if (controller.signal.aborted) return;
        setDelivery({
          identity,
          entries: articles.map((article) => {
            return {
              href: article.slug
                ? nexusLocaleHref(
                    `/${variant === 'news' ? 'news' : 'blog'}/${article.slug}`,
                    localeCode,
                  )
                : article.href,
              imageAlt: article.imageAlt,
              label:
                contentTypeCode === 'NEWS'
                  ? nexusUi(localeCode).news
                  : nexusUi(localeCode).blog,
              linkLabel: nexusUi(localeCode).readMore,
              referenceImageCode: article.referenceImageCode,
              summary: article.summary,
              title: article.title,
            };
          }),
        });
        setActive(0);
      })
      .catch(() => {
        if (!controller.signal.aborted) setDelivery({ identity });
      });
    return () => controller.abort();
  }, [
    identity,
    channel,
    editorialBaseUrl,
    contentTypeCode,
    enterpriseCode,
    limit,
    localeCode,
    requestTimeoutMs,
    siteCode,
    variant,
    attempt,
  ]);

  useEffect(() => {
    if (autoPaused || motion.stopped || entries.length < 2) return undefined;
    const interval = globalThis.setInterval(() => {
      setActive((value) => value + 1);
    }, autoIntervalMs);
    return () => globalThis.clearInterval(interval);
  }, [autoIntervalMs, autoPaused, motion.stopped, entries.length]);

  useEffect(() => {
    const grid = publicationGridRef.current;
    if (!grid) return undefined;
    const measure = () => {
      const cards = grid.querySelectorAll<HTMLElement>(
        '.blog-publication-card',
      );
      const first = cards.item(0);
      const second = cards.item(1);
      if (first && second) {
        setPublicationStepPx(second.offsetLeft - first.offsetLeft);
      } else if (first) {
        setPublicationStepPx(first.offsetWidth);
      }
    };
    measure();
    const resizeObserver =
      typeof ResizeObserver === 'function'
        ? new ResizeObserver(measure)
        : undefined;
    resizeObserver?.observe(grid);
    globalThis.addEventListener('resize', measure);
    return () => {
      resizeObserver?.disconnect();
      globalThis.removeEventListener('resize', measure);
    };
  }, [entries.length]);

  useEffect(() => {
    if (active < entries.length || entries.length < 2) return undefined;
    const reset = globalThis.setTimeout(() => {
      setPublicationResetting(true);
      setActive(0);
      globalThis.requestAnimationFrame(() => {
        globalThis.requestAnimationFrame(() => setPublicationResetting(false));
      });
    }, 2450);
    return () => globalThis.clearTimeout(reset);
  }, [active, entries.length]);

  const source =
    entry && typeof entry.referenceImageCode === 'string'
      ? mediaImageSource(
          entry.referenceImageCode,
          runtime?.config.endpoints.cms,
        )
      : undefined;
  const href =
    entry && typeof entry.href === 'string' ? safeHref(entry.href) : undefined;

  if (variant === 'blogs' || variant === 'news') {
    const itemLabel = variant === 'news' ? ui.news : ui.blog;
    const fallbackLabel = variant === 'news' ? ui.news : ui.blog;
    const publicationEntries =
      entries.length > 1
        ? [...entries, ...entries.slice(0, Math.min(3, entries.length))]
        : entries;
    const publicationTrackStyle = {
      transform: `translate3d(-${active * publicationStepPx}px, 0, 0)`,
    } as CSSProperties;
    return (
      <section
        className={`editorial-carousel ${variant}-carousel`}
        id={variant}
      >
        <div
          className="section-wrap blog-publications-wrap"
          onMouseEnter={() => setAutoPaused(true)}
          onMouseLeave={() => setAutoPaused(false)}
          onFocus={() => setAutoPaused(true)}
          onBlur={() => setAutoPaused(false)}
        >
          <div className="blog-publications-heading">
            <Header component={component} />
            {entries.length > 1 && !motion.reduced ? (
              <button
                className="carousel-control"
                type="button"
                onClick={() => motion.setPaused(!motion.paused)}
              >
                {motion.paused ? ui.resumeRotation : ui.pauseRotation}
              </button>
            ) : null}
          </div>
          {entries.length ? (
            <div
              className="blog-publications-stage"
              aria-live={autoPaused || motion.stopped ? 'polite' : 'off'}
            >
              {entries.length > 1 ? (
                <button
                  className="blog-publication-arrow blog-publication-arrow-prev"
                  type="button"
                  onClick={() => move(-1)}
                  aria-label={`${ui.previous} ${itemLabel}`}
                >
                  ←
                </button>
              ) : null}
              <div className="blog-publications-viewport">
                <div
                  className={`blog-publication-grid${publicationResetting ? ' is-resetting' : ''}`}
                  ref={publicationGridRef}
                  style={publicationTrackStyle}
                >
                  {publicationEntries.map((blog, index) => {
                    const isClone = index >= entries.length;
                    const blogHref =
                      typeof blog.href === 'string'
                        ? safeHref(blog.href)
                        : undefined;
                    const blogSource =
                      typeof blog.referenceImageCode === 'string'
                        ? mediaImageSource(
                            blog.referenceImageCode,
                            runtime?.config.endpoints.cms,
                          )
                        : undefined;
                    const title =
                      typeof blog.title === 'string' ? blog.title : '';
                    return (
                      <article
                        aria-hidden={isClone ? true : undefined}
                        inert={isClone ? true : undefined}
                        className="blog-publication-card"
                        data-publication-index={index}
                        key={`${title}-${index}`}
                      >
                        {blogSource ? (
                          <EditorialPreviewImage
                            key={blogSource}
                            source={blogSource}
                            href={blogHref}
                            title={title}
                            alt={
                              typeof blog.imageAlt === 'string'
                                ? blog.imageAlt
                                : ''
                            }
                          />
                        ) : null}
                        <div className="blog-publication-copy">
                          <small>
                            {typeof blog.label === 'string'
                              ? blog.label
                              : fallbackLabel}
                          </small>
                          <h3>
                            {blogHref ? <a href={blogHref}>{title}</a> : title}
                          </h3>
                          <p>
                            {typeof blog.summary === 'string'
                              ? blog.summary
                              : ''}
                          </p>
                          {blogHref ? (
                            <a
                              href={blogHref}
                              className="blog-publication-read"
                            >
                              {typeof blog.linkLabel === 'string'
                                ? blog.linkLabel
                                : ui.readMore}
                            </a>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
              {entries.length > 1 ? (
                <button
                  className="blog-publication-arrow blog-publication-arrow-next"
                  type="button"
                  onClick={() => move(1)}
                  aria-label={`${ui.next} ${itemLabel}`}
                >
                  →
                </button>
              ) : null}
            </div>
          ) : hasLiveEditorial && liveStatus !== 'ready' ? (
            <div
              className="empty-note"
              role={liveStatus === 'failed' ? 'alert' : 'status'}
            >
              <p>
                {liveStatus === 'failed'
                  ? ui.articlesUnavailable
                  : ui.loadingArticles}
              </p>
              {liveStatus === 'failed' ? (
                <button
                  type="button"
                  className="carousel-control"
                  {...retryButton}
                >
                  {ui.retry}
                </button>
              ) : null}
            </div>
          ) : (
            <p className="empty-note">
              {text(component.properties, 'emptyMessage')}
            </p>
          )}
          {text(component.properties, 'href') ? (
            <Link
              href={text(component.properties, 'href')}
              label={text(component.properties, 'linkLabel', 'View all')}
            />
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section className={`editorial-carousel ${variant}-carousel`} id={variant}>
      <div className="section-wrap">
        <div className="carousel-heading-row">
          <Header component={component} />
          {entries.length > 1 ? (
            <CarouselControls
              active={safeActive}
              count={entries.length}
              label={variant === 'news' ? 'news item' : 'blog'}
              onMove={move}
            />
          ) : null}
        </div>
        {entry ? (
          <article
            className="editorial-slide"
            key={`${component.code}-${safeActive}`}
            aria-live="polite"
          >
            <div className="editorial-image-wrap">
              {href ? (
                <a
                  className="editorial-image-link"
                  href={href}
                  aria-label={`${ui.open} ${typeof entry.title === 'string' ? entry.title : variant === 'news' ? 'news detail' : 'blog detail'}`}
                >
                  {source ? (
                    <PublicationImage
                      src={source}
                      alt={
                        typeof entry.imageAlt === 'string' ? entry.imageAlt : ''
                      }
                      loading="lazy"
                    />
                  ) : null}
                </a>
              ) : source ? (
                <PublicationImage
                  src={source}
                  alt={typeof entry.imageAlt === 'string' ? entry.imageAlt : ''}
                  loading="lazy"
                />
              ) : null}
              <span>{typeof entry.label === 'string' ? entry.label : ''}</span>
            </div>
            <div className="editorial-copy">
              <small>{`${String(safeActive + 1).padStart(2, '0')} — ${String(entries.length).padStart(2, '0')}`}</small>
              <h3>
                {href ? (
                  <a className="editorial-title-link" href={href}>
                    {typeof entry.title === 'string' ? entry.title : ''}
                  </a>
                ) : typeof entry.title === 'string' ? (
                  entry.title
                ) : (
                  ''
                )}
              </h3>
              <p>{typeof entry.summary === 'string' ? entry.summary : ''}</p>
              {href ? (
                <a href={href}>
                  {typeof entry.linkLabel === 'string'
                    ? entry.linkLabel
                    : 'Read more'}{' '}
                  <b aria-hidden="true">↗</b>
                </a>
              ) : null}
            </div>
          </article>
        ) : (
          <p className="empty-note">
            {text(component.properties, 'emptyMessage')}
          </p>
        )}
        {text(component.properties, 'href') ? (
          <Link
            href={text(component.properties, 'href')}
            label={text(component.properties, 'linkLabel', 'View all')}
          />
        ) : null}
      </div>
    </section>
  );
}

/** Present the available Online News articles in a carousel. */
export function NewsCarouselRenderer({ component }: Props) {
  if (!useOptionalNexusRuntimeConfig()) return null;
  return <EditorialCarousel component={component} variant="news" />;
}

/** Present the available Online Blog articles in a carousel. */
export function BlogCarouselRenderer({ component }: Props) {
  if (!useOptionalNexusRuntimeConfig()) return null;
  return <EditorialCarousel component={component} variant="blogs" />;
}

/** Keeps a single form submission retry tied to its original owner and exact payload until acknowledged. */
function useIntakeAttempt() {
  const pending = useRef<{ fingerprint: string; key: string } | undefined>(
    undefined,
  );
  return {
    keyFor(
      endpoint: string,
      enterprise: string,
      payload: Record<string, string | number>,
    ) {
      const fingerprint = JSON.stringify([endpoint, enterprise, payload]);
      if (!pending.current || pending.current.fingerprint !== fingerprint)
        pending.current = { fingerprint, key: nexusRequestId() };
      return pending.current.key;
    },
    acknowledge(key: string) {
      if (pending.current?.key === key) pending.current = undefined;
    },
  };
}

/** Render the public contact fields and report submission feedback. */
export function ContactRenderer({ component }: Props) {
  const ui = useNexusUi();
  const p = component.properties;
  const runtime = useOptionalNexusRuntimeConfig();
  const contactAttempt = useIntakeAttempt();
  const testimonialAttempt = useIntakeAttempt();
  const href = text(p, 'emailHref') || text(p, 'href');
  const label = text(p, 'emailLabel') || text(p, 'linkLabel');
  const conversationItems = items<{
    title?: unknown;
    text?: unknown;
  }>(p, 'items');
  const testimonialItems = strings(p, 'testimonialItems');
  const staticFormFields = items<{
    name?: unknown;
    label?: unknown;
    type?: unknown;
    multiline?: unknown;
    required?: unknown;
  }>(p, 'formFields');
  const [selection, setSelection] = useState<{
    scope: string;
    version: number;
    fields: readonly NexusContactFormField[];
  }>();
  const [unavailableScope, setUnavailableScope] = useState<string>();
  const [submissionStatus, setSubmissionStatus] = useState<
    'idle' | 'submitting' | 'submitted' | 'failed'
  >('idle');
  const [submissionMessage, setSubmissionMessage] = useState('');
  const [testimonialStatus, setTestimonialStatus] = useState<
    'idle' | 'submitting' | 'submitted' | 'failed'
  >('idle');
  const [testimonialMessage, setTestimonialMessage] = useState('');
  const definitionCode = text(p, 'formDefinitionCode', 'nexus-contact');
  const engagementBaseUrl = runtime?.config.endpoints.engagement;
  const enterpriseCode = runtime?.config.enterpriseCode;
  const requestTimeoutMs = runtime?.config.requestTimeoutMs;
  const formScope = JSON.stringify([
    engagementBaseUrl,
    enterpriseCode,
    definitionCode,
  ]);
  const form = selection?.scope === formScope ? selection : undefined;
  const formFields = form
    ? form.fields.map((field) => {
        const copy = staticFormFields.find(
          (candidate) => candidate.name === field.name,
        );
        return copy && typeof copy.label === 'string'
          ? { ...field, label: copy.label }
          : field;
      })
    : staticFormFields.map((field, index) => {
        const name =
          typeof field.name === 'string' ? field.name : `field-${index}`;
        const type = typeof field.type === 'string' ? field.type : 'text';
        return {
          label: typeof field.label === 'string' ? field.label : name,
          multiline: field.multiline === true || type === 'textarea',
          name,
          required:
            field.required === true ||
            ['contactEmail', 'email', 'message', 'subject'].includes(name),
          type: type === 'email' || type === 'tel' ? type : 'text',
        };
      });

  useEffect(() => {
    if (!engagementBaseUrl || !enterpriseCode || !requestTimeoutMs)
      return undefined;
    const controller = new AbortController();
    getContactForm({
      baseUrl: engagementBaseUrl,
      definitionCode,
      enterpriseCode,
      signal: controller.signal,
      timeoutMs: requestTimeoutMs,
    })
      .then((definition) => {
        if (controller.signal.aborted) return;
        if (!definition?.version || definition.code !== definitionCode) {
          setSelection(undefined);
          setUnavailableScope(formScope);
          return;
        }
        setUnavailableScope(undefined);
        setSelection({
          scope: formScope,
          fields: definition.fields,
          version: definition.version,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSelection(undefined);
          setUnavailableScope(formScope);
        }
      });
    return () => controller.abort();
  }, [
    definitionCode,
    engagementBaseUrl,
    enterpriseCode,
    formScope,
    requestTimeoutMs,
  ]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const engagementEndpoint = runtime?.config.endpoints.engagement;
    if (
      !runtime ||
      !form ||
      !engagementEndpoint ||
      submissionStatus === 'submitting'
    ) {
      setSubmissionStatus('failed');
      setSubmissionMessage(ui.submissionUnavailable);
      return;
    }
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const value = (...names: readonly string[]) => {
      for (const name of names) {
        const raw = formData.get(name);
        if (typeof raw === 'string' && raw.trim()) return raw.trim();
      }
      return '';
    };
    const payload = {
      formDefinitionCode: definitionCode,
      formVersion: form.version,
      contactEmail: value('contactEmail', 'email'),
      contactPhone: value('contactPhone', 'phone', 'telephone'),
      message: value('message', 'body', 'comments'),
      preferredChannel: value('preferredChannel') || 'EMAIL',
      subject:
        value('subject', 'topic') ||
        value('name', 'fullName') ||
        text(p, 'defaultSubject', 'Nexus contact enquiry'),
      type: value('type') || text(p, 'contactType', 'ENQUIRY'),
    };
    setSubmissionStatus('submitting');
    setSubmissionMessage('');
    const key = contactAttempt.keyFor(
      engagementEndpoint,
      runtime.config.enterpriseCode,
      payload,
    );
    submitContact({
      baseUrl: engagementEndpoint,
      enterpriseCode: runtime.config.enterpriseCode,
      idempotencyKey: key,
      payload,
      timeoutMs: runtime.config.requestTimeoutMs,
    })
      .then((submission) => {
        contactAttempt.acknowledge(key);
        setSubmissionStatus('submitted');
        setSubmissionMessage(
          `${ui.requestReceived} ${ui.reference} ${submission.referenceCode}`,
        );
        formElement.reset();
      })
      .catch(() => {
        setSubmissionStatus('failed');
        setSubmissionMessage(ui.submissionUnavailable);
      });
  };

  const handleTestimonialSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const engagementEndpoint = runtime?.config.endpoints.engagement;
    if (!runtime || !engagementEndpoint || testimonialStatus === 'submitting') {
      setTestimonialStatus('failed');
      setTestimonialMessage(ui.submissionUnavailable);
      return;
    }
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const value = (name: string) => {
      const raw = formData.get(name);
      return typeof raw === 'string' ? raw.trim() : '';
    };
    const payload = {
      company: value('company'),
      contactEmail: value('email'),
      name: value('name'),
      role: value('role'),
      sourcePage: '/contact',
      testimonial: value('testimonial'),
    };
    setTestimonialStatus('submitting');
    setTestimonialMessage('');
    const key = testimonialAttempt.keyFor(
      engagementEndpoint,
      runtime.config.enterpriseCode,
      payload,
    );
    submitTestimonialCandidate({
      baseUrl: engagementEndpoint,
      enterpriseCode: runtime.config.enterpriseCode,
      idempotencyKey: key,
      payload,
      timeoutMs: runtime.config.requestTimeoutMs,
    })
      .then((submission) => {
        testimonialAttempt.acknowledge(key);
        setTestimonialStatus('submitted');
        setTestimonialMessage(
          `${ui.testimonialReceived} ${ui.reference} ${submission.referenceCode}`,
        );
        formElement.reset();
      })
      .catch(() => {
        setTestimonialStatus('failed');
        setTestimonialMessage(ui.submissionUnavailable);
      });
  };

  return (
    <section className="contact-section" id={text(p, 'anchor') || undefined}>
      <div className="section-wrap">
        <div className="contact-heading-grid">
          <Header component={component} />
          <div className="contact-intro">
            <p>{text(p, 'body')}</p>
            {href ? <Link primary href={href} label={label} /> : null}
          </div>
        </div>
        {conversationItems.length ? (
          <div className="conversation-grid">
            {conversationItems.map((item, index) => (
              <article key={`${component.code}-conversation-${index}`}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <h3>{typeof item.title === 'string' ? item.title : ''}</h3>
                <p>{typeof item.text === 'string' ? item.text : ''}</p>
              </article>
            ))}
          </div>
        ) : null}
        {formFields.length ? (
          <div className="contact-form-panel">
            <div className="contact-form-visual">
              <ReferenceImage
                component={component}
                className="contact-form-image"
              />
              <span>{text(p, 'formVisualCaption')}</span>
            </div>
            <div className="contact-form-content">
              <p className="contact-form-kicker">
                {text(p, 'formKicker', 'Contact Nodics')}
              </p>
              <h3>{text(p, 'formHeading', "Let's start working")}</h3>
              <p className="contact-form-body">{text(p, 'formBody')}</p>
              <form className="contact-form" onSubmit={handleSubmit}>
                {formFields.map((field, index) => {
                  const name = field.name || `field-${index}`;
                  const fieldLabel = field.label || name;
                  return (
                    <label
                      className={field.multiline ? 'is-message' : undefined}
                      key={`${component.code}-field-${name}`}
                    >
                      <span>{fieldLabel}</span>
                      {field.multiline ? (
                        <textarea
                          name={name}
                          required={field.required}
                          rows={3}
                        />
                      ) : (
                        <input
                          name={name}
                          required={field.required}
                          type={field.type || 'text'}
                        />
                      )}
                    </label>
                  );
                })}
                <div className="contact-form-action">
                  <button
                    type="submit"
                    disabled={
                      !runtime || !form || submissionStatus === 'submitting'
                    }
                  >
                    {text(p, 'formSubmitLabel', 'Send enquiry')}
                  </button>
                  <small aria-live="polite">
                    {(unavailableScope === formScope &&
                      ui.submissionUnavailable) ||
                      submissionMessage ||
                      (runtime
                        ? text(
                            p,
                            'formStatus',
                            'Submissions are routed through Nodics Engagement.',
                          )
                        : text(
                            p,
                            'formStatus',
                            'Leave your details and the Nodics team will get back to you shortly.',
                          ))}
                  </small>
                </div>
              </form>
            </div>
          </div>
        ) : null}
        {text(p, 'testimonialHeading') ? (
          <div className="contact-testimonial-panel">
            <div>
              <p className="contact-form-kicker">
                {text(p, 'testimonialKicker', ui.testimonialInvitation)}
              </p>
              <h3>{text(p, 'testimonialHeading')}</h3>
              <div className="contact-testimonial-copy">
                <p>{text(p, 'testimonialBody')}</p>
                {testimonialItems.length ? (
                  <ul>
                    {testimonialItems.map((item, index) => (
                      <li key={`${component.code}-testimonial-${index}`}>
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
            <div>
              {testimonialItems.length ? (
                <p className="contact-testimonial-form-note">
                  {ui.testimonialNote}
                </p>
              ) : null}
              <form
                className="contact-testimonial-form"
                onSubmit={handleTestimonialSubmit}
              >
                <label>
                  <span>{ui.testimonialName}</span>
                  <input name="name" required type="text" />
                </label>
                <label>
                  <span>{ui.testimonialEmail}</span>
                  <input name="email" required type="email" />
                </label>
                <label>
                  <span>{ui.testimonialRole}</span>
                  <input name="role" type="text" />
                </label>
                <label>
                  <span>{ui.testimonialOrganization}</span>
                  <input name="company" type="text" />
                </label>
                <label className="is-message">
                  <span>{ui.testimonialExperience}</span>
                  <textarea name="testimonial" required rows={4} />
                </label>
                <div className="contact-form-action testimonial-action">
                  <button
                    type="submit"
                    disabled={!runtime || testimonialStatus === 'submitting'}
                  >
                    {text(p, 'testimonialLinkLabel', ui.shareTestimonial)}
                  </button>
                  <small aria-live="polite">
                    {testimonialMessage ||
                      (runtime
                        ? text(p, 'testimonialStatus', ui.testimonialReview)
                        : ui.submissionUnavailable)}
                  </small>
                </div>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
