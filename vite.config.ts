import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');

          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (normalized.includes('/node_modules/xlsx/')) {
            return 'vendor-xlsx';
          }
          if (
            normalized.includes('/node_modules/jszip/') ||
            normalized.includes('/node_modules/pako/') ||
            normalized.includes('/node_modules/lie/') ||
            normalized.includes('/node_modules/immediate/')
          ) {
            return 'vendor-jszip';
          }
          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (
            normalized.includes('/src/data/blueprints/') &&
            /\.(json|ts)$/i.test(normalized)
          ) {
            const fileName = normalized.split('/').pop() ?? 'device';
            return `blueprint-${fileName.replace(/\.(json|ts)$/i, '')}`;
          }
          if (normalized.includes('/src/utils/scriptGenerators.ts')) {
            return 'script-generators';
          }
          if (normalized.includes('/src/components/ArchitecturePage.tsx')) {
            return 'architecture-diagrams';
          }
          if (
            normalized.includes('/src/utils/validation/') ||
            normalized.includes('/src/components/ValidatePage.tsx')
          ) {
            return 'validation-engine';
          }
        },
      },
    },
  },
});
