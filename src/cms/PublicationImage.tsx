import type { ComponentProps } from 'react';
import { useOptionalNexusRuntimeConfig } from '../runtime/NexusRuntimeConfigContext';

/** Requests governed bytes from the selected public Media receiver using anonymous CORS. */
export function PublicationImage({
  src,
  ...properties
}: ComponentProps<'img'>) {
  const endpoint = useOptionalNexusRuntimeConfig()?.config.endpoints.cms;
  let crossOrigin: 'anonymous' | undefined;
  if (endpoint && src && URL.canParse(src, document.baseURI)) {
    const url = new URL(src, document.baseURI);
    if (
      url.origin === new URL(endpoint).origin &&
      url.pathname.startsWith('/nodics/media/v0/content/')
    ) {
      crossOrigin = 'anonymous';
    }
  }
  return <img {...properties} crossOrigin={crossOrigin} src={src} />;
}
