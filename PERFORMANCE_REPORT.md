# NexaVerse Performance Report

## Production Bundle (`vite build`)
- `dist/index.html`: 0.68 kB (gzip: 0.40 kB)
- `dist/assets/index-DiSQuqXl.css`: 13.37 kB (gzip: 3.22 kB)
- `dist/assets/index-B9ExqVl7.js`: 50.71 kB (gzip: 13.94 kB)
- `dist/assets/CityScene3D-CK1a-kN2.js`: 4.01 kB (gzip: 1.54 kB)
- `dist/assets/CityMap2D-Dg9a0GwC.js`: 150.85 kB (gzip: 44.06 kB)
- `dist/assets/three-vendor-CM-cbbpo.js`: 992.98 kB (gzip: 274.52 kB)

## Optimizations Applied
- **Lazy Loading**: `CityScene3D` and `CityMap2D` are dynamically imported via `React.lazy` + `Suspense`.
- **Manual Chunking**: `three`, `@react-three/fiber`, and `@react-three/drei` are isolated into `three-vendor`.
- **Lightweight Charts**: Custom SVG `DualLineChart` avoids heavy charting library overhead.
