// vite.config.ts
import { defineConfig } from "vite"
import electron from "vite-plugin-electron"
import react from "@vitejs/plugin-react"
import path from "path"

export default defineConfig({
  plugins: [
    react(),
    electron([
      {
        // main.ts
        entry: "electron/main.ts",
        // vite-plugin-electron's default behavior for this (first) entry is
        // to automatically launch Electron itself as soon as the build
        // finishes. But package.json's "start"/"dev" scripts ALSO launch
        // Electron themselves, explicitly, via
        // `wait-on ... && electron ./dist-electron/main.js` -- so every
        // `npm start` was launching two independent, uncoordinated Electron
        // processes (visible in the terminal log as two full app boot
        // sequences, one resolving to the correct
        // ~/Library/Application Support/interview-coder-v1/ userData path
        // and one falling back to the generic .../Electron/ path). Each
        // process ran its own copy of everything -- including its own
        // independent AI pipeline calls -- which is what looked like
        // duplicated/overlapping windows and answers. Overriding onstart to
        // a no-op disables the plugin's own auto-launch so there's exactly
        // one Electron process, started only by the npm script.
        onstart() {
          // Intentionally empty -- see comment above.
        },
        vite: {
          build: {
            outDir: "dist-electron",
            sourcemap: true,
            minify: false,
            rollupOptions: {
              external: ["electron"]
            }
          }
        }
      },
      {
        // preload.ts
        entry: "electron/preload.ts",
        vite: {
          build: {
            outDir: "dist-electron",
            sourcemap: true,
            rollupOptions: {
              external: ["electron"]
            }
          }
        }
      }
    ])
  ],
  base: process.env.NODE_ENV === "production" ? "./" : "/",
  server: {
    port: 54321,
    strictPort: true,
    watch: {
      usePolling: true
    }
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  }
})
