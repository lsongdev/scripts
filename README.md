# Web Standard Library

Small, composable ES modules that fill recurring gaps in the Web Platform without replacing it.

> Use the Web. Fill the gaps. Own nothing.

This repository is organized as a capability-based, versioned Web standard library. The first immutable checkpoint is [`v0.1.0-rc.1`](./docs/releases/v0.1.0-rc.1.md); individual leaves remain candidate or experimental until their own promotion evidence is complete. See [the module registry](./docs/modules.md), [the candidate API contracts](./docs/api-contracts.md), [the deleted-module recovery audit](./docs/deleted-module-audit.md), its [historical file ledger](./docs/deleted-files-ledger.md), and [the refactor status](./docs/refactor-status.md).

## Design rules

- Return standard Web objects instead of library-owned wrappers.
- Importing a module must not start work or mutate global state.
- Prefer leaf-module imports over broad namespace imports.
- Use `AbortSignal` as the shared lifecycle and cancellation protocol.
- Do not wrap a modern native API when it is already sufficient.
- Do not require a compiler, bundler, package manager, or application runtime.
- Do not place legacy-browser fallbacks or deprecated entry points in the core library.

Development tools may be used to test the repository. Consumers receive ordinary, directly importable ESM.

## Repository structure

```text
animation/      timing, Web Animations, and visual recipes
async/          asynchronous workflows
audio/          sound effect recipes
browser/        browser-level capabilities
collections/    collection and record workflows
crypto/         Web Crypto workflows
datetime/       date, time-zone, and duration workflows
devices/        device and sensor capabilities
dom/            DOM workflows
encoding/       binary and textual encodings
files/          File and Blob workflows
graphics/       Canvas and color workflows
localization/   locale and plain-text message workflows
media/          media capture workflows
navigation/     URL/history navigation workflows
net/            network protocols beyond native fetch
storage/        storage workflows
streams/        Web Streams workflows

elements/       optional Web Components
adapters/       optional framework adapters
integrations/   provider-specific APIs
vendor/         isolated third-party source
examples/       browser examples
docs/           architecture and project decisions
```

The allowed dependency direction is:

```text
Web Platform <- capability modules <- elements / adapters / integrations / examples
```

Capability modules depend only on the Web Platform and other core capabilities. Experimental recipes are marked in the module registry.

Optional adapters may use pinned bare package specifiers. Browser consumers of
those adapters own the corresponding import map; capability modules remain
dependency-free.

## Current usage

Use relative paths while developing against this checkout and import the narrowest module that provides the capability:

```js
import { delay } from './async/delay.js';
import { on } from './dom/events.js';
import { $ } from './dom/query.js';

on($('#save'), 'click', save);
```

For an immutable release-candidate URL, replace the relative prefix with `https://cdn.jsdelivr.net/gh/lsongdev/scripts@v0.1.0-rc.1/`. A floating `latest` URL is not recommended for production use.

The same files are published to npm unchanged, with no bundle and no entry point; import leaves by path:

```sh
npm install @lsongdev/scripts@next
```

```js
import { delay } from '@lsongdev/scripts/async/delay.js';
```

For user-authored Markdown, use the separate text-and-elements renderer instead
of mounting the legacy parser's HTML string:

```js
import { renderMarkdown } from './text/markdown-render.js';

const children = renderMarkdown(source, h); // e.g. Preact's h
```

The factory must render strings as text. Raw HTML stays literal, only absolute
HTTP(S) links are clickable, and image links do not load their target.
Code blocks carry a language class but no highlighter. Call with the latest
complete snapshot for live previews; partial syntax may be shown literally.
The legacy `parse()` API in `text/markdown.js` is unchanged.

## Compatibility policy

Core modules target the standard API directly. Vendor-prefixed APIs, deprecated signatures, forwarding files, and behavior compatibility are not maintained in the core.

When a downstream environment lacks a required capability, the downstream application may choose a separate adapter or polyfill. Such compatibility code must not become a transitive dependency of this library. See the full [roadmap and compatibility policy](./docs/web-stdlib-roadmap.md#6-兼容性政策).

## Status

The project is currently in the boundary and correctness phases of the roadmap:

1. classify every module;
2. make imports inert and dependencies one-directional;
3. remove native reimplementations and incomplete APIs;
4. add contract tests and real-browser tests;
5. publish a deliberately small, immutable versioned surface.

No module is `stable` until those gates are satisfied.

## Verification

Run the repository gate before committing:

```sh
npm run check
```

On a new development machine, install the pinned test dependencies and browser engines once:

```sh
npm ci
npx playwright install
```

The local gate checks JavaScript syntax, relative-import resolution, local HTML assets, the absence of root-level JavaScript entry points, core dependency direction, the Node contract suite, core import smoke tests, the browser contract harness, and representative examples in Chromium and WebKit. CI additionally runs the same browser suite in Firefox. Playwright and its browser binaries are development-only; published modules have no runtime dependency on them.

## License

[MIT](./LICENSE) © Lsong

Optional dependencies and isolated vendor licenses are listed in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

For local media conversion in browsers, see the [FFmpeg worker module](ffmpeg/README.md).
