import { createHash } from 'crypto';
import { resolve } from 'path';
import { defineConfig, type Plugin, type UserConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const OFFLINE_PAGE_FILE_NAME = 'secret-sharer-offline.html';
const INLINE_SCRIPT = /<script\b[^>]*>([\s\S]*?)<\/script>/g;

const page = (name: string): string => resolve(__dirname, `${name}.html`);

const scriptHash = (script: string): string => `'sha256-${createHash('sha256').update(script).digest('base64')}'`;

function allowOnlyInlinedScripts(html: string): string {
  const scripts = [...html.matchAll(INLINE_SCRIPT)].map(([, script]) => script);
  if (scripts.length === 0 || scripts.some((script) => !script.trim())) {
    throw new Error('The offline page must contain only inlined scripts');
  }
  return html.replace("script-src 'self'", `script-src ${scripts.map(scriptHash).join(' ')}`);
}

function offlineRecoveryPage(): Plugin {
  return {
    name: 'offline-recovery-page',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const decryptPage = bundle['decrypt.html'];
        if (decryptPage?.type !== 'asset') throw new Error('The offline build needs decrypt.html');
        delete bundle['decrypt.html'];
        this.emitFile({
          type: 'asset',
          fileName: OFFLINE_PAGE_FILE_NAME,
          source: allowOnlyInlinedScripts(String(decryptPage.source)),
        });
      },
    },
  };
}

const websiteConfig: UserConfig = {
  base: process.env.VITE_BASE_URL || '/',
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: { main: page('index'), encrypt: page('encrypt'), decrypt: page('decrypt') },
    },
  },
};

const offlineConfig: UserConfig = {
  plugins: [viteSingleFile(), offlineRecoveryPage()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    rollupOptions: { input: page('decrypt') },
  },
};

export default defineConfig(({ mode }) => (mode === 'offline' ? offlineConfig : websiteConfig));
