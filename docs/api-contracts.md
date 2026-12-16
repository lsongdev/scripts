# v0 candidate API contracts

These contracts cover the deliberately small first-release candidate surface. They describe intended behavior, not a stable-version promise. A module remains `candidate` until the release gates in [`modules.md`](./modules.md) are satisfied.

## Shared rules

- Every file is a directly importable ES module and performs no work during import.
- Inputs and outputs use platform objects. Options bags do not hide application state.
- Unsupported platform capabilities throw `ReferenceError`; invalid arguments use `TypeError`, `RangeError`, or `SyntaxError` as appropriate.
- A supplied `AbortSignal` is authoritative. An already-aborted signal fails before work starts; later abort rejects or ends owned work with `signal.reason`.
- Functions that register listeners return an idempotent disposer when a synchronous return value is practical.
- Text means Unicode text. Binary codecs never guess a text encoding and accept or return byte-oriented standard objects.
- Functions containing `Unsafe` perform no sanitization. Their input must already be trusted or sanitized by the application.
- Compatibility aliases, deprecated signatures, vendor prefixes, and old-path forwarding files are outside this contract.

## Proposed first surface

### `async/delay.js`

```js
delay(milliseconds, { signal } = {}) -> Promise<void>
```

- `milliseconds` must be finite and non-negative.
- Resolves after the timer fires.
- Rejects with `signal.reason` and clears the timer when aborted.
- Owns no work after settlement.

### `async/debounce.js`

```js
debounce(fn, wait, { signal } = {}) -> debounced
debounced.clear() -> void
debounced.flush() -> ReturnType<fn> | undefined
debounced.pending -> boolean
```

- Only the latest pending call is retained; receiver and arguments are preserved.
- `clear()` discards pending work. `flush()` runs it synchronously once.
- Aborting clears pending work; later calls and flushes throw `signal.reason`.
- It does not promise a result for ordinary delayed invocations and is not an async task queue.

### `encoding/base32.js`

```js
bytesToBase32(bytes) -> string
base32ToBytes(text) -> Uint8Array
```

- Uses the RFC 4648 alphabet and emits padded uppercase output.
- Decoding accepts uppercase/lowercase and padded/unpadded input.
- Invalid alphabet characters throw `SyntaxError`; text encoding is the caller's responsibility.

### `encoding/base64.js`

```js
bytesToBase64(bytes) -> string
base64ToBytes(text) -> Uint8Array
bytesToBase64URL(bytes) -> string
base64URLToBytes(text) -> Uint8Array
```

- Byte input is `ArrayBuffer` or any `ArrayBufferView`.
- Base64url output is unpadded; decoding accepts padded or unpadded input.
- Native `btoa`/`atob` validation errors pass through.
- These functions do not encode or decode Unicode strings; use `TextEncoder`/`TextDecoder` explicitly.

### `dom/query.js`

```js
$(selector, root = document) -> Element | null
$$(selector, root = document) -> Element[]
xpath(expression, root = document) -> Node[]
```

- CSS selector parsing and errors are native.
- `$` preserves the native nullable result; `$$` deliberately snapshots into a plain array.
- `root` may be a compatible query context. XPath uses ordered snapshot semantics.
- No query is cached and no page state is read during import.

### `dom/events.js`

```js
on(target, type, listener, options) -> dispose
delegate(root, type, selector, listener, options) -> dispose
ready(callback?, { document, signal } = {}) -> Promise<unknown>
```

- `on` passes native event options through unchanged, including `signal`.
- `delegate` matches the closest descendant and invokes `listener` with that element as `this`.
- `ready` resolves immediately for interactive/complete documents or waits for `DOMContentLoaded`.
- Disposers remove only the listener created by that call.

### `dom/nodes.js`

```js
appendChildren(element, children) -> element
createElement(name, properties = {}, children) -> Element
parseHTMLUnsafe(html) -> DocumentFragment
```

- Children may be nested arrays of Nodes and primitive values; `null`, `undefined`, and `false` are omitted.
- Primitive children become text. Properties are assigned with standard DOM property semantics.
- `parseHTMLUnsafe` uses a template element and performs no sanitization or script policy enforcement.

