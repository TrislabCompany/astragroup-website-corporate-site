# Local ports

Every port this site opens on your computer comes from `ports.json`, so that many sites and apps run side by side. The block is the site's own: block n owns the ports 20000 + 100n to 20099 + 100n, and each service has the same place in every block. The template is on block 10; a site takes its own, once.

**Block:** 15

| Name in `ports.json` | Port | Who opens it | Address |
| --- | --- | --- | --- |
| `app` | 21500 | The site as Cloudflare Pages serves it: `docker compose up`, `pnpm pages`, and the accessibility and Lighthouse checks | <http://localhost:21500> |
| `app_dev` | 21506 | `pnpm dev`, the Astro dev server | <http://localhost:21506> |
| `app_preview` | 21508 | `pnpm preview`, the built files without Cloudflare's headers | <http://localhost:21508> |
| `inspector` | 21521 | The Wrangler debugger of `pnpm pages` and the checks; not published by Docker | |

All of them listen on `127.0.0.1` only. A taken port stops the server; none moves to another one. `pnpm test` also starts a server on a random free port for the browser check.

## In Docker

```sh
docker compose up -d --build   # builds the site and serves it on the app port
docker compose down            # stops it
```

The project is named after the repository, so Docker Desktop shows one group per site. The image is for your machine only: a deploy uploads `dist/` to Cloudflare Pages. It shows the site as it was when the image was built.

`docker compose` and `pnpm test:a11y` both use the `app` port: run one at a time, or give the checks another with `QUALITY_PORT`. Two worktrees of one site share its ports, so only one of them runs at a time.

## Take the site's own block

`pnpm init-site` does it for a new site, from `port_block` in `site.yaml`.

An existing site gets `ports.json`, `docker-compose.yml` and this page with a template update, still on block 10. Then, once:

```sh
pnpm ports set <the site's block, 11 to 99>
```

`package.json`'s `name` must be the site repository's name first: with the template's name, `tl-template-website`, the command refuses, because the two would share one Compose project.

It writes `ports.json`, names the Compose project after `package.json`'s `name`, and moves the numbers in this page, `docs/getting-started.md` and `README.md` (also the old 4321 and 8788). Until then `pnpm test` fails.

## Change a port

A pull request that adds or changes a port updates `ports.json`, the configuration that uses it and this page. `scripts/ports.test.mjs`, part of `pnpm test`, fails on any other fixed port. On a pull request that changes only documents, CI runs it when they are this page, `docs/getting-started.md` or `README.md`; a push to `main` always runs it.
