// Pinned upstream executable; the shared library does not redistribute the GPL build.
const base = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/';
const defaultCore = new URL('ffmpeg-core.js', base);
const defaultWasm = new URL('ffmpeg-core.wasm', base);
const workerURL = new URL('./worker.js', import.meta.url);
const timeout = 60_000;

export async function loadEngine(ffmpeg, controller, onDownload = () => {}, onInitialize = () => {}, { coreURL = defaultCore, wasmURL = defaultWasm } = {}) {
  const { signal } = controller;
  let timer;
  let blobURL;
  let bootstrapURL;
  const startTimer = (message) => {
    clearTimeout(timer);
    timer = setTimeout(() => controller.abort(new Error(message)), timeout);
  };
  const downloadTimeout = 'FFmpeg download stalled for 60 seconds.';

  try {
    startTimer(downloadTimeout);
    const response = await fetch(new URL(wasmURL, import.meta.url), { signal });
    if (!response.ok) throw new Error(`FFmpeg download failed (HTTP ${response.status}).`);

    const encoding = response.headers.get('Content-Encoding');
    const length = Number(response.headers.get('Content-Length'));
    const total = (!encoding || encoding === 'identity') && length > 0 ? length : 0;
    const reader = response.body?.getReader();
    const chunks = [];
    let received = 0;
    onDownload(received, total);

    if (reader) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          startTimer(downloadTimeout);
          chunks.push(value);
          received += value.byteLength;
          onDownload(received, received <= total ? total : 0);
        }
      } finally {
        reader.releaseLock();
      }
    } else {
      const buffer = await response.arrayBuffer();
      chunks.push(buffer);
      received = buffer.byteLength;
    }
    if (!received || (total && received !== total)) {
      throw new Error('FFmpeg download is incomplete.');
    }

    onInitialize();
    startTimer('FFmpeg initialization timed out.');
    blobURL = URL.createObjectURL(new Blob(chunks, { type: 'application/wasm' }));
    chunks.length = 0;
    // Worker entry URLs must be same-origin. On other origins a local blob
    // bootstraps the CORS-enabled worker module without bundling or a proxy.
    if (workerURL.origin !== location.origin) {
      bootstrapURL = URL.createObjectURL(new Blob(
        [`import ${JSON.stringify(workerURL.href)};`], { type: 'text/javascript' }));
    }
    await ffmpeg.load({
      coreURL: new URL(coreURL, import.meta.url).href,
      wasmURL: blobURL,
      classWorkerURL: bootstrapURL || workerURL.href,
    }, { signal });
  } catch (error) {
    ffmpeg.terminate();
    throw signal.aborted ? signal.reason : error;
  } finally {
    clearTimeout(timer);
    if (blobURL) URL.revokeObjectURL(blobURL);
    if (bootstrapURL) URL.revokeObjectURL(bootstrapURL);
  }
}
