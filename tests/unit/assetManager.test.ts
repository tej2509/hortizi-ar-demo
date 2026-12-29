import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  AssetManager,
  collectGpuResources,
  type LoadedAssetRecord,
} from '../../src/assets/assetManager'

function makeRecord(
  key: string,
  opts?: {
    sharedGeometry?: BoxGeometry
    sharedMaterial?: MeshStandardMaterial
    sharedTexture?: Texture
  },
): LoadedAssetRecord {
  const geo = opts?.sharedGeometry ?? new BoxGeometry(1, 1, 1)
  const tex = opts?.sharedTexture ?? new Texture()
  const mat = opts?.sharedMaterial ?? new MeshStandardMaterial({ map: tex })
  const mesh = new Mesh(geo, mat)
  const scene = new Group()
  scene.add(mesh)
  return {
    key,
    scene,
    resources: collectGpuResources(scene),
  }
}

describe('AssetManager', () => {
  it('deduplicates concurrent in-flight loads and reuses cached entries', async () => {
    let calls = 0
    const loaderFn = vi.fn(async (url: string) => {
      calls += 1
      await new Promise((r) => setTimeout(r, 15))
      return makeRecord(url)
    })
    const mgr = new AssetManager({ loaderFn, maxRetainedIdle: 2 })

    const [h1, h2] = await Promise.all([
      mgr.acquire('/models/plants/a.glb'),
      mgr.acquire('/models/plants/a.glb'),
    ])
    expect(calls).toBe(1)
    expect(h1.scene).not.toBe(h2.scene)
    expect(mgr.getRefCount('/models/plants/a.glb')).toBe(2)

    const h3 = await mgr.acquire('/models/plants/a.glb')
    expect(calls).toBe(1)
    expect(mgr.getStats().cacheHits).toBe(1)
    expect(mgr.getRefCount('/models/plants/a.glb')).toBe(3)

    // Idempotent release check
    h1.release()
    h1.release()
    expect(mgr.getRefCount('/models/plants/a.glb')).toBe(2)

    h2.release()
    h3.release()
    expect(mgr.getRefCount('/models/plants/a.glb')).toBe(0)
    expect(mgr.hasCached('/models/plants/a.glb')).toBe(true)
  })

  it('prevents premature disposal of active handles and handles StrictMode remounts', async () => {
    const record = makeRecord('/a.glb')
    const geo = [...record.resources.geometries][0]
    const disposeSpy = vi.spyOn(geo, 'dispose')

    const mgr = new AssetManager({
      loaderFn: async () => record,
      maxRetainedIdle: 0,
    })

    const h1 = await mgr.acquire('/a.glb')
    const h2 = await mgr.acquire('/a.glb')
    h1.release()
    mgr.flushUnused()
    expect(disposeSpy).not.toHaveBeenCalled()
    expect(mgr.hasCached('/a.glb')).toBe(true)

    // Re-acquire while still alive
    const h3 = await mgr.acquire('/a.glb')
    expect(mgr.getRefCount('/a.glb')).toBe(2)
    h2.release()
    expect(disposeSpy).not.toHaveBeenCalled()

    // Last handle released with maxRetainedIdle: 0 triggers safe disposal
    h3.release()
    expect(disposeSpy).toHaveBeenCalledTimes(1)
    expect(mgr.hasCached('/a.glb')).toBe(false)
    expect(mgr.getStats().disposedEntries).toBe(1)
  })

  it('protects shared GPU resources owned by another cached asset', async () => {
    const sharedGeo = new BoxGeometry(1, 1, 1)
    const sharedTex = new Texture()
    const geoDispose = vi.spyOn(sharedGeo, 'dispose')
    const texDispose = vi.spyOn(sharedTex, 'dispose')

    const mgr = new AssetManager({
      loaderFn: async (url) =>
        makeRecord(url, { sharedGeometry: sharedGeo, sharedTexture: sharedTex }),
      maxRetainedIdle: 0,
    })

    const ha = await mgr.acquire('/a.glb')
    const hb = await mgr.acquire('/b.glb')

    // Disposing /a.glb must NOT dispose geometry or texture still owned by /b.glb
    ha.release()
    expect(mgr.hasCached('/a.glb')).toBe(false)
    expect(mgr.hasCached('/b.glb')).toBe(true)
    expect(geoDispose).not.toHaveBeenCalled()
    expect(texDispose).not.toHaveBeenCalled()

    // Disposing /b.glb (the last owner) releases shared resources exactly once
    hb.release()
    expect(geoDispose).toHaveBeenCalledTimes(1)
    expect(texDispose).toHaveBeenCalledTimes(1)
  })

  it('evicts least-recently-used idle entries when exceeding maxRetainedIdle', async () => {
    const mgr = new AssetManager({
      loaderFn: async (url) => makeRecord(url),
      maxRetainedIdle: 2,
    })

    const h1 = await mgr.acquire('/1.glb')
    const h2 = await mgr.acquire('/2.glb')
    const h3 = await mgr.acquire('/3.glb')
    h1.release()
    h2.release()
    h3.release()

    expect(mgr.hasCached('/1.glb')).toBe(false)
    expect(mgr.hasCached('/2.glb')).toBe(true)
    expect(mgr.hasCached('/3.glb')).toBe(true)
  })

  it('does not cache failed loads so subsequent retries succeed', async () => {
    let attempt = 0
    const mgr = new AssetManager({
      loaderFn: async (url) => {
        attempt += 1
        if (attempt === 1) throw new Error('network error')
        return makeRecord(url)
      },
    })

    await expect(mgr.acquire('/flaky.glb')).rejects.toThrow('network error')
    expect(mgr.hasCached('/flaky.glb')).toBe(false)

    const handle = await mgr.acquire('/flaky.glb')
    expect(handle.key).toBe('/flaky.glb')
    expect(mgr.getStats().totalLoads).toBe(2)
    handle.release()
  })

  it('handles rapid switching without leaking active handles or crashing', async () => {
    const mgr = new AssetManager({
      loaderFn: async (url) => {
        const delay = url.includes('slow') ? 40 : 5
        await new Promise((r) => setTimeout(r, delay))
        return makeRecord(url)
      },
      maxRetainedIdle: 2,
    })

    // Simulate stale request finishing after a newer request
    let latestReq = 0
    let active: { release: () => void; key: string } | null = null
    const select = async (url: string) => {
      const reqId = ++latestReq
      const handle = await mgr.acquire(url)
      if (reqId !== latestReq) {
        handle.release()
        return
      }
      active?.release()
      active = handle
    }

    await Promise.all([select('/slow.glb'), select('/fast.glb')])
    expect(active!.key).toBe('/fast.glb')
    expect(mgr.getStats().activeHandles).toBe(1)
    active!.release()
    expect(mgr.getStats().activeHandles).toBe(0)
  })
})
