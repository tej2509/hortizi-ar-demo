import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

export interface PlacementPose {
  position: Vector3
  quaternion: Quaternion
  /** Surface normal extracted from the hit-test pose (world space). */
  normal: Vector3
  /** Horizontal distance from viewer camera in meters (when viewerPosition provided). */
  distanceM: number | null
  /** True when surface is horizontal AND within reasonable placement distance bounds. */
  isHorizontal: boolean
  /** True when placement is rejected due to distance bounds (< min or > max). */
  isOutOfRange: boolean
}

export interface HitTestOptions {
  /** Minimum dot product with world +Y (0.88 ≈ <=28° tilt). */
  minUpDot?: number
  /** Reject hits unrealistically close to the camera (meters). */
  minDistanceM?: number
  /** Reject distant noisy hits where ARCore drift grows sharply (meters). */
  maxDistanceM?: number
}

const WORLD_UP = new Vector3(0, 1, 0)
export const DEFAULT_MIN_HORIZONTAL_UP_DOT = 0.88
export const DEFAULT_MIN_HIT_DISTANCE_M = 0.25
export const DEFAULT_MAX_HIT_DISTANCE_M = 8.0
export const DEFAULT_STALE_HIT_MS = 750

/**
 * Evaluates a WebXR hit-test world matrix using existing WebXR pose data only.
 * Rejects non-horizontal surfaces (walls/ceilings) and implausible near/far outliers.
 * Keeps placed objects strictly upright (+Y aligned with world up) facing the viewer.
 */
export function evaluateHitTestPose(
  worldMatrix: Matrix4,
  viewerPosition?: Vector3,
  minUpDotOrOptions: number | HitTestOptions = DEFAULT_MIN_HORIZONTAL_UP_DOT,
): PlacementPose | null {
  const opts: HitTestOptions =
    typeof minUpDotOrOptions === 'number' ? { minUpDot: minUpDotOrOptions } : minUpDotOrOptions
  const minUpDot = opts.minUpDot ?? DEFAULT_MIN_HORIZONTAL_UP_DOT
  const minDistanceM = opts.minDistanceM ?? DEFAULT_MIN_HIT_DISTANCE_M
  const maxDistanceM = opts.maxDistanceM ?? DEFAULT_MAX_HIT_DISTANCE_M

  const position = new Vector3()
  const rawQuat = new Quaternion()
  const scale = new Vector3()

  worldMatrix.decompose(position, rawQuat, scale)

  if (!Number.isFinite(position.x) || !Number.isFinite(position.y) || !Number.isFinite(position.z)) {
    return null
  }

  const normal = new Vector3(0, 1, 0).applyQuaternion(rawQuat).normalize()
  const upDot = normal.dot(WORLD_UP)
  const isHorizontal = upDot >= minUpDot

  let distanceM: number | null = null
  let isOutOfRange = false
  const uprightQuat = new Quaternion()

  if (viewerPosition) {
    const dx = viewerPosition.x - position.x
    const dz = viewerPosition.z - position.z
    const distSq = dx * dx + dz * dz
    distanceM = Math.sqrt(distSq)
    isOutOfRange = distanceM < minDistanceM || distanceM > maxDistanceM

    if (distSq > 1e-6) {
      const yaw = Math.atan2(dx, dz)
      uprightQuat.setFromEuler(new Euler(0, yaw, 0))
    }
  } else {
    const euler = new Euler().setFromQuaternion(rawQuat, 'YXZ')
    uprightQuat.setFromEuler(new Euler(0, euler.y, 0))
  }

  return {
    position,
    quaternion: uprightQuat,
    normal,
    distanceM,
    isHorizontal: isHorizontal && !isOutOfRange,
    isOutOfRange,
  }
}

/**
 * Applies exponential smoothing to reduce frame-to-frame reticle jitter
 * without introducing sluggish lag.
 */
export function smoothReticlePose(
  currentPos: Vector3,
  targetPos: Vector3,
  alpha = 0.3,
): Vector3 {
  const clamped = Math.max(0.05, Math.min(1, alpha))
  return currentPos.lerp(targetPos, clamped)
}

export function isHitPoseFresh(
  lastHitTimestampMs: number | null,
  nowMs: number,
  maxAgeMs: number = DEFAULT_STALE_HIT_MS,
): boolean {
  if (lastHitTimestampMs === null) return false
  return nowMs - lastHitTimestampMs <= maxAgeMs
}