### `dom/form-data.js`

```js
formDataToObject(formData) -> null-prototype object
formToObject(form, submitter?) -> null-prototype object
```

- Entry order is preserved.
- A unique name maps to its `string | File`; repeated names map to an array in encounter order.
- Browser `FormData` successful-control and submitter semantics remain authoritative.
- No JSON coercion, checkbox reinterpretation, validation, request, or persistence policy is added.

### `dom/dialog.js`

```js
createDialog(content?) -> HTMLDialogElement
createDialogFromHTMLUnsafe(html) -> HTMLDialogElement
bindDialog(dialog, { closeOnBackdrop, signal } = {}) -> dispose
showDialog(dialog, { initialFocus, modal, signal } = {}) -> HTMLDialogElement
createSimpleDialog(title, content, buttons?) -> HTMLDialogElement
alertDialog(message, options?) -> Promise<void>
confirmDialog(message, options?) -> Promise<boolean>
promptDialog(message, options?) -> Promise<string | null>
```

- Normal creation treats strings as text and accepts existing Nodes.
- `bindDialog` recognizes `[data-dialog-close]` controls and optional backdrop dismissal.
- `showDialog` uses native `showModal()`/`show()`, appends disconnected dialogs, and restores prior focus after close.
- The three shortcuts own and remove their generated dialogs. They accept `title`, `confirmText`, `confirmClass`, `closeOnBackdrop` and `signal`; confirm and prompt also accept `cancelText` and `cancelClass`. Prompt accepts `value`, `placeholder` and `inputClass`.
- Alert resolves on dismissal, confirm resolves true only for explicit confirmation, and prompt returns the entered string (even empty) or null on dismissal. Abort rejects with `signal.reason` for all three. Confirm initially focuses Cancel; prompt focuses and selects the input.
- Styling, animation, focus-trap replacement, and legacy modal emulation are out of scope.

### `dom/toast.js`

```js
createToast({ element, message, dismiss?, onClose? }) -> { show, update, clear, dispose, visible }
toast(message, { duration?, variant?, container?, closeLabel?, signal? } = {}) -> { update, clear }
```

- Text is assigned safely, never interpreted as HTML. Load `toast.css` from stylesheets.
- The default duration is 3000 ms; zero means persistent. Variants are info, success and danger. Replacing a message resets its timer; updating text preserves the timer.
- Existing markup can have independent replaceable channels. A standalone toast creates and removes its own message and dismiss control, stacking messages in the default container.
- Uses non-modal DOM elements; never moves keyboard focus on show. The standalone stack uses a manual native popover when supported, with a fixed-position CSS fallback. No dependency on React or a mounted provider.
- React's `Toaster` delegates to the same DOM implementation. Its `toast(message, variantOrOptions?)` returns the same update/clear handle when mounted, with the original 3500/8000 ms defaults and cleanup on unmount. Toast messages are plain text.

### `integrations/oauth.js`

```js
new OAuthClient(options)
client.authorize({ prompt, extra }?) -> Promise<string>
client.completeAuthorization() -> Promise<TokenResponse | null>
client.getToken() -> TokenResponse | null
client.getAccessToken({ minValiditySeconds }?) -> string | null
client.clear() -> void
```

- Implements browser Authorization Code + PKCE with state validation.
- Stores the transaction and token response in caller-selected session storage; tokens are never placed in URLs.
- Resource indicators, scopes, endpoints, and redirect URIs are explicit configuration.
- Callback parameters are removed with `history.replaceState` before application code continues.
- Refresh policy, consent UI, API clients, and persistent cross-session login are deliberately outside this module.

### `files/read.js`

```js
readText(blob, { encoding = 'utf-8' } = {}) -> Promise<string>
readArrayBuffer(blob) -> Promise<ArrayBuffer>
```

- Input must be a `Blob` or subclass such as `File`.
- UTF-8 delegates to `Blob.text()`; another encoding uses `TextDecoder` over `Blob.arrayBuffer()`.
- No `FileReader`, binary-string mode, upload policy, or object-URL lifecycle is hidden here.

