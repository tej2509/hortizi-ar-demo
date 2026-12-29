# Device Compatibility Matrix

| Platform / Browser | Expected Custom WebXR AR Support | Fallback Experience | Validation Status |
| --- | --- | --- | --- |
| Chrome on ARCore-supported Android | Full (`immersive-ar`, `hit-test`, `anchors`, `dom-overlay`) | Interactive 3D preview if camera/AR denied | Pending manual test (Phase 3+) |
| Android without / outdated Google Play Services for AR | Unavailable / session init failure | Clear user guidance + 3D preview | Pending manual test (Phase 3+) |
| Desktop browsers (Chrome / Edge / Firefox / Safari) | Not available natively (WebXR emulator optional for dev) | Full interactive 3D preview & layout builder | Pending Phase 2 browser check |
| iOS / iPadOS Safari | **Unsupported** for WebXR `immersive-ar` | Full interactive 3D preview & clear compatibility notice (Quick Look cannot support dynamic multi-object sessions) | Documented; manual UI check pending |

> **Important:** Desktop rendering success does not prove mobile AR functionality. Physical Android ARCore device tests will only be marked passed after execution on real hardware.
