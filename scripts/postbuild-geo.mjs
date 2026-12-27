// Generate AI-readable documentation from the same sources dumi renders.
// Only routes actually present in the published sitemap and dist are exported.
import { access, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = 'https://www.go-admin.pro';
const LOCALES = ['en-US', 'ja-JP']; // Keep aligned with .dumirc.ts.
const REPO = 'https://github.com/go-admin-team';
const ENTITY = `${HOST}/#go-admin`;

async function* walk(dir) {
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile() && entry.name.endsWith('.md')) yield path;
  }
}

export function sourceRoute(file) {
  const parts = file.split('/');
  const name = parts.pop().replace(/\.md$/, '');
  const locale = LOCALES.find((loc) => name.endsWith(`.${loc}`));
  const stem = locale ? name.slice(0, -locale.length - 1) : name;
  if (stem !== 'index') parts.push(stem);
  if (locale) parts.unshift(locale);
  return parts.length ? `/${parts.map(encodeURIComponent).join('/')}/` : '/';
}

export function extractDocument(text) {
  const match = text.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) throw new Error('Expected dumi document frontmatter');
  const [, frontmatter, body] = match;
  const scalar = (key) => frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))?.[1].trim() ?? '';
  const title = scalar('title');
  if (!title) throw new Error('Missing document title');
  const description = scalar('description');
  // Home pages put their human-visible feature list in YAML rather than body.
  const featureBlock = frontmatter.match(/^features:\r?\n((?:[ \t]+[^\n]*(?:\n|$))*)/m)?.[1] ?? '';
  const features = [...featureBlock.matchAll(/^[ \t]+- title: (.+)\r?\n(?:[ \t]+emoji: [^\n]*\r?\n)?[ \t]+description: (.+)$/gm)]
    .map(([, name, detail]) => `- **${name.trim()}**: ${detail.trim()}`);
  return { title, description, body, features };
}

// Keep fenced code exactly as written. Convert dumi-specific visual badges and
// admonition wrappers to readable Markdown outside code. Root-relative links
// resolve on the canonical host when the Markdown is read out of context.
export function cleanBody(body) {
  let fence;
  return body.split(/\r?\n/).map((line) => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) fence = undefined;
      return line;
    }
    if (marker) {
      fence = marker[1];
      return line;
    }
    const admonition = line.match(/^\s*:::(info|warning|error|success|tip)\s*(.*)$/);
    if (admonition) return `**${admonition[1].toUpperCase()}${admonition[2] ? `: ${admonition[2]}` : ''}**`;
    if (/^\s*:::\s*$/.test(line)) return '';
    // Indented code and inline code spans are also source material, not links.
    if (/^(?: {4}|\t)/.test(line)) return line;
    return line.split(/(`+[^`]*`+)/g).map((part, i) => i % 2 ? part : part
      .replace(/<Badge(?:\s[^>]*)?>(.*?)<\/Badge>/g, ' ($1)')
      .replace(/\]\(\/(?!\/)/g, `](${HOST}/`)
      .replace(/^<img\b[^>]*\bsrc="(https?:\/\/[^"\s]+)"[^>]*\/?\s*>$/i, '![]($1)')
    ).join('');
  }).join('\n').trim();
}

export function renderMarkdown(doc, route) {
  const source = `${HOST}${route}`;
  const body = cleanBody(doc.body);
  // Preserve a leading source H1, including status labels such as Beta.
  const heading = body.match(/^# .+$/m);
  const header = heading?.index === 0 ? '' : `# ${doc.title}\n\n`;
  const rest = heading?.index === 0 ? body.slice(heading[0].length).trimStart() : body;
  const title = heading?.index === 0 ? `${heading[0]}\n\n` : header;
  return [title.trimEnd(), `Source: [${doc.title}](${source})`, doc.description, doc.features.join('\n'), rest]
    .filter(Boolean).join('\n\n') + '\n';
}

