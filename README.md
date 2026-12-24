# Nodics Nexus

Nodics Nexus is the public React frontend for the Nodics corporate website and
approved public documentation. It serves `nexusCorporateSite` locally and
renders backend-owned WCMS content through an allowlisted component registry.

## AI tool entry

A beginner user can start from Codex, Claude Code, GitHub Copilot, or another
repository-aware AI coding tool by providing the Nexus GitHub repository URL
directly. The user does not need to run `nodics.installer` first for repository
analysis or source work. The AI tool must read root `AGENTS.md`, then this
README, then the nearest feature README/AGENTS or focused tests before changing
files. Use `nodics.installer` only when creating, repairing, or operating a
local customer workspace that includes Nexus or a customer-named corporate site
derived from Nexus.

## Local startup

Run `npm ci` and `npm run dev` in this repository. Nexus starts independently
of backend services and displays its own service-unavailable/retry state when
Online CMS cannot be reached. Its tests run here with `npm test`.

Public bootstrap outages use the same frontend recovery presentation: a generic
site-unavailable message and an explicit Try again action, never raw transport or
configuration diagnostics. Retry reloads public configuration and revalidates the
deployment host mapping before CMS delivery; it does not substitute business
content, cached endpoints or another Site. Pending work is cancelled on unmount.
CMS delivery retains its own explicit retry and page-not-found handling.
If a keyboard retry fails again, Nexus restores focus to the replacement button
unless the visitor moved to another control while waiting.
These neutral offline fallbacks belong to the frontend because published copy
cannot be fetched during an outage; normal page copy remains CMS-owned.
`test/NexusBootstrap.test.tsx` and `test/CmsPage.test.tsx` cover recovery, diagnostic
redaction, fail-closed host admission and unchanged public request scope.

Start the backend separately. In Axis, initialize Nexus through **Setup &
Accelerators** and approve its immutable Staged publication. Nexus reads only
approved Online content. See [independent Docker startup](docker/README.md).

Open <http://localhost:3200>. Public runtime configuration is generated as
`/nexus-config.json` and contains no secrets. Unknown hosts fail closed.

## Corporate scope

The homepage contains Hero, About, Features, Products, Solutions, Technology,
Support, Testimonials, Blogs, News, GitHub, Ecosystem, and Contact. Products and
Solutions menu links target homepage sections; section calls to action open the
detailed `/products` dashboard and `/solutions` page.
Additional routes cover About, Platform, Developers, Ecosystem, Testimonials,
Contact, Privacy, Terms, and Cookies. Public documentation links resolve to
the approved Online documentation catalogue. Its renderer supports safe inline
links, Media-backed images, tables and diagrams. Documentation is maintained
directly in backend CMS data; there is no separate source-page generator.
Authoring-only visual requirements stay in the delivery
metadata. Wiki, News, Blogs, and commerce
accelerator storefronts remain separate journeys.

## Verify

```bash
npm run verify
```

Documentation routes reuse the host site's published CMS header and footer.
Wiki and article banners use the same 390px page-hero styling, image treatment,
typography, and transparent-at-top header as About and Features.
If that host publication is unavailable, published documentation stays readable
without substituting hardcoded navigation. Desktop documentation uses equal-height
navigation and article panels with independent, keyboard-accessible scrolling,
similar to Axis. On narrow screens the article follows the page flow and the
navigation has a bounded scroll area.

The documentation-area strip links Framework, Axis, selected additional sites
and Swagger on the gateway, article pages and API reader. It reuses the supported reader route-to-Site
bindings in `src/documentation/documentationRoutes.ts`; these bindings are not a
second publication catalogue. `DocumentationSourceNavigation` takes pack titles
and availability from public Online CMS responses, reuses the current article's
navigation, and checks roots independently through the configured CMS
endpoint. A missing or unverified pack is disabled with retry guidance; it cannot
hide the other packs or the native Swagger reader. `/docs/api` remains an alias
of `/docs/swaggers`. Publication is not implied by a known frontend route.

Swagger and published articles share `DocumentationHero`, so the banner,
breadcrumbs and source strip keep the same position when switching areas. The
API reader uses the documentation content width and a subordinate contract
heading. This is frontend presentation only: OpenAPI remains backend-owned,
public requests omit credentials, and authorization/execution controls stay
unavailable. No CMS reimport is needed for this layout change.