### `storage/local.js`

```js
createStorage({ namespace = '', storage = localStorage, cache = true } = {})
  -> { get, set, has, remove, keys, clear }
```

- Operations are synchronous and preserve native `Storage` string/null semantics.
- Namespace clear removes only keys owned by that namespace.
- The optional in-memory cache is local to the created view and kept consistent with its own writes/removes/clear.
- Cross-document `StorageEvent` synchronization and JSON serialization are separate policies, not implicit behavior.

### `storage/indexeddb.js`

```js
openDatabase(name, { version, upgrade, onBlocked, indexedDB } = {}) => Promise<IDBDatabase>
requestResult(request) => Promise<result>
transactionDone(transaction) => Promise<void>
runTransaction(database, storeNames, mode, operation) => Promise<result>
```

- `upgrade(database, { oldVersion, newVersion, transaction })` runs synchronously during the
  native schema upgrade. A thrown error aborts the upgrade. `onBlocked` receives the
  native event. Handle `versionchange` on the returned database and close it when appropriate.
- Attach `requestResult` to a pending request and `transactionDone` to a newly created transaction.
- `runTransaction` passes the native transaction to `operation` and resolves after commit.
  Await IndexedDB requests inside the callback. Perform network requests, timers, and other
  unrelated asynchronous work before starting the transaction.

### `streams/text.js`

```js
decodeText(stream, options?) -> ReadableStream<string>
encodeText(stream) -> ReadableStream<Uint8Array>
readStream(stream, { signal } = {}) -> AsyncIterable
readText(stream, { encoding, signal } = {}) -> Promise<string>
readLines(stream, { encoding, signal } = {}) -> AsyncIterable<string>
parseJSONLines(stream, { encoding, signal, skipBlank } = {}) -> AsyncIterable<unknown>
writeText(stream, chunks, { signal } = {}) -> Promise<void>
```

- Reader/writer locks are always released.
- Abort cancels/aborts the owned reader or writer with `signal.reason`.
- Decoding preserves multibyte characters split across chunks; line parsing accepts LF and CRLF and preserves interior blank lines.
- `writeText` stringifies chunks, closes on success, aborts on failure, and does not add byte encoding implicitly.

### `crypto/digest.js`

```js
digest(algorithm, value, { crypto } = {}) -> Promise<ArrayBuffer>
sha256(value, options?) -> Promise<ArrayBuffer>
sha384(value, options?) -> Promise<ArrayBuffer>
sha512(value, options?) -> Promise<ArrayBuffer>
hmac(hash, key, value, { crypto } = {}) -> Promise<ArrayBuffer>
```

- String values are UTF-8 encoded; other values are passed to Web Crypto as binary data.
- HMAC accepts a `CryptoKey` or raw byte-oriented key material.
- Algorithm validation and cryptographic failures are native Web Crypto behavior.
- Results remain bytes; hexadecimal/base64 presentation is explicit downstream work.

### `crypto/keys.js`

```js
generateAESKey(options?) -> Promise<CryptoKey>
generateECDHKeyPair(options?) -> Promise<CryptoKeyPair>
generateRSAKeyPair(options?) -> Promise<CryptoKeyPair>
deriveECDHKey(privateKey, publicKey, derivedKeyType, options?) -> Promise<CryptoKey>
```

- Defaults are AES-GCM 256, ECDH P-256, and RSA-PSS 3072/SHA-256.
- Generated and derived keys are non-extractable by default.
- Callers explicitly choose usages when defaults do not match the workflow.
- The module does not invent key containers, persistence, rotation, envelopes, or protocol formats.

### `crypto/pem.js`

```js
encodePEM(label, der) -> string
decodePEM(text) -> { label, bytes: Uint8Array }
exportKeyPEM(key, { crypto } = {}) -> Promise<string>
importKeyPEM(text, algorithm, options?) -> Promise<CryptoKey>
```

