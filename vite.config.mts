// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';

export default defineConfig({
  plugins: [
    react(),
    dts({
      insertTypesEntry: true,
      exclude: ['src/**/*.spec.ts', 'src/**/*.spec.tsx'],
    }),
  ],
  build: {
    outDir: 'dist',
    lib: {
      entry: 'src/index.ts',
      name: 'ReactRouterPersistentState',
      fileName: (format) => `react-router-persistent-state.${format}.js`,
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react-router'],
      output: {
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
        },
      },
    },
  },
});
