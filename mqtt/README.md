# MQTT.js (browser ESM)

Shared upstream MQTT.js browser bundle. Import directly, without a build step:

```js
import { connect } from 'https://lsong.org/scripts/mqtt/mqtt.js';

const client = connect('wss://your-broker.example/mqtt');
```

- Version: 5.18.1 ([upstream package](https://www.npmjs.com/package/mqtt/v/5.18.1)).
- Source: `dist/mqtt.esm.js` from the official npm tarball, copied verbatim to `mqtt.js`.
- npm integrity: `sha512-TO1PjNpBXTyOIorixGlY327yBpCnT73Fz68FuIS8dxPMypoJ7gqXz4shJG05dNrToSnAJFQtPi5SNxeuvtMJbg==`.
- [MIT license](./LICENSE.md); bundled license notices retained in the distribution.

The fixed public URL is intended for no-build web clients. Browsers require an MQTT-over-WebSocket listener (ws/wss), not a raw TCP MQTT port. Use a broker you are authorized to access.
