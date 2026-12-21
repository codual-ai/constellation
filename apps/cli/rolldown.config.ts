import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { builtinModules, createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { defineConfig, type Plugin, type RolldownOptions } from "rolldown";
import { dts } from "rolldown-plugin-dts";
import { z } from "zod";

/**
 * Builds the four parts of `@codual/constellation`, the only package to publish:
 * - the `constellation` command, in one file;
 * - `@codual/constellation/map`, for programs that read a map, with its types;
 * - `@codual/constellation/explore`, for programs that run exploring themselves, with its types;
 * - `@codual/constellation/react`, the map views for React apps, with their types and stylesheet.
 *
 * Constellation's own workspace packages go into each bundle, read from their source. The packages in `dependencies`
 * stay outside, installed by npm next to it. The views also bring their UI packages inside them, so installing the
 * command doesn't install those, and leave React and the layout engine to the app showing them.
 */

const WORKSPACE_PACKAGE = /^@codual\/constellation-[a-z]+(?:\/|$)/;
const SOURCE_CONDITION = "source";
/** The built map page, copied beside the command, where `constellation map` serves it from. */
const MAP_PAGE = "../web/dist";
const VIEWS = "../../packages/react";
const VIEW_STYLES = `${VIEWS}/src/styles.css`;
const VIEWS_OUT = "dist/react";
/** The map canvas's own stylesheet, which the views' stylesheet imports by package name. */
const CANVAS_STYLES = "@xyflow/react/dist/style.css";
/**
 * The React bundle's first lines. Bundling drops each module's "use client" (and warns about it, which the build
 * allows), so the bundle says it once. And a package inside it, which the map canvas uses, loads React with `require`,
 * which a browser doesn't have: this `require` hands it the host's React, the one package it asks for.
 */
const VIEWS_BANNER = `"use client";
import * as hostReact from "react";
const require = (name) => {
  if (name === "react") return hostReact;
  throw new Error(\`The map views can't load \${name}.\`);
};`;
/** What the views leave to the app showing them: React, since there must be one copy of it, and the layout engine. */
const HOST_PACKAGES = ["react", "react-dom", "elkjs"];

const dependenciesSchema = z.object({ dependencies: z.record(z.string(), z.string()) });
const { dependencies } = dependenciesSchema.parse(JSON.parse(readFileSync("package.json", "utf8")));
const installed = Object.keys(dependencies);

const isBuiltin = (id: string) => id.startsWith("node:") || builtinModules.includes(id);
/** Whether `id` is one of `packages` or a file inside one. */
const isFrom = (packages: readonly string[], id: string) =>
  packages.some((name) => id === name || id.startsWith(`${name}/`));
const isInstalled = (id: string) => isFrom(installed, id);
const isPath = (id: string) => id.startsWith(".") || id.startsWith("\0") || path.isAbsolute(id);

/**
 * Whether an import stays outside the bundle. A package that is neither Constellation's own nor in `dependencies`
 * stops the build: bundled, it would ship a copy npm can't update; left out, npm wouldn't install it.
 */
function isExternal(id: string): boolean {
  if (isPath(id) || WORKSPACE_PACKAGE.test(id)) return false;
  if (isBuiltin(id) || isInstalled(id)) return true;
  throw new Error(
    `${id} is imported, but it isn't in the dependencies of @codual/constellation. Add it there.`,
  );
}

/** Copies the built map page beside the command. */
function copyMapPage(): Plugin {
  return {
    name: "copy-map-page",
    writeBundle() {
      cpSync(MAP_PAGE, path.join("dist", "web"), { recursive: true });
    },
  };
}

/**
 * Copies the views' stylesheet beside them, where its `@source "."` points Tailwind at their classes, with the map
 * canvas's stylesheet beside it, since the canvas package is inside the bundle rather than installed.
 */
function copyViewStyles(): Plugin {
  return {
    name: "copy-view-styles",
    writeBundle() {
      const fromViews = createRequire(path.resolve(VIEWS, "package.json"));
      cpSync(fromViews.resolve(CANVAS_STYLES), path.join(VIEWS_OUT, "canvas.css"));
      const canvasImport = `@import "${CANVAS_STYLES}";`;
      const styles = readFileSync(VIEW_STYLES, "utf8");
      if (!styles.includes(canvasImport)) throw new Error(`${VIEW_STYLES} no longer has ${canvasImport}`);
      writeFileSync(
        path.join(VIEWS_OUT, "styles.css"),
        styles.replace(canvasImport, '@import "./canvas.css";'),
      );
    },
  };
}

/**
 * Loads the built views once, as a host app would, so a bundle that can't even load, such as one that still asks
 * for a package with `require`, fails the build rather than the apps that show it.
 */
function checkViewsLoad(): Plugin {
  return {
    name: "check-views-load",
    async writeBundle() {
      await import(pathToFileURL(path.resolve(VIEWS_OUT, "index.js")).href);
    },
  };
}

/** An import nothing resolves, such as a misspelled workspace package, would otherwise only fail when it runs. */
const failOnUnresolved: RolldownOptions["onLog"] = (level, log, handler) => {
  if (log.code === "UNRESOLVED_IMPORT") handler("error", log);
  else handler(level, log);
};

/** What the command, the map reader and exploring share: they run in Node, with only `dependencies` outside them. */
const nodeEntry = {
  platform: "node",
  external: isExternal,
  resolve: { conditionNames: [SOURCE_CONDITION, "import", "node", "default"] },
  onLog: failOnUnresolved,
} satisfies RolldownOptions;

export default defineConfig([
  {
    ...nodeEntry,
    input: "src/cli.ts",
    plugins: [copyMapPage()],
    output: { dir: "dist", format: "esm", codeSplitting: false, cleanDir: true },
  },
  {
    ...nodeEntry,
    input: "src/map-file.ts",
    plugins: [dts({ tsconfig: "tsconfig.json" })],
    output: { dir: "dist", format: "esm" },
  },
  {
    ...nodeEntry,
    input: "src/explore-app.ts",
    plugins: [dts({ tsconfig: "tsconfig.json" })],
    output: { dir: "dist", format: "esm" },
  },
  {
    input: { index: "src/react.ts" },
    platform: "browser",
    // A browser's conditions, so packages give their ES modules, whose unused parts the bundle leaves out.
    resolve: { conditionNames: [SOURCE_CONDITION, "browser", "import", "module", "default"] },
    // Packages the command installs anyway, such as zod, stay outside too.
    external: (id) => isFrom(HOST_PACKAGES, id) || isInstalled(id),
    onLog(level, log, handler) {
      if (log.code !== "MODULE_LEVEL_DIRECTIVE") failOnUnresolved(level, log, handler);
    },
    // Its types are read from the built types of the packages it brings in, which `build` makes first.
    plugins: [
      dts({ tsconfig: "tsconfig.react.json", compilerOptions: { customConditions: [] } }),
      copyViewStyles(),
      checkViewsLoad(),
    ],
    output: { dir: VIEWS_OUT, format: "esm", banner: VIEWS_BANNER },
  },
]);
