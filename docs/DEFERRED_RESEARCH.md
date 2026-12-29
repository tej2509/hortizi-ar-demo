# Deferred Computer Vision & AR Research Opportunities

Following the successful physical Android WebXR validation in Phase 3, Hortizi has prioritized **completing the functional multi-object AR module and integrating it into the main application** using the existing Three.js + React Three Fiber + WebXR + ARCore stack.

The following advanced R&D topics are intentionally **deferred** until after the functional AR module is integrated and shipped:

| Topic | Problem Addressed | Why Deferred |
| --- | --- | --- |
| **Semantic Segmentation** | Distinguishing true floors from tables, sofas, beds, counters, and rugs during placement | WebXR `hit-test` returns horizontal planes without semantic class labels; client-side ML segmentation adds bundle weight, latency, and GPU contention on mobile browsers. Currently mitigated with clear user guidance and optional height consistency checks. |
| **Monocular Depth Estimation & Real-World Occlusion** | Allowing real furniture, walls, and people to occlude placed virtual plants naturally | Browser WebXR `depth-sensing` is inconsistent across Android devices/browsers, and neural depth estimation adds heavy compute overhead. Deferred until WebXR hardware depth matures or post-MVP R&D begins. |
| **AI-Assisted Surface Detection** | Improving tracking recovery on featureless, glossy, or dim indoor floors | ARCore visual-inertial odometry handles typical well-lit rooms; custom ML surface recovery is unnecessary before validating core multi-object UX. |
| **Independent SLAM / Cross-Session Visual Localization** | Restoring saved layouts to the exact same physical room coordinates without manual calibration | Standard Chrome Android WebXR lacks broadly supported `persistent-anchors` or VPS/Cloud Anchors. Phase 7 will implement manual **two-point floor calibration** as a practical, honest intermediate solution. |
| **Automated Real-World Scale Verification** | Guaranteeing sub-centimeter dimensional accuracy across uncalibrated devices | Metric 1:1 scale is already preserved by disabling arbitrary pinch-to-resize in standard AR mode; further optical calibration is deferred. |
