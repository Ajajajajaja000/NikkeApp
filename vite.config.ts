import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";

const offlineAssets: Plugin = {
  name: "nikke-offline-assets",
  apply: "build",
  generateBundle: {
    order: "post",
    async handler(_options, bundle) {
      const html = bundle["index.html"];
      if (html?.type !== "asset") throw new Error("オフライン起動用のindex.htmlを取得できませんでした。");
      const assets = Object.keys(bundle).filter((file) => file !== "index.html").sort();
      const content = new TextEncoder().encode(`${assets.join("\n")}\n${String(html.source).replace(/\r\n/g, "\n")}`);
      const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", content));
      const version = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 20);
      this.emitFile({
        type: "asset", fileName: "sw-assets.js",
        source: `self.NIKKE_BUILD = ${JSON.stringify({ version, assets })};\n`,
      });
    },
  },
};

export default defineConfig({
  // 相対パスなら GitHub Pages のサブディレクトリでもそのまま動く。
  base: "./",
  plugins: [react(), offlineAssets],
  test: { include: ["tests/**/*.test.ts"] },
});
