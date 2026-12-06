// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';

import pkg from './package.json' with { type: 'json' };

// Dependencies and peer dependencies are resolved from the app's
// node_modules, not bundled: the app must share one copy of React, React
// Router (its contexts) and @sasha.p/use-persistent-state with this library.
const externalPackages = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
  'react-router',
];
const isExternal = (id: string) =>
  externalPackages.some((name) => id === name || id.startsWith(`${name}/`));

export default defineConfig({
  plugins: [react(), dts({ insertTypesEntry: true })],
  build: {
    outDir: 'dist',
    lib: {
      entry: 'src/index.ts',
      name: 'ReactRouterPersistentState',
      fileName: (format) => `react-router-persistent-state.${format}.js`,
    },
    rollupOptions: {
      external: isExternal,
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
          'react-router-dom': 'ReactRouterDOM',
          '@sasha.p/use-persistent-state': 'UsePersistentState',
          'lodash.pickby': 'pickBy',
        },
      },
    },
  },
});
