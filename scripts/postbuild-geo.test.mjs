import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sourceRoute, extractDocument, cleanBody, renderMarkdown, renderIndex, patchHtml } from './postbuild-geo.mjs';

const home = `---
title: Project homepage
hero:
  title: go-admin
  description: Hero text
features:
  - title: Authentication
    emoji: 🔐
    description: Login and authorization
  - title: Development
    description: CRUD generation
description: An admin scaffold
---

## Feedback

Read the [guide](/guide/ksks).
`;

test('derive actual default, English and Japanese routes including index pages', () => {
  assert.equal(sourceRoute('index.md'), '/');
  assert.equal(sourceRoute('index.en-US.md'), '/en-US/');
  assert.equal(sourceRoute('guide/index.ja-JP.md'), '/ja-JP/guide/');
  assert.equal(sourceRoute('intro/advanced/auth.en-US.md'), '/en-US/intro/advanced/auth/');
  assert.equal(sourceRoute('frontend/ai.md'), '/frontend/ai/');
});

test('extract visible home features, not navigation metadata', () => {
  const doc = extractDocument(home);
  assert.deepEqual(doc.features, ['- **Authentication**: Login and authorization', '- **Development**: CRUD generation']);
  assert.equal(doc.description, 'An admin scaffold');
  const md = renderMarkdown(doc, '/');
  assert.match(md, /^# Project homepage\n/);
  assert.match(md, /Source: \[Project homepage\]\(https:\/\/www.go-admin.pro\/\)/);
  assert.match(md, /Authentication\*\*: Login and authorization/);
  assert.match(md, /\[guide\]\(https:\/\/www.go-admin.pro\/guide\/ksks\)/);
  assert.doesNotMatch(md, /^---|^hero:/m);
});

test('reject missing frontmatter or titles rather than silently emitting broken pages', () => {
  assert.throws(() => extractDocument('# No frontmatter'), /frontmatter/);
  assert.throws(() => extractDocument('---\ndescription: No title\n---\nbody'), /title/);
});

test('preserve code blocks and inline code, convert documentation-only wrappers', () => {
  const body = '# Module<Badge>Beta</Badge>\n\n:::warning\nRead this\n:::\n\n[guide](/guide/ksks)\n\n`[literal](/do-not-change)`\n\n```md\n:::warning\n[raw](/preserve)\n<Badge>keep</Badge>\n```\n\n~~~js\n[raw](/preserve-too)\n~~~';
  const md = cleanBody(body);
  assert.match(md, /# Module \(Beta\)/);
  assert.match(md, /\*\*WARNING\*\*/);
  assert.match(md, /\[guide\]\(https:\/\/www.go-admin.pro\/guide\/ksks\)/);
  assert.match(md, /`\[literal\]\(\/do-not-change\)`/);
  assert.ok(md.includes('```md\n:::warning\n[raw](/preserve)\n<Badge>keep</Badge>\n```'));
  assert.ok(md.includes('~~~js\n[raw](/preserve-too)\n~~~'));
});

test('HTML metadata is idempotent and preserves canonical/hreflang', () => {
  const doc = extractDocument(home);
  const original = '<html><head><link rel="canonical" href="https://www.go-admin.pro/"/><link rel="alternate" hreflang="en-US" href="https://www.go-admin.pro/en-US/"/></head><body>x</body></html>';
  const patched = patchHtml(original, '/', doc);
  assert.equal(patchHtml(patched, '/', doc), patched);
  assert.ok(patched.includes('<link rel="canonical" href="https://www.go-admin.pro/"/>'));
  assert.ok(patched.includes('hreflang="en-US"'));
  assert.match(patched, /rel="describedby" href="https:\/\/www.go-admin.pro\/llms.txt"/);
  assert.match(patched, /type="text\/markdown" href="https:\/\/www.go-admin.pro\/index.md"/);
  const graph = JSON.parse(patched.match(/type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
  assert.deepEqual(graph.map((entry) => entry['@type']), ['Organization', 'WebSite', 'SoftwareSourceCode']);
  assert.doesNotMatch(patchHtml(original, '/guide/ksks/', doc), /application\/ld\+json/);
});

test('fail when a required index page is absent', () => {
  assert.throws(() => renderIndex(new Map()), /Missing homepage/);
  const pages = new Map(['/', '/en-US/', '/ja-JP/'].map((route) => [route, { title: route }]));
  assert.throws(() => renderIndex(pages), /not a published document/);
});
