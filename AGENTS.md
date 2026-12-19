# Nodics Nexus Frontend Contract

- `nodics.nexus` is an independent public frontend. It owns executable React
  renderers, routing presentation, design tokens, accessibility, responsive
  behavior, SEO projection, public runtime configuration, and frontend tests.
- The backend Nexus accelerator's `nexus.web` module owns the reference corporate
  Sites, catalogs, pages, components, routes, navigation and renderer mappings.
  Customer backend modules own their overlays. Do not place importable records here.
- Consume only trusted, versioned CMS delivery contracts. Renderer keys are
  allowlisted logical identifiers; never execute CMS-provided HTML, CSS,
  JavaScript, URLs, imports, expressions, or event handlers.
- Resolve the Site from a deployment-owned host allowlist. Query parameters,
  paths, storage, or caller content must never select another Site or catalog.
- Keep secrets, credentials, provider paths, signed URLs, business authority,
  and authorization policy out of the browser.
- Preserve the Nodics Axis Gold/Charcoal brand foundation. Motion must respect
  `prefers-reduced-motion`; all interactive controls require keyboard focus and
  accessible names.
- Add a renderer as one focused component and register it in the typed local
  registry. Document its CMS owner, properties, failure behavior, and safe
  customization path.
- News, Blogs, Wiki content, and commerce-demo routes are outside the initial
  corporate release.

## AI tool GitHub entry path

A user may start Nexus work from Codex, Claude Code, GitHub Copilot, or another
repository-aware AI coding tool by providing the Nexus GitHub repository URL.
In that path the user does not need to run `nodics.installer` first.

The AI tool must read this `AGENTS.md`, the Nexus README, and the nearest
feature README/AGENTS or focused tests before changing source. Use
`nodics.installer` only when the request is to create, repair, preflight, start,
initialize, accept, or inspect a local customer workspace that includes Nexus.

Frontend startup is independent of backend health. Keep unavailable/retry UI and
frontend tests in this application. Backend API acceptance must never start or
test this frontend. Container deployment is owned by [docker/README.md](docker/README.md).

## Documentation placement

Keep frontend setup, implementation, renderer, customization and verification
guidance in the root README or the nearest existing source, package, test or
Docker README. Do not create a separate frontend `docs/` tree or standalone
product/workflow guides. Keep AGENTS files focused on agent instructions and
preserve code-level JSDoc and focused tests.

Detailed business journeys, administrator guides, backend configuration and
CMS-importable documentation belong to their backend documentation owners.
Link to that canonical content rather than copying it here. Before retiring or
moving guidance, preserve its technical detail and update all references;
historical test statements are not current acceptance evidence.

## Change and promotion checks

Apply the eight Nodics verification principles to human and AI changes.
Trace owners and consumers first. Change affected code, configuration readers,
fixtures, tests and docs together. Review dependency APIs, clean installation
and production advisories. Use this repository's workflow commands locally.
Install the nTooling pre-push check from a trusted Framework root with
`npm run release:check -- --install-hook --repository=/absolute/path/to/checkout`.
Fix failures at the owner. Never bypass a hook, suppress an audit, loosen a
permission or weaken a test. Check scheduled dependency reports where applicable.
Push development first. Only fast-forward master separately to the exact current
remote development commit after its GitHub push matrix succeeds. Record scope,
checks and gaps. Missing evidence blocks promotion.
