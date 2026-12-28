import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_STALE_HIT_MS,
  evaluateHitTestPose,
  isHitPoseFresh,
  smoothReticlePose,
} from '../../src/ar/placement/hitTestMath'

describe('hit-test pose evaluation', () => {
  it('accepts horizontal floor surfaces and keeps object upright facing viewer', () => {
    const mat = new Matrix4().compose(
      new Vector3(0.4, 0, -1.5),
      new Quaternion(), // +Y up floor normal
      new Vector3(1, 1, 1),
    )
    const viewer = new Vector3(0.4, 1.5, 0.5)
    const pose = evaluateHitTestPose(mat, viewer)

    expect(pose).not.toBeNull()
    expect(pose!.isHorizontal).toBe(true)
    expect(pose!.isOutOfRange).toBe(false)
    expect(pose!.distanceM).toBeCloseTo(2.0, 3)
    expect(pose!.position.x).toBeCloseTo(0.4, 4)
    expect(pose!.position.y).toBeCloseTo(0, 4)
    expect(pose!.position.z).toBeCloseTo(-1.5, 4)

    const up = new Vector3(0, 1, 0).applyQuaternion(pose!.quaternion)
    expect(up.y).toBeCloseTo(1, 5)
  })

  it('rejects vertical wall surfaces and ceilings', () => {
    const wallQuat = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0))
    const wallMat = new Matrix4().compose(new Vector3(0, 1, -2), wallQuat, new Vector3(1, 1, 1))
    expect(evaluateHitTestPose(wallMat)?.isHorizontal).toBe(false)

    const ceilQuat = new Quaternion().setFromEuler(new Euler(Math.PI, 0, 0))
    const ceilMat = new Matrix4().compose(new Vector3(0, 2.5, -1), ceilQuat, new Vector3(1, 1, 1))
    expect(evaluateHitTestPose(ceilMat)?.isHorizontal).toBe(false)
  })

  it('rejects implausibly close or overly distant horizontal hits', () => {
    const viewer = new Vector3(0, 1.5, 0)
    const tooClose = new Matrix4().makeTranslation(0.1, 0, -0.1)
    const closePose = evaluateHitTestPose(tooClose, viewer)
    expect(closePose?.isOutOfRange).toBe(true)
    expect(closePose?.isHorizontal).toBe(false)

    const tooFar = new Matrix4().makeTranslation(0, 0, -12)
    const farPose = evaluateHitTestPose(tooFar, viewer)
    expect(farPose?.isOutOfRange).toBe(true)
    expect(farPose?.isHorizontal).toBe(false)
  })

  it('rejects non-finite hit matrices', () => {
    const bad = new Matrix4().makeTranslation(NaN, 0, 0)
    expect(evaluateHitTestPose(bad)).toBeNull()
  })

  it('checks hit-pose freshness accurately', () => {
    expect(isHitPoseFresh(null, 1000)).toBe(false)
    expect(isHitPoseFresh(500, 1000, DEFAULT_STALE_HIT_MS)).toBe(true)
    expect(isHitPoseFresh(100, 1000, DEFAULT_STALE_HIT_MS)).toBe(false)
  })

  it('smooths reticle positions without overshooting', () => {
    const cur = new Vector3(0, 0, 0)
    const target = new Vector3(1, 0, 0)
    const next = smoothReticlePose(cur, target, 0.5)
    expect(next.x).toBeCloseTo(0.5, 4)
    expect(next.y).toBeCloseTo(0, 4)
  })
})
