// Cloudflare website-only build. Strip the legacy GitHub redirect before deployment.
import { readFile, writeFile, mkdir, rm, copyFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'dist-website');
const oldBase = 'https://adservatory.github.io/adservatory/website/';
const newBase = 'https://adservatory.com/';
const websiteFiles = [
  "index.html",
  "about/index.html",
  "free-ad-delivery-audit/index.html",
  "free-ad-delivery-audit/sample/index.html",
  "free-ad-delivery-audit/sample/AdServatory-Sample-Audit.pdf",
  "google-ad-manager-monitoring-tool/index.html",
  "guides/index.html",
  "guides/gam-slot-not-requesting/index.html",
  "guides/google-ad-manager-ads-not-showing/index.html",
  "guides/google-publisher-console/index.html",
  "guides/google-publisher-tag-monitoring/index.html",
  "guides/gpt-empty-response/index.html",
  "privacy/index.html",
  "terms/index.html",
  "site-header.css",
  "site-footer.css",
  "site-consent.css",
  "site-consent.js",
  "overview.webp",
  "incidents.webp",
  "reality.webp",
  "og-image.jpg",
  "sitemap.xml",
  "favicon.png"
];
const brandFiles = [
  "AdServatory_compact.svg",
  "AdServatory_favicon.svg",
  "AdServatory_horizontal_dark.svg",
  "AdServatory_horizontal_light.svg",
  "AdServatory_monochrome_black.svg",
  "AdServatory_monochrome_white.svg",
  "AdServatory_primary.svg",
  "AdServatory_ui_dark.svg",
  "AdServatory_ui_light.svg"
];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const file of websiteFiles) {
  const source = resolve(root, 'website', file);
  const dest = resolve(out, file);
  await mkdir(dirname(dest), { recursive: true });
  if (/\.(html|css|xml)$/.test(file)) {
    let content = await readFile(source, 'utf8');
    // GitHub Pages alone serves the legacy redirect; never publish it on the canonical host.
    content = content.replace(/<!-- github-legacy-redirect:start -->[\s\S]*?<!-- github-legacy-redirect:end -->\n?/g, '');
    // Keep canonical, social metadata and structured data absolute.
    content = content.replaceAll(oldBase, newBase);
    // Navigation must remain on the current host, including workers.dev tests.
    content = content.replace(/(<a\b[^>]*?\bhref\s*=\s*["'])https:\/\/adservatory\.com\//gi, '$1/');
    content = content.replaceAll('/adservatory/website/', '/');
    content = content.replaceAll('/adservatory/assets/', '/assets/');
    content = content.replace(/(?:\.\.\/)+assets\/brand\//g, '/assets/brand/');
    if (file.endsWith('.html')) {
      // Do not send GA4 data from temporary deployment hostnames.
      content = content.replace(/<head\b[^>]*>/i, match => match +
        "<script>if(location.hostname!=='adservatory.com'){window['ga-disable-G-YBM0RL0Z5Q']=true;}</script>");
    }
    await writeFile(dest, content);
  } else {
    await copyFile(source, dest);
  }
}
for (const file of brandFiles) {
  const dest = resolve(out, 'assets/brand', file);
  await mkdir(dirname(dest), { recursive: true });
  await copyFile(resolve(root, 'assets/brand', file), dest);
}
// Allow indexing of public pages; keep the illustrative sample PDF out of search.
await writeFile(resolve(out, '_headers'), '/free-ad-delivery-audit/sample/AdServatory-Sample-Audit.pdf\n  X-Robots-Tag: noindex\n');
await writeFile(resolve(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://adservatory.com/sitemap.xml\n');
console.log('Website-only output ready:', out);
