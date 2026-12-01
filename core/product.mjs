import path from "node:path";
import { discoverThemes } from "./themes.mjs";

export const PRODUCT_CONTRACT = "harness.product.v1";

export function productInventory(root) {
  const themes = discoverThemes(root);
  return {
    contract: PRODUCT_CONTRACT,
    product: "Harness",
    core: { id: "harness-core", mode: "standalone", headless: true },
    surfaces: {
      desktop: { id: "harness-desktop", optional: true, path: path.join(root, "desktop"), entry: path.join(root, "desktop", "launcher.mjs"), install: path.join(root, "desktop", "install.mjs") },
      ui: { id: "harness-ui", configurable: true, path: path.join(root, "ui"), entry: path.join(root, "ui", "server.mjs") },
      headless: { id: "harness-headless", path: path.join(root, "headless"), entry: path.join(root, "headless", "run.mjs") },
    },
    themes: themes.themes.map(({ id, name, version, path: themePath }) => ({ id, name, version, path: themePath })),
    integration: { id: "codex-integrated", mode: "wrapper", active: true },
    dependencyRule: "one h07 backend; themes and optional surfaces do not own alternate runtimes",
  };
}
