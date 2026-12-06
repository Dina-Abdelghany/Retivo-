import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  // GitHub Pages publishes this project at /Retivo-/; dev server stays at /.
  base: command === "build" ? "/Retivo-/" : "/",
}));
