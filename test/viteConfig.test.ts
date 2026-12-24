import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';
import { buildRuntimeConfig, resolveNexusEnv } from '../vite.config';

describe('Nexus Vite configuration', () => {
  it('loads the same public settings from dotenv and literal GitHub environment values', () => {
    const example = readFileSync('.env.example', 'utf8');
    const workflow = Object.fromEntries(
      example
        .split(/\r?\n/)
        .filter((line) => line.startsWith('NEXUS_'))
        .map((line) => {
          const separator = line.indexOf('=');
          return [line.slice(0, separator), line.slice(separator + 1)];
        }),
    );
    expect(buildRuntimeConfig(workflow)).toEqual(
      buildRuntimeConfig(resolveNexusEnv({}, parseEnv(example))),
    );
  });

  it('lets deployment environment values override loaded env files', () => {
    expect(
      resolveNexusEnv(
        {
          NEXUS_BUILD_SOURCEMAP: 'true',
          NEXUS_CORPORATE_SITE: 'localSite',
        },
        {
          NEXUS_BUILD_SOURCEMAP: 'false',
          NEXUS_CORPORATE_HOSTS: 'nodics.in,www.nodics.in',
        },
      ),
    ).toMatchObject({
      NEXUS_BUILD_SOURCEMAP: 'false',
      NEXUS_CORPORATE_SITE: 'localSite',
      NEXUS_CORPORATE_HOSTS: 'nodics.in,www.nodics.in',
    });
  });
});
