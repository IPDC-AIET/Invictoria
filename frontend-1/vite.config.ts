import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const VIRTUAL_MEMBER_IMAGES_ID = "virtual:member-images";
const RESOLVED_VIRTUAL_MEMBER_IMAGES_ID = `\0${VIRTUAL_MEMBER_IMAGES_ID}`;
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"]);

function collectMemberImages(publicDir: string): string[] {
  const membersRoot = path.join(publicDir, "members");
  if (!fs.existsSync(membersRoot)) return [];

  const urls: string[] = [];
  const walk = (dir: string) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        const rel = path
          .relative(publicDir, fullPath)
          .split(path.sep)
          .map(encodeURIComponent)
          .join("/");
        urls.push(`/${rel}`);
      }
    }
  };

  walk(membersRoot);
  return urls.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

function memberImagesPlugin(): Plugin {
  let publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "public");

  return {
    name: "member-images-virtual-module",
    configResolved(config) {
      publicDir = config.publicDir;
    },
    resolveId(id) {
      if (id === VIRTUAL_MEMBER_IMAGES_ID) {
        return RESOLVED_VIRTUAL_MEMBER_IMAGES_ID;
      }
      return undefined;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_MEMBER_IMAGES_ID) {
        const images = collectMemberImages(publicDir);
        return `export default ${JSON.stringify(images)};`;
      }
      return undefined;
    },
    configureServer(server) {
      const membersRoot = path.join(publicDir, "members");
      server.watcher.add(membersRoot);

      const handleChange = (filePath: string) => {
        if (!filePath.startsWith(membersRoot)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_MEMBER_IMAGES_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: "full-reload" });
        }
      };

      server.watcher.on("add", handleChange);
      server.watcher.on("unlink", handleChange);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), memberImagesPlugin()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 3000,
  },
});