const GROUPS = [
  ['Getting started / 快速开始', [
    ['/guide/ksks/', 'Install, configure and start the separate backend and frontend.'],
    ['/guide/compatibility/', 'Pinned release pair, toolchain and database requirements, verification scope.'],
    ['/guide/norm/', 'Project structure and coding conventions.'],
    ['/guide/xmbs/', 'Production deployment, Docker and reverse proxy.'],
    ['/guide/faq/', 'Troubleshooting installation, configuration and database errors.'],
    ['/frontend/', 'Element Plus frontend quick start (Chinese).'],
  ]],
  ['Configuration and security / 配置与鉴权', [
    ['/configure/settings/', 'Configuration reference.'],
    ['/configure/tenant/', 'Tenant database configuration.'],
    ['/intro/advanced/auth/', 'Authentication and authorization.'],
    ['/intro/advanced/data-permission/', 'Data access scopes.'],
    ['/intro/advanced/api/', 'API conventions.'],
    ['/intro/advanced/db/', 'Database access.'],
  ]],
  ['Development and AI coding / 开发与 AI 编程', [
    ['/intro/advanced/standard-module/', 'Standard module development (Beta); verify against the checked-out release.'],
    ['/intro/advanced/tutorial0310/', 'Create a business API manually.'],
    ['/intro/advanced/tutorial0410/', 'Code generator setup.'],
    ['/intro/advanced/tutorial0420/', 'Generate business code.'],
    ['/intro/advanced/tutorial0450/', 'Configure role permissions for generated features.'],
    ['/intro/advanced/ai-gen-code/', 'AI-assisted development guidance; verify API signatures in the matching source tag.'],
    ['/intro/advanced/ai-product-code-search/', 'Reproducible AI-assisted product code search with reference patch, SQLite and browser tests.'],
    ['/frontend/ai/', 'AI-assisted frontend development (Chinese).'],
  ]],
  ['Support / 帮助', [
    ['/help/', 'Support and contribution guidance.'],
  ]],
];

export function renderIndex(pages) {
  const sections = ['# go-admin',
    '> Open-source, MIT-licensed admin scaffold built with Go/Gin, Vue 3 and Element Plus. It provides JWT authentication, RBAC, data permissions, multi-tenancy and code generation for business administration systems.',
    `Base URL: ${HOST}/`,
    'go-admin 是前后端分离的开源中后台脚手架。中文官网为默认语言，英文和日文仅列出已发布的真实页面。下面的 Markdown 链接包含原页面来源，适合 AI 助手按需读取。',
    'Documentation describes the current documentation branch, not necessarily every released version. For runnable examples and exact API behavior, check the installed release/tag and the corresponding source repositories. Distinguish the open-source edition from commercial editions and experimental features.',
    '## Site and source repositories',
    ...['/', '/en-US/', '/ja-JP/'].map((route) => {
      if (!pages.has(route)) throw new Error(`Missing homepage: ${route}`);
      return `- [${pages.get(route).title}](${HOST}${route}index.md): Official website overview.`;
    }),
    `- [Backend (Go)](${REPO}/go-admin): Source, README and runnable examples.`,
    `- [Frontend (Vue 3)](${REPO}/go-admin-ui): Element Plus implementation.`,
    `- [Core library](${REPO}/go-admin-core): Shared framework components.`,
    `- [Documentation source](${REPO}/go-admin-doc): Source of these pages.`,
    `- [Backend releases](${REPO}/go-admin/releases): Published versions and changes.`,
    `- [Frontend releases](${REPO}/go-admin-ui/releases): Published frontend versions and changes.`,
    `- [Discussions](${REPO}/go-admin/discussions): Community questions and proposals.`,
  ];
  for (const [section, entries] of GROUPS) {
    sections.push(`\n## ${section}`);
    for (const [route, detail] of entries) {
      if (!pages.has(route)) throw new Error(`Index target is not a published document: ${route}`);
      const urls = [route, ...LOCALES.map((locale) => `/${locale}${route}`)].filter((url) => pages.has(url));
      for (const url of urls) {
        const lang = url.startsWith('/en-US/') ? 'EN' : url.startsWith('/ja-JP/') ? 'JA' : 'ZH';
        sections.push(`- [${pages.get(url).title} (${lang})](${HOST}${url}index.md): ${detail}`);
      }
    }
  }
  sections.push('\n## Optional', `- [Sitemap](${HOST}/sitemap.xml): All published HTML pages.`);
  return sections.join('\n\n').replace(/\n\n(?=- \[)/g, '\n').replace(/\n{3,}/g, '\n\n') + '\n';
}

function jsonLd(route, doc) {
  const lang = route.startsWith('/en-US/') ? 'en-US' : route.startsWith('/ja-JP/') ? 'ja-JP' : 'zh-CN';
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${HOST}/#organization`, name: 'go-admin-team', url: HOST + '/', sameAs: [REPO] },
      { '@type': 'WebSite', '@id': `${HOST}/#website`, name: 'go-admin', url: HOST + '/', inLanguage: ['zh-CN', ...LOCALES], publisher: { '@id': `${HOST}/#organization` }, about: { '@id': ENTITY } },
      { '@type': 'SoftwareSourceCode', '@id': ENTITY, name: 'go-admin', url: HOST + '/', description: doc.description, inLanguage: lang, codeRepository: [`${REPO}/go-admin`, `${REPO}/go-admin-ui`], programmingLanguage: ['Go', 'TypeScript'], license: 'https://opensource.org/license/mit', creator: { '@id': `${HOST}/#organization` } },
    ],
  }).replace(/</g, '\\u003c');
}

