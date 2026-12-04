import { nexusLocaleHref } from '../src/runtime/nexusUi';
import { describe, expect, it } from 'vitest';
import { safeHref } from '../src/cms/renderers/propertyReaders';
import { nexusLocale, localeDirection } from '../src/runtime/nexusLocale';
describe('Nexus locale presentation', () => {
  it('accepts a canonical language without reading caller tenant or Site values', () => {
    expect(
      nexusLocale('en', '?lang=AR&site=other&enterpriseCode=foreign'),
    ).toBe('ar');
    expect(localeDirection('ar')).toBe('rtl');
    expect(localeDirection('en')).toBe('ltr');
  });
  it('refuses executable and ambiguous published navigation while retaining local locale links', () => {
    for (const href of [
      'javascript:alert(1)',
      '//foreign.test',
      '/\\foreign.test',
      'data:text/html,bad',
      ' https://foreign.test',
    ])
      expect(safeHref(href)).toBeUndefined();
    expect(safeHref('/?lang=ar#aboutus')).toBe('/?lang=ar#aboutus');
  });
  it('keeps the deployment default for invalid and oversized language inputs', () => {
    for (const value of ['javascript:bad', '../../other', 'a'.repeat(65)])
      expect(nexusLocale('en', '?lang=' + encodeURIComponent(value))).toBe(
        'en',
      );
    expect(nexusLocale('en', '?tab=api')).toBe('en');
  });
});

it('carries only a valid selected language on internal document links', () => {
  const original = window.location.href;
  try {
    window.history.replaceState({}, '', '/docs/framework?lang=ar&site=other');
    expect(nexusLocaleHref('/docs/swaggers')).toBe('/docs/swaggers?lang=ar');
    expect(nexusLocaleHref('/docs/api?p=2#endpoint')).toBe(
      '/docs/api?p=2&lang=ar#endpoint',
    );
    expect(nexusLocaleHref('/docs/api?lang=en')).toBe('/docs/api?lang=en');
    expect(nexusLocaleHref('#section')).toBe('#section');
    expect(nexusLocaleHref('https://example.com/')).toBe(
      'https://example.com/',
    );
    expect(nexusLocaleHref('//example.com/')).toBe('//example.com/');
    window.history.replaceState({}, '', '/docs/framework?lang=invalid_locale');
    expect(nexusLocaleHref('/docs/swaggers')).toBe('/docs/swaggers');
  } finally {
    window.history.replaceState({}, '', original);
  }
});
