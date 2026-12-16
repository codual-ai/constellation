import { defineConfig } from "vitest/config";

export default defineConfig({
  // Workspace packages resolve to their sources, so tests run without building them first.
  ssr: { resolve: { conditions: ["source"] } },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          include: ["packages/*/tests/**/*.test.ts", "apps/cli/tests/**/*.test.ts"],
          // The map views run in a page, so they have a project of their own below.
          exclude: ["packages/react/**"],
        },
      },
      "apps/web",
      "packages/react",
    ],
  },
});