Documentation-to-documentation links navigate in place with browser history,
including back/forward; modified clicks, downloads, external links and same-page
anchors retain native behavior. The published host shell and documentation strip
stay mounted while only the reader shows its loading/error state. Late article
responses are cancelled and cannot replace a newer route. Source publication
checks run when the strip mounts, configuration changes, or the user retries,
not on every article transition. Published header arrival does not remount the
reader. Mermaid is loaded only for articles containing diagrams. These are
Nexus-owned loading improvements; they do not cache authorization, change
publication rules, or require backend data imports.

Customize pack names in the owning backend documentation navigation records and
publish normally. A new reader Site also needs a frontend route binding, as it did
before this strip; do not add runtime ports, credentials, content, or customer
project configuration here. Links support keyboard focus and `aria-current`;
mobile uses two columns without horizontal page overflow. Focused source-strip
tests cover published titles, partial failures/retry, response identity, stale
request cancellation and strict route boundaries.

CMS owns content and publication. Nexus owns only executable renderers and safe
browser behavior. Partners customize content through backend project modules
and customize presentation through allowlisted renderers without copying CMS
authority into the browser.

The corporate renderer accepts template contracts 0 (current reference data)
and 1 (the earlier frontend contract). Page/component renderers still require
their allowlisted version 1; other template versions remain unsupported.

## Product presentation

`nexus.component.product-portfolio` presents the homepage showcase in compact mode and the `/products` editorial catalogue in dashboard mode. Managed `products` supply titles, descriptions, audiences, capabilities, adoption guidance, safe local detail links, and desktop/mobile Media references. The dashboard filters product entries while retaining the full comparison.

`nexus.component.product-story` renders individual product outcomes, galleries, capabilities, workflows, adoption guidance and FAQs. Both renderers consume WCMS content owned by the backend Nexus accelerator's `nexus.web` module; they do not load product data from a frontend registry. Unavailable media references render no image, and invalid product destinations do not become navigable links. Customize copy and screenshots in the governed CMS release; customize layout here. Product selectors and galleries support keyboard interaction, and motion respects reduced-motion preferences.

### Solutions presentation

`nexus.component.solutions` renders a visual homepage overview (`mode: overview`)
and an expanded solution page (`mode: detail`). The backend Nexus accelerator's `nexus.web` module owns the
component copy, entries, flow labels, use cases, scope, delivery steps and links.
The local renderer owns layout and decorative workflow illustrations; these are
concept diagrams, not application screenshots. The expanded view includes the
same workflow labels as readable text. Only `data` selects the data visual;
other values use the operations visual. Entries accept validated anchor IDs and
local links only. Missing arrays render empty, invalid links are omitted, and CMS
values never execute as markup or code. Content customization follows WCMS
Staged publication; presentation changes stay in this focused renderer and CSS.

About links directly to the homepage About section. Features follows it in the
homepage flow and retains its detail page and footer link, without a separate
header item or submenu. About remains active for the Features section/page.

## Editorial renderer extension

Homepage testimonials render only the current public Engagement projection for the selected Enterprise, region, channel and language. An empty or unavailable owner response leaves the section empty. CMS may author the heading and empty message. The testimonial owner controls attribution, quote and portrait permissions.

Homepage News and Blog cards treat preview media as optional. An absent or failed
image, including an unusable one-pixel preview, leaves the title, summary and article link readable without an empty frame
or an additional empty focus target. Media failure never changes publication
visibility or substitutes another article's image. The Editorial renderer tests
cover both missing references and image-load failure.

Nexus provides nine allow-listed renderer keys: listing, card, detail, featured, latest, taxonomy, author, related, and series. They consume only sanitized properties delivered through CMS component contracts and never execute backend-provided markup, scripts, imports, or event handlers.

A customer adds a replacement by implementing a focused React component, registering a project-owned logical key in the local renderer registry, and contributing the matching CMS type-code and renderer-mapping records from the customer backend data pack. Editorial data, workflow, publication, permissions, and delivery filtering remain backend-owned.

The backend Nexus accelerator's `nexus.web` module demonstrates standard listing and detail pages. Its structured source is authoritative; regenerate the backend content pack after changes.

## Documentation ownership