- `decodePEM` accepts exactly one matching uppercase-label PEM block and rejects malformed or mismatched boundaries.
- Key export uses SPKI/`PUBLIC KEY` or PKCS#8/`PRIVATE KEY`; unsupported key types fail through Web Crypto.
- Key import supports those two labels only. Algorithm, extractability, and usages remain explicit.
- Certificates, PKCS#1, encrypted private keys, CSR, ASN.1 authoring, and compatibility parsing are out of scope.

### `media/audio.js`

```js
createAudioContext(options?, dependencies?) -> AudioContext
createOscillator(context, options?) -> OscillatorNode
createGain(context, options?) -> GainNode
connectNodes(...nodes) -> AudioNode | AudioParam
noteToFrequency(note, options?) -> number
createNoiseBuffer(context, options?) -> AudioBuffer
createNoiseSource(context, options?) -> AudioBufferSourceNode
playNote(context, note, options?) -> { oscillator, gain, source, stop }
playNoise(context, type, duration?, options?) -> { source, gain, stop }
```

- Construction helpers return standard Web Audio nodes and never start playback implicitly.
- Zero gain is preserved; numeric timing, frequency, gain, and duration inputs are validated rather than coerced through truthiness.
- Note names use scientific pitch notation and accept sharps/flats; presentation, tuning systems beyond an explicit A4 reference, and MIDI transport are separate concerns.
- White, pink, and brown noise buffers are generated explicitly. Randomness may be injected for deterministic testing; this is signal generation, not cryptographic randomness.
- Playback helpers return native nodes plus an idempotent `stop()` and honor `AbortSignal`; the caller owns the AudioContext lifecycle.
- Named game/environment effects are experimental recipes in `audio/effects.js`.

## Recovered candidate surfaces

These externally used capabilities have passed their immediate recovery tests. They remain candidates until the same publication and downstream-evidence gates as the first surface are met.

