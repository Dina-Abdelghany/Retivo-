import { defineConfig } from "vite";

export default defineConfig({
  // GitHub Pages serves this repository from /Retivo-/.
  base: process.env.GITHUB_ACTIONS ? "/Retivo-/" : "/",
});
