# Third-party notices

Project-owned source is MIT licensed. Optional adapters and isolated vendor snapshots retain their upstream licenses:

| Dependency | Version | License | Use |
| --- | ---: | --- | --- |
| [`yaml`](https://github.com/eemeli/yaml) | 2.9.0 | ISC | `adapters/yaml.js` |
| [`lit-html`](https://github.com/lit/lit) | 3.3.3 | BSD-3-Clause | `adapters/lit.js` |
| [`qr`](https://github.com/paulmillr/qr) | 0.6.0 snapshot | MIT OR Apache-2.0 | `vendor/qr/`, experimental QR elements |
| [`marked`](https://github.com/markedjs/marked) | 4.2.12 snapshot | MIT | `vendor/marked.js` |
| [`preact`](https://github.com/preactjs/preact) | 11.0.2 | MIT | `react/preact.js`, `react/preact-hooks.js` (generated copies committed for GitHub Pages and refreshed when packing) |
| [`htm`](https://github.com/developit/htm) | 3.1.1 | Apache-2.0 | `react/htm.js` (generated copy committed for GitHub Pages and refreshed when packing) |
| [`three`](https://github.com/mrdoob/three.js) | 0.160.1 | MIT | `threejs/three.js` (unchanged browser ESM snapshot; license alongside) |
| [`libopus-wasm`](https://github.com/openclaw/libopus-wasm) / [`libopus`](https://github.com/xiph/opus) | 0.4.1 / 1.6.1 | MIT / BSD-3-Clause | `audio/opus/` |
| [`mqtt`](https://github.com/mqttjs/MQTT.js) | 5.18.1 | MIT | `mqtt/mqtt.js` (unchanged upstream browser ESM distribution; bundled notices retained) |
| [`ffmpeg.wasm`](https://github.com/ffmpegwasm/ffmpeg.wasm) | 0.12 series | MIT (JS wrapper) | `ffmpeg/`; executable fetched separately from upstream `@ffmpeg/core@0.12.10` |

Installed development-only test tools do not form part of the browser module runtime. Exact dependency versions and integrity hashes are recorded in `package-lock.json`; included vendor source carries its corresponding license files and provenance under `vendor/`.
