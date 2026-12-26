// @ts-check
import sitemap from "@astrojs/sitemap";
import vue from "@astrojs/vue";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://carousellab.risanb.com",
  output: "static",
  trailingSlash: "never",
  build: { format: "file" },
  devToolbar: { enabled: false },
  integrations: [
    vue(),
    sitemap(),
    {
      // Draws a design with the sample photos. `npm run showcase` takes the pictures of the home page from it.
      name: "showcase",
      hooks: {
        "astro:config:setup": ({ command, injectRoute }) => {
          if (command === "dev") {
            injectRoute({ pattern: "/showcase", entrypoint: "./scripts/showcase.astro" });
          }
        },
      },
    },
  ],
  vite: {
    plugins: [tailwindcss()],
    // Film Lab starts module workers that load more files.
    worker: { format: "es" },
    optimizeDeps: { exclude: ["@risan/filmlab"] },
  },
});