| Module | Contract boundary |
| --- | --- |
| `datetime/time.js` | `parseUTC(value)` interprets zone-less ISO and SQL date-times as UTC, keeps explicit offsets, and returns a Date (invalid input produces an invalid Date). Use it when the source documents that zone-less times are UTC. `formatLocalTime(value, options?)` displays an instant in the host locale and time zone by default (two-digit hours and minutes); it accepts `locale` and Intl display options, and returns an empty string for missing or invalid values. For zone-less UTC input, compose `formatLocalTime(parseUTC(value))`. |
| `datetime/format.js` | Parses valid instants explicitly, formats in a named IANA time zone, and preserves the sign of duration differences. It does not infer locale or host time-zone policy. |
| `crypto/md5.js` | Accepts text or byte-oriented input and returns digest bytes/hex for legacy interoperability only. It must never be presented as secure hashing. |
| `encoding/bech32.js` | Implements strict BIP-173/BIP-350 checksum variants and explicit 8-bit/5-bit conversion; mixed case, invalid padding, length, alphabet, or checksum fail. |
| `encoding/csv.js` | Parses and serializes a strict quoted CSV record model. Schema inference, object mapping, dialect guessing, and streaming are separate policies. |
| `graphics/color.js` | Provides immutable validated sRGB values and CSS-compatible hex/RGB/HSL conversion without DOM parsing or implicit clamping. |
| `graphics/canvas.js` | Draw/clear helpers accept and return a native 2D context and preserve its caller-owned state. Canvas sizing, animation, and scene ownership stay downstream. |
| `animation/easing.js` | Pure normalized easing functions preserve endpoints. |
| `animation/tween.js` | Interpolates finite numeric records immutably, owns its frame loop, resolves the final state, and rejects with `AbortSignal.reason`. |
| `animation/web.js` | Delegates to `Element.animate()`, returns the native `Animation`, and binds optional cancellation without inventing a timeline wrapper. |
| `storage/cookies.js` | Parses raw Cookie request/header text and serializes browser-settable cookie attributes explicitly; it does not model `Set-Cookie`, consent, or cross-site policy. |
| `browser/service-worker.js` | Registration is explicit and returns the native registration; observation is opt-in and returns a disposer. |
| `dom/keyboard.js` | Observes native keyboard events on an explicit target with filtering, native listener options, disposer, and `AbortSignal` ownership. |
| `devices/orientation.js` | Requests permission and observes native orientation events explicitly; unsupported capability fails instead of returning fabricated data. |
| `media/video.js` | Attaches/detaches a standard `MediaStream` and starts native playback explicitly; stream tracks remain caller-owned. |
| `media/session.js` | Writes native Media Session metadata/state/action/position fields explicitly and fails when unsupported; it does not emulate Media Session. |
| `media/recording.js` | Constructs/starts a native `MediaRecorder`, collects non-empty data chunks, and exposes `recorder`, `result`, and idempotent-style `stop()` ownership. Abort rejects with the signal reason; input stream tracks remain caller-owned. |
| `browser/page-lifecycle.js` | Reports native visibility state alongside visibility/page show-hide/freeze-resume events and returns a disposer; application load/unload state machines are not synthesized. |
| `storage/snapshot.js` | Captures versioned string pairs, validates an entire JSON snapshot before mutation, and makes destructive replacement explicit. File/download UI and conflict resolution stay outside core. |
| `collections/random.js` | Returns shuffled/sampled copies using Fisher-Yates and optional injected randomness; it never mutates the input or uses a biased sort comparator. |
| `collections/records.js` | Reads own-property paths and copies selected own enumerable keys to null-prototype records; prototype traversal keys are not followed. |
| `async/retry.js` | Invokes a fresh operation per attempt with attempt number and signal, applying explicit retry/backoff policy; final or excluded errors pass through unchanged. |
| `async/timeout.js` | Races a deadline and supplies a derived signal so cooperative work can release resources; no API can forcibly cancel a caller-owned arbitrary promise. |
| `async/serial.js` | Runs lazy task functions one at a time and preserves result order; already-started promises are intentionally not a serial scheduling API. |
| `dom/form-request.js` | Converts an `HTMLFormElement` and optional submitter into a native `Request`, preserving successful controls, repeated fields, action, method, and enctype. Fetching and submit interception are separate explicit functions; responses are not parsed or rewrapped. |
| `localization/messages.js` | Holds an isolated locale/fallback catalog and formats plain text with property-path placeholders. Message text is never executed or interpreted as HTML; plural/date/number policy composes with explicit `Intl` or function-valued messages. |
| `dom/select.js` | Replaces native Option children from an iterable using explicit value/label/disabled mappings, safe text, and optional placeholder/selection. It preserves the native select rather than emulating form, keyboard, or accessibility behavior. |
| `encoding/hex.js` | Encodes and decodes byte-oriented platform inputs with strict even-length hexadecimal syntax; Unicode text conversion remains explicit. |
| `async/throttle.js` | Executes a leading call and retains only the latest trailing call, preserving receiver/arguments and exposing clear/flush/pending plus signal cleanup. |
| `net/webrtc.js` | Constructs a native peer connection and performs offer/answer plus `setLocalDescription`; ICE configuration, signaling, connection closure, and remote descriptions remain caller workflows. |
| `crypto/csr.js` | Produces DER or PEM PKCS#10 requests from a Web Crypto key pair and validated subject. Signature AlgorithmIdentifier and encoding match RSA PKCS#1, RSA-PSS, ECDSA, or Ed25519; extensions, certificate issuance, and private-key storage are outside scope. |
| `dom/action-link.js` | Creates a native Request and intercepts only explicit ordinary primary activation. Modified clicks, targets, downloads, fetching, CSRF material, response parsing, and confirmation policy remain application-owned. |
| `dom/movable.js` | Owns one pointer at a time, uses pointer capture and CSS translate, and constrains deltas against an Element in viewport coordinates. Disposing removes listeners but deliberately preserves the final position. |
| `dom/resizable.js` | Owns one resize pointer, writes dimensions compatible with the target box model, and applies numeric/boundary limits. Layout redistribution and persistence remain application policy. |
| `dom/sidebar.js` | Toggles only button-controlled ARIA disclosure panels and returns cleanup; leaf anchors retain native navigation. |
| `dom/stylesheets.js` | Creates native constructable stylesheets and adopts them without duplication; disposal removes only sheets added by that call. |
| `media/spectrum.js` | Draws byte frequency data while preserving Canvas state and optionally owns exactly one cancellable RAF loop; AudioContext, AnalyserNode, canvas sizing, and visual policy remain explicit. |

