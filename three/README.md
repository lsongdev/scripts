# Three.js

Pinned upstream browser ESM snapshots, separate from the core Web Standard Library. Import directly without bundling:

```html
<script type="importmap">
{"imports":{"three":"https://lsong.org/scripts/three/0.160.1/three.module.min.js"}}
</script>
```

Current snapshot: [0.160.1](./0.160.1/three.module.min.js), [MIT license](./0.160.1/LICENSE). Source: [Three.js r160](https://github.com/mrdoob/three.js/tree/r160), copied byte-for-byte from the Hamster Run vendored distribution. Keep versioned paths immutable; add a new directory for upgrades.
