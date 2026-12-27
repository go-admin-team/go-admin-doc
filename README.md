# go-admin-doc

A static site base on [dumi](https://d.umijs.org).

## Development

```bash
# install dependencies
$ yarn install

# start dev server
$ yarn start

# build docs
$ yarn run build
```

## LICENSE

MIT

## AI-readable documentation (GEO)

`pnpm build` runs `scripts/postbuild-geo.mjs` after the existing SEO postbuild.
The script produces:

- `/llms.txt`: a curated, multilingual index of go-admin's canonical documentation, source repositories and releases.
- `/…/index.md`: Markdown from the same source as each built, sitemap-listed doc page, including its canonical HTML source URL. Only actually published translations are included; no invented language fallback is generated.
- Discovery links on the corresponding HTML pages (`rel="describedby"` and `rel="alternate" type="text/markdown"`), plus localized homepage WebSite, Organization and SoftwareSourceCode JSON-LD.

Keep documentation content in `docs/` (not in generated files). Update the curated route groups in `scripts/postbuild-geo.mjs` when an important guide moves; the build fails if a required index target is missing. Run `pnpm test:geo` for the generator's regression checks. The production build validates that its own index links point to real Markdown files in `dist/`.

After deployment, verify the final HTTP response rather than only the status: `/llms.txt` should serve actual UTF-8 text (not an HTML fallback), and `/guide/ksks/index.md` should serve Markdown. Configure the server's `.md` MIME type as `text/markdown` if it does not already serve it correctly. Existing robots.txt, sitemap, canonical and hreflang behavior is unchanged. The index is intended for clients that use it; it is not a guarantee of search indexing, citation, or ranking.
