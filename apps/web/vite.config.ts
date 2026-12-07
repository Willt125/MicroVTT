import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { versionLabel } from './src/lib/build-version.ts';

/** The version to show: package.json's, with the commit unless this is its release tag. */
function appVersion(): string {
  const { version } = JSON.parse(
    readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
  ) as { version: string };
  const git = (...args: string[]): string | null => {
    try {
      return execFileSync('git', args, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    } catch {
      return null;
    }
  };
  const commit = git('rev-parse', '--short', 'HEAD');
  if (commit === null) return versionLabel(version, null);
  return versionLabel(version, {
    commit,
    tagged: git('tag', '--points-at', 'HEAD')?.split('\n').includes(`v${version}`) ?? false,
    dirty: (git('status', '--porcelain', '--untracked-files=no') ?? '') !== '',
  });
}

/** Names the single file after the app, so a copy passed around says what it is. */
const singleFileName = (): Plugin => ({
  name: 'microvtt-single-file-name',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const page = bundle['index.html'];
    if (page) page.fileName = 'microvtt.html';
  },
});

/**
 * A Content Security Policy for the built page. Nothing the app does needs the network, so a
 * file's STYLE blocks (or anything else) can't fetch from elsewhere, or from the app's own server
 * beyond its scripts, styles and workers. The single file runs its
 * scripts inline and starts its workers from blob: URLs. Styles are inline (cue styles are
 * written into <style> elements). Not in the dev server, whose updates need more.
 */
const contentSecurityPolicy = (single: boolean): Plugin => ({
  name: 'microvtt-content-security-policy',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: () => [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: [
            "default-src 'self'",
            `script-src 'self'${single ? " 'unsafe-inline'" : ''}`,
            "style-src 'self' 'unsafe-inline'",
            // The app has no images, media or fonts of its own: a same-origin URL in a STYLE
            // block would still reach the server it is hosted on.
            'img-src data: blob:',
            'media-src data: blob:',
            'font-src data:',
            "worker-src 'self' blob:",
            "connect-src 'self' data: blob:",
            "object-src 'none'",
            "base-uri 'none'",
            "form-action 'none'",
          ].join('; '),
        },
        injectTo: 'head-prepend',
      },
    ],
  },
});

/**
 * Two builds. The default one is a folder for a web server. `--mode single` is one HTML file
 * with everything in it (scripts, styles, both workers), to open from disk or pass around.
 */
export default defineConfig(({ mode }) => ({
  // Relative asset URLs so the built app also works when opened from disk or a sub-path.
  base: './',
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  plugins:
    mode === 'single'
      ? [svelte(), viteSingleFile(), singleFileName(), contentSecurityPolicy(true)]
      : [svelte(), contentSecurityPolicy(false)],
  resolve:
    mode === 'single'
      ? {
          alias: [
            {
              find: /^(.*)\/workers\.ts$/,
              replacement: fileURLToPath(new URL('./src/lib/workers.inline.ts', import.meta.url)),
            },
          ],
        }
      : {},
  build: {
    target: 'es2022',
    ...(mode === 'single' ? { outDir: 'dist-single' } : {}),
  },
  worker: {
    // Classic workers in the single file: a page opened from disk cannot start a module worker
    // from a blob: URL (Chromium refuses it after Vite's fallback could have run).
    format: mode === 'single' ? 'iife' : 'es',
  },
  test: {
    name: 'web',
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
  },
}));
