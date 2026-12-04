import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'TabPal',
    description:
      'Docked Side Panel that reads your active PDF using Gemini, ChatGPT, and Claude web tabs without re-uploading.',
    action: {},
    permissions: ['sidePanel', 'tabs', 'storage', 'scripting'],
    host_permissions: [
      'https://gemini.google.com/*',
      'https://chatgpt.com/*',
      'https://claude.ai/*',
    ],
    optional_host_permissions: ['https://*/*', 'http://*/*', 'file:///*'],
    content_security_policy: {
      extension_pages:
        "script-src 'self'; object-src 'self'; img-src 'self' data:;",
    },
  },
});
