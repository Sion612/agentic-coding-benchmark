import { resolve } from "node:path";

const snapshot = process.env.WHENRESET_SNAPSHOT;
export default {
  root: process.cwd(),
  cacheDir: resolve(".vite"),
  resolve: { alias: { "@src": resolve(snapshot, "src") } },
  server: { fs: { allow: [process.cwd(), snapshot] } },
  test: {
    environment: "jsdom",
    include: ["refresh.test.ts"],
    restoreMocks: true,
  },
};
