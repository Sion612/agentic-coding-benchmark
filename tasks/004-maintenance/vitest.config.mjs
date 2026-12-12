// Executed from the checker's temporary directory.
import { resolve } from "node:path";

const project = process.env.RUBRICTRAIL_SNAPSHOT;

export default {
  root: process.cwd(),
  cacheDir: resolve(".vite"),
  resolve: { alias: { "@": resolve(project, "src") } },
  server: { fs: { allow: [process.cwd(), project] } },
  test: {
    environment: "node",
    include: ["deadline.test.ts"],
  },
};
