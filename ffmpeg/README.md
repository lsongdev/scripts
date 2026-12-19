# FFmpeg for the browser

```js
import { FFmpeg, loadEngine } from 'https://lsong.org/scripts/ffmpeg/index.js';

const ffmpeg = new FFmpeg();
const controller = new AbortController();
await loadEngine(ffmpeg, controller, (received, total) => {
  console.log(received, total); // total is 0 when the length is unknown.
});
try {
  await ffmpeg.writeFile('input.mp4', new Uint8Array(await file.arrayBuffer()));
  const code = await ffmpeg.exec(['-i', 'input.mp4', '-vn', 'output.mp3']);
  if (code !== 0) throw new Error(`FFmpeg exited with ${code}`);
  const bytes = await ffmpeg.readFile('output.mp3');
  // Use bytes locally.
} finally {
  ffmpeg.terminate();
}
```

The default is the single-threaded upstream `@ffmpeg/core@0.12.10` ESM
build (~32 MB; same executable as the original FFmpeg Demo). The
browser downloads the code from jsDelivr; media stays in the worker's
local filesystem. No cross-origin isolation is required. Consumers
may provide mirrored asset URLs as the optional fifth argument,
`{coreURL, wasmURL}`. Serve the library over HTTPS with CORS for
cross-origin consumers, and allow module workers (including `blob:`
for cross-origin use) and WebAssembly under your CSP.

The JavaScript worker adapter was carried over from FFmpeg Demo; it
is derived from [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm)
under the accompanying MIT license. The pinned executable is
distributed by its upstream package and retains its own FFmpeg and
codec licenses; see the [upstream licensing FAQ](https://ffmpegwasm.netlify.app/docs/faq/).
