import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const projectRoot = resolve(repoRoot, "..");
const siteRoot = join(projectRoot, "site");
const cloudflareTarget = process.argv.includes("--cloudflare");
const outputRoot = join(repoRoot, cloudflareTarget ? "cloudflare-site" : "docs");
const basePath = cloudflareTarget ? "" : "/local-first-ai-studio";
const publicOrigin = cloudflareTarget
  ? "https://localfirstaistudio.pages.dev"
  : "https://william420blake-debug.github.io";
const publicUrl = `${publicOrigin}${basePath}`;
const routes = ["/", "/readiness-checklist", "/case-studies/budget-amd-laptop", "/start", "/support", "/terms", "/refund-policy", "/privacy"];

const workerUrl = pathToFileURL(join(siteRoot, "dist", "server", "index.js"));
workerUrl.searchParams.set("export", `${process.pid}-${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

await rm(outputRoot, { recursive: true, force: true });
await mkdir(outputRoot, { recursive: true });

await cp(join(siteRoot, "dist", "client", "assets"), join(outputRoot, "assets"), {
  recursive: true,
});

// The rendered pages do not need the Vinext/React navigation bundles. Keeping
// only CSS and font assets makes the public repository smaller and avoids
// shipping server-navigation code that cannot run on a static host.
async function removeRuntimeBundles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await removeRuntimeBundles(path);
    } else if (entry.name.endsWith(".js") || entry.name.endsWith(".map")) {
      await rm(path, { force: true });
    }
  }
}
await removeRuntimeBundles(join(outputRoot, "assets"));
await cp(
  join(siteRoot, "public", "local-ai-readiness-checklist.txt"),
  join(outputRoot, "local-ai-readiness-checklist.txt"),
);
await cp(join(siteRoot, "public", "og.png"), join(outputRoot, "og.png"));

for (const route of routes) {
  const response = await worker.fetch(
    new Request(`${publicOrigin}${route}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );

  if (!response.ok) {
    throw new Error(`Failed to render ${route}: HTTP ${response.status}`);
  }

  let html = await response.text();

  // GitHub Pages serves static HTML. Remove the server-navigation runtime while
  // preserving the fully rendered page, CSS, anchors, downloads and mail links.
  html = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*\/?>/gi, "")
    .replace(/\sdata-rsc-css-href=["'][^"']*["']/gi, "")
    .replace(/\sdata-precedence=["'][^"']*["']/gi, "")
    .replaceAll('href="/assets/', `href="${basePath}/assets/`)
    .replaceAll('src="/assets/', `src="${basePath}/assets/`)
    .replaceAll('href="/local-ai-readiness-checklist.txt"', `href="${basePath}/local-ai-readiness-checklist.txt"`)
    .replaceAll('href="/readiness-checklist"', `href="${basePath}/readiness-checklist/"`)
    .replaceAll('href="/case-studies/budget-amd-laptop"', `href="${basePath}/case-studies/budget-amd-laptop/"`)
    .replaceAll('href="/start"', `href="${basePath}/start/"`)
    .replaceAll('href="/support"', `href="${basePath}/support/"`)
    .replaceAll('href="/terms"', `href="${basePath}/terms/"`)
    .replaceAll('href="/refund-policy"', `href="${basePath}/refund-policy/"`)
    .replaceAll('href="/privacy"', `href="${basePath}/privacy/"`)
    .replaceAll('href="/"', `href="${basePath}/"`)
    .replaceAll("http://localhost:3000/og.png", `${publicUrl}/og.png`)
    .replace(
      /url\(["']?[A-Za-z]:\/[^)]*\/site\/\.vinext\/fonts\//g,
      `url(${basePath}/assets/_vinext_fonts/`,
    );

  const routeDir = route === "/" ? outputRoot : join(outputRoot, route.slice(1));
  await mkdir(routeDir, { recursive: true });
  await writeFile(join(routeDir, "index.html"), html, "utf8");
}

await writeFile(join(outputRoot, ".nojekyll"), "", "utf8");

const home = await readFile(join(outputRoot, "index.html"), "utf8");
if (home.includes("localhost") || home.includes("C:/Users/")) {
  throw new Error("Export contains a local-only URL");
}

console.log(`Exported ${routes.length} routes to ${outputRoot}`);
