# Steel City — Pittsburgh 3D

## Current build evidence — 2026-12-20

**Current application-code main:** `d4ff079723cc69d4658ce0fa509b0ab57317c379`.

The [Steel City Browser Proof](https://github.com/jussray/steel-city/actions/runs/50480992265) passed for this exact SHA. The proof exercised the browser/WebGL build, generated desktop and emulated-mobile screenshots, and passed the recorded browser/gameplay checks.

**Proof limits:** the run explicitly reports `realDeviceOrProduction: not verified`, `visualParity: UNKNOWN`, and `PASS_LANE_SYNC_ONLY` for the graphics comparison lane. Emulated touch/viewport checks are not physical-phone acceptance. The configured Vercel homepage is not, by itself, proof that the public site currently serves this SHA.

## Product/runtime boundaries

- The browser edition is the canonical gameplay runtime.
- `native/SteelCity` is an Unreal Engine 5.3 source foundation, not a compiled or rendered native game. Its own README lists missing assets, map, UMG, input, gameplay and hardware-proof work.
- Do not describe the native edition as playable, built, or store-ready until the editor build, real input/gameplay, device and release gates pass.
- The graphics comparison receipt does not certify visual parity. Preserve `UNKNOWN` until a human-reviewed comparison is recorded.

## Verify

See `.github/workflows/steel-city-browser-proof.yml`, `.github/workflows/game-build-awareness.yml`, `docs/game-build-awareness.md`, and `native/SteelCity/README.md` for the detailed proof and native implementation boundary.