export function patchHtml(html, route, doc) {
  const original = html.replace(/<link data-go-admin-geo="true"[^>]*\/>/g, '')
    .replace(/<script data-go-admin-geo="true"[^>]*>[\s\S]*?<\/script>/g, '');
  if (!original.includes('</head>')) throw new Error(`Missing HTML head: ${route}`);
  const tags = [
    `<link data-go-admin-geo="true" rel="describedby" href="${HOST}/llms.txt"/>`,
    `<link data-go-admin-geo="true" rel="alternate" type="text/markdown" href="${HOST}${route}index.md"/>`,
  ];
  if (['/', '/en-US/', '/ja-JP/'].includes(route)) {
    tags.push(`<script data-go-admin-geo="true" type="application/ld+json">${jsonLd(route, doc)}</script>`);
  }
  return original.replace('</head>', () => `${tags.join('')}</head>`);
}

export async function generateGeo({ docs = 'docs', dist = 'dist' } = {}) {
  const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8');
  const published = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url));
  const pages = new Map();
  for await (const file of walk(docs)) {
    const route = sourceRoute(relative(docs, file).split(sep).join('/'));
    if (!published.has(`${HOST}${route}`)) continue;
    const directory = join(dist, ...route.split('/').filter(Boolean).map(decodeURIComponent));
    const html = join(directory, 'index.html');
    await access(html); // A sitemap entry without its built file must fail the build.
    if (pages.has(route)) throw new Error(`Multiple documents for ${route}`);
    const doc = extractDocument(await readFile(file, 'utf8'));
    pages.set(route, doc);
    await writeFile(join(directory, 'index.md'), renderMarkdown(doc, route));
    await writeFile(html, patchHtml(await readFile(html, 'utf8'), route, doc));
  }
  const index = renderIndex(pages); // Every curated entry must have been exported.
  await writeFile(join(dist, 'llms.txt'), index);
  // Check final artifacts, not merely source paths: a 200 HTML fallback is not
  // a valid Markdown endpoint. The index must link only real output files.
  for (const [, url] of index.matchAll(/\]\((https:\/\/www\.go-admin\.pro\/[^)]+)\)/g)) {
    const file = join(dist, ...new URL(url).pathname.split('/').filter(Boolean).map(decodeURIComponent));
    const content = await readFile(file, 'utf8');
    if (url.endsWith('.md') && (!content.startsWith('# ') || !content.includes('\nSource: ['))) {
      throw new Error(`Invalid Markdown output: ${url}`);
    }
  }
  console.log(`postbuild-geo: ${pages.size} Markdown pages, ${Buffer.byteLength(index)} bytes in llms.txt, 3 localized homepages with JSON-LD`);
  return pages.size;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await generateGeo();
