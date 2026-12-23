import type { CmsComponentContract } from './cmsContract';

/** Decide whether the component should appear in the current page layout. */
export function componentIsVisible(component: CmsComponentContract) {
  return component.active !== false;
}
