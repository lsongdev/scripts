# Opus (WebAssembly)

Unmodified browser ESM from [libopus-wasm 0.4.1](https://github.com/openclaw/libopus-wasm/releases), bundling libopus 1.6.1. No package manager or bundler is required in the browser.

```js
import { createEncoder, createDecoder } from 'https://lsong.org/scripts/vendor/opus/index.js';
```

The upstream wrapper is MIT licensed (see `LICENSE`); the bundled codec is under its original BSD license (see `LICENSE-libopus`). See `THIRD_PARTY_NOTICES.md`.
