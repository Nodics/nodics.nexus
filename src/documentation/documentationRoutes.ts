/** Supported reader route bindings, shared by page delivery and source navigation.
 * These are not publication records: titles and availability come from Online CMS.
 */
export const documentationRoutes = [
  {
    path: '/docs/framework',
    site: 'nodicsDocumentationSite',
    title: 'Nodics Framework',
  },
  {
    path: '/docs/nodics-axis',
    site: 'axisDocumentationSite',
    title: 'Nodics Axis',
  },
] as const;

export type DocumentationSource = {
  readonly site: string;
  readonly path: string;
  readonly title: string;
};

/** Only the deployment may extend reader destinations. A route cannot shadow another site or API. */
export function parseDocumentationSources(
  input: unknown,
): readonly DocumentationSource[] {
  if (input === undefined) return [];
  if (!Array.isArray(input)) throw new Error('Invalid documentation sources');
  const paths = new Set<string>([
    ...documentationRoutes.map((item) => item.path),
    '/docs/api',
    '/docs/swaggers',
  ]);
  const sites = new Set<string>(documentationRoutes.map((item) => item.site));
  return Object.freeze(
    input.map((value) => {
      const { path, site, title } = value ?? {};
      if (
        typeof path !== 'string' ||
        !/^\/docs\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ||
        typeof site !== 'string' ||
        !/^[A-Za-z][\w.-]*$/.test(site) ||
        typeof title !== 'string' ||
        !title.trim() ||
        sites.has(site) ||
        paths.has(path)
      )
        throw new Error('Invalid or duplicate documentation destination');
      paths.add(path);
      sites.add(site);
      return Object.freeze({ path, site, title: title.trim() });
    }),
  );
}

/** Map the reader path to its documentation source. */
export function documentationSourceForPath(
  path: string,
  additional: readonly DocumentationSource[] = [],
) {
  if (path === '/docs') return documentationRoutes[0];
  return [...documentationRoutes, ...additional].find(
    (source) => path === source.path || path.startsWith(`${source.path}/`),
  );
}

/** Recognize paths served by the API documentation reader. */
export function isApiDocumentationPath(path: string) {
  return path === '/docs/api' || path === '/docs/swaggers';
}
