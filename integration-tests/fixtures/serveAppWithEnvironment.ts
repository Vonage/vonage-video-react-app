import type { BrowserContext } from '@playwright/test';
import baseURL from '../baseUrl';

export type AppEnvironmentOverrides = Partial<{
  ALLOW_CHAT: 'true' | 'false';
  ALLOW_EMOJIS: 'true' | 'false';
  ALLOW_ARCHIVING: 'true' | 'false';
  ALLOW_SCREEN_SHARE: 'true' | 'false';
  SHOW_PARTICIPANT_LIST: 'true' | 'false';
  BYPASS_WAITING_ROOM: 'true' | 'false';
  DEFAULT_LAYOUT_MODE: 'grid' | 'active-speaker';
}>;

/**
 * Serves the app with some build-time environment values replaced, by rewriting the
 * `KEY:"value"` entries of the bundled app environment as the browser downloads the app scripts.
 * @param {object} args - the arguments
 * @param {BrowserContext} args.context - the context whose pages get the rewritten scripts
 * @param {AppEnvironmentOverrides} args.environment - the environment values to serve
 * @returns {Promise<{ countAppliedOverrides: () => number }>} the number of values replaced so far
 */
const serveAppWithEnvironment = async ({
  context,
  environment,
}: {
  context: BrowserContext;
  environment: AppEnvironmentOverrides;
}): Promise<{ countAppliedOverrides: () => number }> => {
  const appOrigin = new URL(baseURL).origin;
  const overrides = Object.entries(environment).map(([key, value]) => ({
    pattern: new RegExp(String.raw`([{,]\s*["']?${key}["']?\s*:\s*)(["'])[^"']*\2`, 'g'),
    value,
  }));
  let appliedOverrideCount = 0;

  await context.route('**/*', async (route) => {
    const request = route.request();
    const isAppScript =
      request.resourceType() === 'script' && new URL(request.url()).origin === appOrigin;
    if (!isAppScript) return route.fallback();

    const response = await route.fetch();
    const script = await response.text();
    const rewrittenScript = overrides.reduce(
      (currentScript, { pattern, value }) =>
        currentScript.replace(pattern, (_match, prefix: string, quote: string) => {
          appliedOverrideCount += 1;
          return `${prefix}${quote}${value}${quote}`;
        }),
      script
    );

    return route.fulfill({ response, body: rewrittenScript });
  });

  return { countAppliedOverrides: () => appliedOverrideCount };
};

export default serveAppWithEnvironment;
