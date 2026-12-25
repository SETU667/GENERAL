// @ts-ignore Node globals are provided by the Vite configuration runtime.
declare const process: { cwd: () => string; env: Record<string, string> };
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "orbit-local-api",
      configureServer(server) {
        Object.assign(process.env, loadEnv("development", process.cwd(), ""));
        server.middlewares.use(async (req: any, res: any, next) => {
          if (req.url?.split("?")[0] !== "/api/orbit") return next();
          try {
            const handler = await server.ssrLoadModule("/api/orbit.js");
            await handler.default(req, res);
          } catch (e) {
            next(e);
          }
        });
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("@dicebear")) return "avatars";

          if (id.includes("node_modules/react-dom/")) return "react-dom";
        },
      },
    },
  },
});
