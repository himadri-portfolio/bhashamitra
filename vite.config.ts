import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import * as path from 'node:path';
import os from 'os';
import license from 'rollup-plugin-license';

// --- License header loading ---
const LICENSE_HEADER_FILE = path.resolve(__dirname, 'LICENSE_HEADER.txt');

let licenseBanner = '';
try {
  licenseBanner = fs.readFileSync(LICENSE_HEADER_FILE, 'utf-8');
  console.log('License header loaded successfully from LICENSE_HEADER.txt');
} catch {
  console.error('Error loading LICENSE_HEADER.txt. Build will continue without license header.');
}
// -----------------------------

// Check for certificates in multiple locations
function getCertificates() {
  const certLocations = [
    {
      key: path.join(os.homedir(), '.office-addin-dev-certs', 'localhost.key'),
      cert: path.join(os.homedir(), '.office-addin-dev-certs', 'localhost.crt')
    },
    {
      key: path.join(os.homedir(), '.office-addin-dev-certs', 'localhost-key.pem'),
      cert: path.join(os.homedir(), '.office-addin-dev-certs', 'localhost.pem')
    },
    {
      key: path.join(__dirname, 'certs', 'localhost.key'),
      cert: path.join(__dirname, 'certs', 'localhost.crt')
    },
    {
      key: path.join(__dirname, 'certs', 'localhost-key.pem'),
      cert: path.join(__dirname, 'certs', 'localhost.pem')
    }
  ];

  for (const location of certLocations) {
    if (fs.existsSync(location.key) && fs.existsSync(location.cert)) {
      console.log('Found certificates at:', location.cert);
      return {
        key: fs.readFileSync(location.key),
        cert: fs.readFileSync(location.cert)
      };
    }
  }

  console.warn('No certificates found. Please run: npx office-addin-dev-certs install --machine');
  return false;
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),

    // Rollup License Plugin configuration
    licenseBanner
      ? license({
          sourcemap: true,
          banner: {
            commentStyle: 'ignored',
            content: licenseBanner
          },
          thirdParty: {
            includePrivate: true,
            output: {
              file: path.join(__dirname, 'dist', 'dependencies.txt'),
              encoding: 'utf8'
            }
          }
        })
      : undefined
  ].filter(Boolean),

  base: '/',
  root: '.',

  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },

  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        taskpane: path.resolve(__dirname, 'taskpane.html'),
        commands: path.resolve(__dirname, 'commands.html')
      }
    }
  },

  publicDir: 'public',

  server: {
    port: 3000,
    host: 'localhost',
    https: getCertificates() || undefined,
    cors: false
  }
});