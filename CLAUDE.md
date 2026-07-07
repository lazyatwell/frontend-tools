# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

pnpm is enforced (`preinstall` runs `only-allow pnpm`). Requires Node >= 22.12.0, pnpm >= 10.

- `pnpm dev` — start Vite dev server
- `pnpm build` — production build (no type checking)
- `pnpm type-check` — `vue-tsc --build` over the whole project
- `pnpm preview` — serve the built `dist/`
- `pnpm pre-commit` — run the lefthook pre-commit suite manually

Notes:

- `pnpm build-check` is broken: it invokes a `build-only` script that doesn't exist (leftover from the Vue scaffold rename). Use `pnpm type-check` + `pnpm build` instead.
- There is no test framework and no `lint` script. Linting/formatting happens via lefthook pre-commit hooks (`lefthook.yml`): full-project `type-check`, then Prettier + `eslint --fix` on staged files (auto-fixed files are re-staged). To lint manually: `pnpm eslint --cache --fix <files>` / `pnpm prettier --write <files>`.
- ESLint: flat config in `eslint.config.ts` (vue essential + vue-ts recommended, formatting delegated to Prettier). Prettier: no semicolons, single quotes, 120 print width.

## What this is

A small SPA collecting standalone frontend tools (currently text2img), deployed to GitHub Pages at tools.lazyalex.com via `.github/workflows/deploy.yaml` on push to `main` (the workflow's step names say "VitePress" but it just runs `pnpm build` for this Vite app and publishes `dist/`).

Stack: Vue 3 `<script setup lang="ts">` + Vite 7, Tailwind CSS v4 (via `@tailwindcss/vite`, imported in `src/assets/main.css`; no tailwind.config), Pinia, vue-router, vue-i18n, VueUse, lucide-vue-next icons. `@` aliases `src/` (vite.config.ts + tsconfig.app.json).

## Architecture: how tools are wired together

Each tool is a route + a view + i18n entries; the home page is generated from the route table.

- `src/router/index.ts` exports the `routes` array. Tool routes lazy-load their view (`() => import('@/views/<name>/index.vue')`) and carry `meta`: `title` (applied to `document.title` by the global `beforeEach` guard), optional `icon` (a lucide-vue-next component). External tools are routes with no component and `meta: { external: true, url, icon }`.
- `src/views/home/index.vue` builds the tool-card grid by filtering the exported `routes` against a `whiteList` of `['home', 'not-found']`. External entries render as `<a target="_blank">`, internal ones as `<router-link>`. Card name/description come from i18n keys `tools.<route-name>.name` and `tools.<route-name>.description`.
- i18n (`src/i18n/`): locales are `zh-CN` and `en-US`; initial locale comes from `localStorage('locale')`, then browser language, falling back to `en-US`. Any user-facing string must be added to **both** `src/i18n/locales/en-US.ts` and `zh-CN.ts`.

So adding a tool touches three places: a view at `src/views/<name>/index.vue`, a route entry in `src/router/index.ts`, and `tools.<name>` entries in both locale files.

## Conventions and gotchas

- Views are named `index.vue` inside a folder, which trips `vue/multi-word-component-names`; existing views start with `<!-- eslint-disable vue/multi-word-component-names -->` — new views need the same.
- Theming: dark mode is VueUse `useDark` toggling a `dark` class on `<html>` (storage key `theme`). Styling mixes Tailwind utilities with the semantic CSS custom properties from `src/assets/base.css` (`--color-background`, `--color-text`, `--color-heading`, `--color-border`, ...), often as arbitrary values like `bg-[var(--color-background)]`. Use these variables so both themes work; don't hardcode colors.
- Auto-imports: `unplugin-auto-import` exposes `vue`, `vue-router`, and `pinia` APIs globally (declarations generated into `src/types/auto-imports.d.ts` — never edit it). Existing code still imports explicitly; either style works.
- Comments in the codebase are largely Chinese; UI copy is bilingual through i18n.
- `env.d.ts` augments `RouteRecordRaw` with an optional `remark` field.
- Scaffold leftovers, currently unused by the app: `src/stores/counter.ts` (the only Pinia store) and `src/components/icons/*`.
- `cspell.json` configures spell checking; add legitimate unusual words there.
