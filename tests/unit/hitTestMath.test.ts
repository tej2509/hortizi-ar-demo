import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { evaluateHitTestPose, smoothReticlePose } from '../../src/ar/placement/hitTestMath'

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
    expect(pose!.position.x).toBeCloseTo(0.4, 4)
    expect(pose!.position.y).toBeCloseTo(0, 4)
    expect(pose!.position.z).toBeCloseTo(-1.5, 4)

    // Verify object stays upright (world +Y maps to +Y)
    const up = new Vector3(0, 1, 0).applyQuaternion(pose!.quaternion)
    expect(up.y).toBeCloseTo(1, 5)
  })

  it('rejects vertical wall surfaces and ceilings', () => {
    // 90° X tilt = vertical wall normal
    const wallQuat = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0))
    const wallMat = new Matrix4().compose(new Vector3(0, 1, -2), wallQuat, new Vector3(1, 1, 1))
    expect(evaluateHitTestPose(wallMat)?.isHorizontal).toBe(false)

    // 180° X tilt = ceiling normal (-Y)
    const ceilQuat = new Quaternion().setFromEuler(new Euler(Math.PI, 0, 0))
    const ceilMat = new Matrix4().compose(new Vector3(0, 2.5, -1), ceilQuat, new Vector3(1, 1, 1))
    expect(evaluateHitTestPose(ceilMat)?.isHorizontal).toBe(false)
  })

  it('rejects non-finite hit matrices', () => {
    const bad = new Matrix4().makeTranslation(NaN, 0, 0)
    expect(evaluateHitTestPose(bad)).toBeNull()
  })

  it('smooths reticle positions without overshooting', () => {
    const cur = new Vector3(0, 0, 0)
    const target = new Vector3(1, 0, 0)
    const next = smoothReticlePose(cur, target, 0.5)
    expect(next.x).toBeCloseTo(0.5, 4)
    expect(next.y).toBeCloseTo(0, 4)
  })
})