This README owns frontend contributor guidance; do not add a separate `docs/`
tree. Published content authoring and business guidance are backend-owned. See
[the Nexus content guide](../../nodics.ai/nodics.accelerators/modules/nexus/modules/nexus.web/data/docs-v001/records/documentation/nexus_webDocumentationComponentData.js#L22)
and [the reference content module](../../nodics.ai/nodics.accelerators/modules/nexus/modules/nexus.web/README.md).

The Nexus hero and shared content/card section heading renderers prefer the CMS-declared `title` property, including its resolved locale variant, and retain `heading` as the legacy source fallback. This aligns Axis-authored content with the existing localized type contract. Text remains React-escaped; renderer keys, host/Site admission and Online publication gates are unchanged.

Both registered hero renderer IDs (`nexus.component.page-hero` and `nexus.hero`)
count as delivered page heroes. A standard page uses its fallback banner only
when no delivered hero is present, preventing duplicated H1 banners for pages
created in Axis Designer. Page and template renderer admission remain separate.

Public Blog and News links use one bounded slug segment. Host mapping selects the
Site, and public bootstrap supplies the Editorial Online endpoint. CMS supplies
the published site shell. Editorial supplies the article title, summary and body,
including when a published CMS page also exists at the article URL. A missing
CMS route can use the site's published shell. Denied, failed or incompatible
CMS responses retain their own error handling.

The reader checks article identity, Site, locale, slug and content type.
Live listings and homepage carousels show links only for matching Online
articles. A withdrawal removes those links and shows an explicit unavailable
state at the former URL. A failed delivery read offers manual retry. Switching
scopes discards old responses. Independent CMS pages retain their own published
content. Partners extend editorialRoutes and EditorialArticleView to change
article presentation.

Independent article pages request SiteShell's solid header presentation, reserving
its height before the published navigation arrives. This keeps the existing
reverse Nodics mark and menu readable on the light article surface. Other page
header modes remain controlled by their existing composition.

The article's semantic reading order places its title and story before the
metadata/takeaway sidebar. Desktop CSS retains the sidebar column; narrow screens
follow the same title-first order without duplicating headings or body content.

Published Nexus header content can supply `languages` entries (`locale`, `label`, safe local `href`). The `lang` URL query controls presentation only; host admission still selects the Site and the CMS owner validates locale availability. Language changes follow ordinary browser navigation/history, set document language and direction, and never change tenant or catalog. Arabic homepage links explicitly identify detail and guide content available in English. Contact field translations may change labels only; the Engagement owner retains field identities, validation and submission authority.

Carousel renderers expose keyboard-operable previous/next and persistent pause controls. Automatic rotation stops for the operating system reduced-motion preference, including preference changes during a visit. Cloned publication cards are inert, and unavailable live Editorial lists expose Retry instead of an empty-content claim. Article/listing round trips retain the selected delivery locale.
The hero requests only the active slide image; inactive full-resolution images do not compete with initial content. Each slide keeps its governed Media reference and is fetched when selected.
The documentation-area strip reuses the current published article for its own source and defers that source while the article is loading. It reads other pack roots independently and checks the root separately only if the article fails; source availability is never inferred from a route name. An individually published article can carry a navigation component containing just that route. Its sidebar reads the same guide’s published homepage for the wider index, matching the site, route, locale, channel and renderer contract. If the library read fails the article and its own navigation remain available.

Nested public content uses the same allowlisted renderer, version, channel and visibility checks as root content, in the saved child order. A hidden or incompatible parent cannot expose its children. Carousel renderers own their slides and are excluded from generic child rendering to prevent duplicates. Custom containers must declare this child ownership explicitly; `test/RendererRegistry.test.tsx` protects nested ordering and admission.

## Contact form identity

The Contact component reads the published form definition from Engagement.
The imported definition code identifies the form. Its current version has a
separate record code. Submit the definition code and numeric version together
and keep them in the retry identity. A missing, malformed or mismatched
definition leaves submission unavailable. Static labels alone cannot enable
submission. A guest acknowledgement confirms intake only. Contact and Testimonial
forms retain the text and retry key until Engagement returns a nonblank
reference without conflicting evidence. Preserve that check when customizing
the CMS wording. Only the owner decides verification or publication.
See the two form recovery cases in [CmsPage](test/CmsPage.test.tsx).

### Additional documentation sites

Framework and Axis are built in. Select each additional published site through
`documentationSources` in the deployment's Nexus runtime JSON. For Vite use
`NEXUS_DOCUMENTATION_SOURCES` as shown in `.env.example`. Keep the JSON array
on one line without outer quotes in that file. GitHub Actions preserves those
quotes when it copies values into `GITHUB_ENV`. Each entry supplies
a unique site, a path such as `/docs/retailer` and a fallback title. The
reference deployment selects Kickoff. Only verified Online responses enable
links. Query parameters and returned page content cannot register a destination.
