# astragroup-website-corporate-site

> Astra Group, astragroup.si: an Astro site built into static files and served by Cloudflare Pages. Start with [README.md](README.md); the detail is in [docs/](docs/).

This file is the guide for every AI coding tool (Claude Code, Cursor, Codex, …). `CLAUDE.md` only imports it: edit conventions here.

## Role

The same block starts the `AGENTS.md` of every Trislab repository, so an agent in any of them knows where a change belongs.

- **For:** one content site made from `tl-product-website`, or the template itself, which every site is copied from.
- **Contains:**
  - the Astro site, its content and settings;
  - the checks in `scripts/`;
  - the workflows that deploy it to Cloudflare Pages;
  - in the template only: the sample content and the template-only files, which `pnpm init-site` deletes.
- **Never contains:**
  - .NET or the framework;
  - an API, a database or users of its own (that makes it a webapp, on `tl-product-webapp`, today `tl-template-webapp`);
  - hostnames, DNS, Access or the Pages project;
  - personal data, client contracts or prices.
- **A change goes elsewhere when it is:**
  - a hostname, DNS record, Access rule, the Pages project or a new repository: `tl-cloud-infrastructure`;
  - a change every site needs: `tl-product-website`, then a template release and an `update-from-template` PR in each site;
  - the site's plan, intake or brief: `tl-product-ideas` (private), which writes `docs/brief.md`.
