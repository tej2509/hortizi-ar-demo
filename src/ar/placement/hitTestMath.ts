import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

export interface PlacementPose {
  position: Vector3
  quaternion: Quaternion
  /** Surface normal extracted from the hit-test pose (world space). */
  normal: Vector3
  /** True when the surface normal is sufficiently horizontal (floor-like). */
  isHorizontal: boolean
}

const WORLD_UP = new Vector3(0, 1, 0)
const DEFAULT_MIN_HORIZONTAL_UP_DOT = 0.85

/**
 * Evaluates a WebXR hit-test world matrix and rejects non-horizontal surfaces (walls/ceilings).
 * Keeps placed objects upright (+Y aligned with world up) and facing the viewer yaw direction.
 */
export function evaluateHitTestPose(
  worldMatrix: Matrix4,
  viewerPosition?: Vector3,
  minUpDot: number = DEFAULT_MIN_HORIZONTAL_UP_DOT,
): PlacementPose | null {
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

  const uprightQuat = new Quaternion()
  if (viewerPosition) {
    const dx = viewerPosition.x - position.x
    const dz = viewerPosition.z - position.z
    if (dx * dx + dz * dz > 1e-6) {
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
    isHorizontal,
  }
}

/**
 * Applies exponential smoothing to reduce minor frame-to-frame reticle jitter
 * without introducing sluggish lag.
 */
export function smoothReticlePose(
  currentPos: Vector3,
  targetPos: Vector3,
  alpha = 0.35,
): Vector3 {
  const clamped = Math.max(0.05, Math.min(1, alpha))
  return currentPos.lerp(targetPos, clamped)
}
