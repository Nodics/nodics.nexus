export type Properties = Readonly<Record<string, unknown>>;
/** Extract a text property for a CMS renderer. */
export const text = (properties: Properties, key: string, fallback = '') =>
  typeof properties[key] === 'string' ? String(properties[key]) : fallback;
/** Read the child items supplied by a content component. */
export const items = <T extends Record<string, unknown>>(
  properties: Properties,
  key: string,
): readonly T[] =>
  Array.isArray(properties[key])
    ? (properties[key] as T[]).filter(
        (item) => item && typeof item === 'object' && !Array.isArray(item),
      )
    : [];
/** Collect string values from a CMS property. */
export const strings = (
  properties: Properties,
  key: string,
): readonly string[] =>
  Array.isArray(properties[key])
    ? (properties[key] as unknown[]).filter(
        (item): item is string => typeof item === 'string',
      )
    : [];
/** Reject unsafe or malformed destinations before constructing a public link. */
export const safeHref = (value: string): string | undefined => {
  if (
    value !== value.trim() ||
    [...value].some(
      (char) =>
        char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127 || char === '\\',
    ) ||
    value.startsWith('//')
  )
    return undefined;
  if (
    value.startsWith('/') ||
    value.startsWith('#') ||
    value.startsWith('mailto:')
  )
    return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
};