- **Released as:** in a site, a tag `vX.Y.Z`, made by *Release new version*. The template itself is released by release-please ([docs/template-releases.md](docs/template-releases.md#releasing)), which a site does not have.
- **Skills:** `.agents/skills/`, listed under [Skills](#skills).
- **Scripts:**
  - The `pnpm` commands in `package.json`: `pnpm test`, `pnpm test:a11y`, `pnpm status` and `pnpm co2`, plus `pnpm init-site` once, in the template. The scripts they run are in `scripts/`.
  - Add a command there when the same kind of work comes back and a script makes it faster and cheaper in tokens. Write none for one-off work.
  - A script prints a summary and the errors, not a dump.

## Repository map

| Path | What |
| --- | --- |
| `src/site.config.ts` | The site's facts: languages, company, contact, lists of items, legal pages, structured data, `security.txt` ([docs/site-settings.md](docs/site-settings.md)) |
| `src/` | The site: `pages/[...lang]/`, `layouts/`, `components/`, `content/<collection>/<language>/`, `i18n/`, `lib/`, `styles/` (`tokens.css` is the brand) |
| `src/components/seo/` | The search tags of every page, the share image, the search fields of an item and the sitemap's finishing touches; `shared` with the template ([docs/search-engines.md](docs/search-engines.md)) |
| `src/components/analytics/` | Cookieless visit counts with Plausible or Cloudflare Web Analytics, rendered only when `analytics` is set; `shared` with the template ([docs/analytics.md](docs/analytics.md)) |
| `src/components/forms/` | The Turnstile challenge for a form, rendered only with a site key; `shared` with the template ([docs/forms.md](docs/forms.md)) |
| `ports.json`, `docker-compose.yml`, `Dockerfile` | The site's local ports and the site in a container, as Cloudflare Pages serves it ([docs/local-ports.md](docs/local-ports.md)); `shared` with the template |
| `public/_headers` | The security headers and caching Cloudflare Pages sends ([docs/architecture.md](docs/architecture.md)) |
| `scripts/` | The checks `pnpm test` runs, the accessibility and Lighthouse checks (`quality.mjs`), the deploy-time settings (`write-config.mjs`), the release versions (`version.mjs`), `pnpm status`, the yearly CO₂ estimate |
| `.github/workflows/` | ci, Deploy to dev, Release new version, Deploy to staging, Promote to production ([docs/deployment.md](docs/deployment.md)), the daily audit, and `template-update`, which opens the next template update every day ([docs/upgrading/README.md](docs/upgrading/README.md)) |
| `.agents/skills/` | The skills below; the only place skills are written |
| `.claude/rules/` | The coding rules, loaded by path (below); `shared` with the template |
| `.claude/skills/` | One pointer per skill, with the same front matter, so that Claude Code lists it |
| `.template-version` | The template release this repository was last updated to ([docs/upgrading/README.md](docs/upgrading/README.md)) |

## Working on a change

These steps work from a clone of this repository alone. This repository's own rules below say how to write its code.

**Before you change a file** (every person and agent):

1. Read this `AGENTS.md`.
2. Read each file in `.claude/rules/` whose `paths:` front matter matches a file you will change, and each rule without `paths:`.
3. When the task matches a skill in `.agents/skills/`, read its `SKILL.md` and follow it.
4. A rule or skill that no longer matches the code is fixed in the same pull request.

**Before you open a pull request,** and before you push to one that is open, run this repository's precheck: `node scripts/precheck.mjs`. It runs what this repository's CI runs on your changes without building or testing them, Markdown lint included. Fix every failure, also an older one in a file you touched, because CI checks the whole file. Then run this repository's tests. Anything it reports as not run, run another way or name in the pull request. When CI gains or changes a check of this kind, change the precheck in the same pull request.

| Topic | Rule |
| --- | --- |
| Branches | One branch from an up-to-date `main` per change, named for what it does. Work in parallel in `git worktree`s, one per branch; never switch a checkout someone else is using. |
| Task file | When a `TASK.md` is in your worktree (never committed), it is your scope: it names you, the item, its allowed paths and its commands. Change files only in your own worktree and inside its allowed paths, run its commands, report what it asks. A change outside the allowed paths is a question to the person or lead who started you. |
| Product docs | In a product repository, `docs/product/` says what the product does for its users. A change that adds, changes or removes a feature, module, role, permission, screen, rule or integration updates its page and the feature list in `docs/product/README.md` in the same pull request; a new module gets its page in the pull request that creates it. |
| Ending | A builder's work ends when its pull request is open and CI is green: report the item, the pull request and whether Done when holds, then stop. Review fixes are a new task on the same worktree and `TASK.md`. |
| Messages | Builders working together may message each other for questions and handoffs. A decision or a contract change goes to the person or lead who started you and is written down before code depends on it, never only agreed in a message. |
| Refusals | When a hook, a permission rule or the permission mode refuses an action, report it; never retry it another way (another tool, a script, a subagent). Change files only with the Edit and Write tools, never with a shell command (`sed -i`, `>`, `tee`). |
| Merging | A person merges; an agent never does. |
| Reviews | Before asking for review, check the diff, read-only. This repository has no review agents: apply the rules of this file and `.claude/rules/`. |
| Docker | `docker compose up` runs this repository on its own ports ([docs/local-ports.md](docs/local-ports.md)). Worktrees share one Docker, so one copy runs at a time; stop it when done. |
| Heavy runs | At most two at once on one computer: integration tests, browser test suites, image builds, `docker compose up --build`. Never repeat a run without an edit in between. |
| Cleanup | After a merge, delete the branch and its worktree. Never remove a worktree with `rm -rf`: it can follow a link and delete another folder. |
| Waiting | Wait for CI with `gh pr checks <n> --watch`, never with `sleep`. |

## Rules

- **Run `pnpm test` and `pnpm test:a11y` before every push.** The required check `ci / ci` runs them, then Lighthouse CI, which runs on GitHub only ([docs/quality-checks.md](docs/quality-checks.md)). `pnpm test` needs Chromium once: `pnpm exec playwright install chromium`.
- **Dependencies stay pinned and current** ([docs/dependencies.md](docs/dependencies.md)). Renovate proposes updates weekly and Dependabot raises security fixes. Add a package only with a reason in the PR, pin it exactly, and never take a release younger than 3 days.
- **Release, deploy and promote only with the workflows** ([docs/deployment.md](docs/deployment.md)): *Release new version*, *Deploy to staging*, *Promote to production*. Never tag by hand, never move or delete a tag, never deploy with `wrangler` from a laptop or through the Cloudflare dashboard.
- **Don't edit the platform's files:** the workflows in `.github/workflows/` and `.github/actions/`, `renovate.json`, `CLAUDE.md`, `.claude/settings.json`, `scripts/write-config.mjs`, `version.mjs`, `status.mjs`, the manifest check and the template skills. An `update-from-template` PR replaces them; ask the platform team for a change.
- **Local ports** come from `ports.json`, the site's own block ([docs/local-ports.md](docs/local-ports.md)). A PR that adds or changes a port updates `ports.json`, the configuration that uses it and `docs/local-ports.md`; `scripts/ports.test.mjs` fails on any other fixed port.
- **No secrets** in the repository, the build or `/config.json`. The Cloudflare token lives only in the GitHub Environments. Settings reach the site only as `PLATFORM_*` and `PUBLIC_*` ([docs/configuration.md](docs/configuration.md)).
- **Hostnames, DNS, Access and the Pages project** belong to the infrastructure repository, not to this repository ([docs/deployment.md](docs/deployment.md#set-up-and-tear-down)).
- **The repository is public.** No personal data, client contracts, prices or internal addresses in code, docs, PRs or commits.
- **No AI attribution.** No `Co-Authored-By:` trailer and no "generated with" line in a commit, PR or comment. Commit with your Trislab account.
- **`.claude/settings.json` enforces the rules above**: it denies `wrangler` deploys, creating, deleting or pushing tags by hand, and reading `.env` files, and asks before an edit of the workflows. It is a platform file; put personal settings in `.claude/settings.local.json`.

## Coding rules

The rules for writing code are in `.claude/rules/`. Each has `paths:` front matter, so Claude Code loads it when you touch a matching file; other tools: read the rule before working in that area. Each rule says which check enforces it; the prose is what review has to catch. They are `shared` with the template: adapt one for this site, and the next update merges the template's changes in.

| Working on… | Read |
| --- | --- |
| Pages, components, styles, i18n, browser scripts, errors | `coding.md` |
| Content, its schemas and `src/site.config.ts` | `content.md` |
| The scripts and checks in `scripts/` | `scripts.md` |
| Tests, budgets and what each check proves | `testing.md` |

## Git and review

- Branch from `main` with a short kebab-case topic (`news-collection`). One change per PR; a workflow change goes in its own PR.
- **Worktrees and cleanup** follow [Working on a change](#working-on-a-change): one worktree per parallel change, removed with its branches as soon as it is merged.
- The PR title is an imperative plain sentence of 72 characters or fewer; it becomes the squash commit. A template update is titled `chore(template): template-<type>/vX.Y.Z`. Answer the PR template's checklist.
- A PR merges with `ci / ci` green and one code owner's approval, never your own. The author resolves the threads. Every merge deploys to dev.
- A review checks: the page in every language, the content's sources, a check for each new promise, the pins, docs updated, no secrets.

## Docs and tooling

- `README.md` says what the site is; `docs/` how it works; `.claude/rules/` how code is written here. A change isn't done until they match it.
- Node, pnpm and every package are pinned (`engines`, `packageManager`, exact versions; `check:template` fails on a range).

## Skills

Skills live only in `.agents/skills/<name>/SKILL.md`. When a task matches a skill, read that file and follow it. Claude Code finds skills only in `.claude/skills/`, so each skill also has a pointer `.claude/skills/<name>/SKILL.md`: the same front matter, and a body that sends the agent to the real file. Add one with every new skill; `pnpm test` fails without it.

A skill command or parameter (such as an `update-from-template` command) is described in `docs/` too: what you type, what it checks, what it changes and whether it asks first. `SKILL.md` alone is not enough; change the docs in the same PR as the command.

### Template skills

Owned by the template. Every `update-from-template` PR rewrites this block; don't edit it.

<!-- template-skills:start -->
| Skill | Use when |
| --- | --- |
| [`release`](.agents/skills/release/SKILL.md) | Deploying, releasing a new version, promoting to production, or asking which version runs where |
| [`update-from-template`](.agents/skills/update-from-template/SKILL.md) | Taking the next template release into this repository, as one PR |
<!-- template-skills:end -->

### Project skills

This repository's own skills. An update never reads, changes or deletes them. A project skill's front matter carries `metadata.owner: project`, and its name must not be one a template skill uses.

| Skill | Use when |
| --- | --- |
| — | None yet |