`adapters/lit.js` deliberately re-exports only `html`, `render`, `nothing`, and `noChange` from exact `lit-html@3.3.3`. It replaces the historical partial renderer rather than preserving its parser. Browser consumers provide an import map; its BSD-3-Clause dependency remains outside core.

The autonomous elements `x-time`, `camera-view`, `copy-button`, `data-table`, `storage-backup`, `date-calendar`, `rich-combobox`, `piano-keyboard`, and `spectrum-view` are optional adapters, not capability modules. Their modules are inert until the corresponding `defineXxx()` function is called. Permission/audio/RAF work starts explicitly; calendar/combobox keyboard and form behavior is tested cross-engine; copy/table/storage use safe text or fully validated data by default.

## Deferred from the first surface

The following modules remain useful candidates but are deliberately excluded from the first stable set until their browser-specific evidence is stronger:

- `browser/notifications.js`: real permission-state testing. The local Playwright grant is accepted by the harness but does not transition Chromium/WebKit `Notification.permission`, so mocks are not counted as browser evidence.
- `devices/geolocation.js`: granted permission and native position now have Chromium/WebKit coverage; denial and watch lifecycle remain deferred.
- `devices/serial.js`: permission/chooser/device lifecycle testing.
- `media/capture.js`: permission, track, and device-change workflows.
- `navigation/router.js`: History API and URLPattern now have Chromium/WebKit coverage; navigation edge cases remain deferred.
- `net/websocket.js`: real-server connect/message/normal-close behavior now has Chromium/WebKit coverage; failure, abnormal-close, and backpressure behavior remain deferred.
- `labs/dom/movable.js` and `labs/dom/resizable.js`: historical attribute-driven behaviors remain experimental. New `dom/movable.js` and `dom/resizable.js` have separate tested pointer-capture, Element-boundary, one-active-pointer, and cleanup contracts.

Deferral does not create compatibility obligations. Downstream applications may use a candidate knowingly, but its current signature may still be replaced or removed before the first stable release.

### Resize gestures and split panels

`bindResizable(handle, options)` handles a single pointer gesture in border-box CSS pixels. `getSize()` supplies the current width/height, `getLimits()` supplies live numeric constraints, and `apply({width, height, target, sourceEvent})` can replace the default inline dimension writes. Only enabled axes affect boundary checks. `resizeend.detail.cancelled` distinguishes cancellation; pointer cancellation, lost capture, abort, and disposal all end the gesture once and release capture. The return value remains an idempotent disposer.

`bindSplitter(handle, {before, after, axis, minBefore, minAfter, initialRatio, storageKey, media, step, signal})` is the ready-to-use split-panel controller exported by `dom/resizable.js`. Its parent must be a flex row/column with three children in order: before panel, handle, after panel. Adjacent panels are inferred when omitted. It manages dimensions, proportion across parent size changes, active-axis minima, pointer/keyboard input, separator ARIA, optional localStorage persistence and media-query enablement. If minima exceed available space, both shrink proportionally. Direction keys move by `step` (default 10 px), Shift multiplies the step by five, Home/End reach limits, and double-click restores the initial proportion. Disposing restores the styles and attributes it owns, removes observers/listeners, and cancels any gesture. Applications retain control of the container's flex direction, handle appearance/label, and breakpoint CSS. Persistence is opt-in and storage failures do not prevent resizing.

```js
import { bindSplitter } from './dom/resizable.js';
const dispose = bindSplitter(document.querySelector('#divider'), {
  minBefore: 320,
  minAfter: 270,
  media: '(min-width: 761px)',
  storageKey: 'editor.panels',
});
```
