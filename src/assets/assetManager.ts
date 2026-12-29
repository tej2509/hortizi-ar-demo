import type { BufferGeometry, Material, Object3D, Texture } from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { createAssetLoaders, DEFAULT_DRACO_DECODER_PATH, loadGlb, type LoaderBundle } from './gltfLoader'

export interface GpuResourceSet {
  geometries: Set<BufferGeometry>
  materials: Set<Material>
  textures: Set<Texture>
}

export interface LoadedAssetRecord {
  key: string
  scene: Object3D
  gltf?: GLTF
  resources: GpuResourceSet
  sizeHintBytes?: number
}

export interface AssetHandle {
  readonly key: string
  /** Cloned scene hierarchy sharing geometries, materials, and textures with the cached record. */
  readonly scene: Object3D
  readonly source: Object3D
  readonly resources: GpuResourceSet
  /** Idempotent release decrementing the asset's reference count. */
  release: () => void
}

export interface AssetManagerStats {
  cachedEntries: number
  inFlightLoads: number
  activeHandles: number
  totalLoads: number
  cacheHits: number
  disposedEntries: number
  ownedGeometries: number
  ownedMaterials: number
  ownedTextures: number
  lastLoadDurationMs: number | null
  loadDurationsMs: Record<string, number>
}

export interface AssetManagerOptions {
  /** Maximum number of unused (refCount === 0) entries kept warm in LRU order. */
  maxRetainedIdle?: number
  /** Custom loader implementation for unit testing or alternative runtimes. */
  loaderFn?: (url: string, onProgress?: (ratio: number) => void) => Promise<LoadedAssetRecord>
  /** Self-hosted Draco decoder directory for the default Three.js loader. */
  dracoDecoderPath?: string
}

interface CacheEntry {
  key: string
  record: LoadedAssetRecord
  refCount: number
  lastUsedSeq: number
  disposed: boolean
}

const TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'emissiveMap',
  'alphaMap',
  'bumpMap',
  'displacementMap',
  'specularMap',
  'specularColorMap',
  'specularIntensityMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'transmissionMap',
  'thicknessMap',
  'iridescenceMap',
] as const

export function collectGpuResources(root: Object3D): GpuResourceSet {
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()

  root.traverse((obj) => {
    const maybeMesh = obj as {
      isMesh?: boolean
      geometry?: BufferGeometry
      material?: Material | Material[]
    }
    if (!maybeMesh.isMesh) return

    if (maybeMesh.geometry) {
      geometries.add(maybeMesh.geometry)
    }

    const matList = Array.isArray(maybeMesh.material)
      ? maybeMesh.material
      : maybeMesh.material
        ? [maybeMesh.material]
        : []

    for (const mat of matList) {
      materials.add(mat)
      const record = mat as unknown as Record<string, unknown>
      for (const texKey of TEXTURE_KEYS) {
        const value = record[texKey]
        if (value && typeof value === 'object' && 'isTexture' in value && (value as Texture).isTexture) {
          textures.add(value as Texture)
        }
      }
    }
  })

  return { geometries, materials, textures }
}

/**
 * Centralized, reference-counted GLB asset manager.
 * - Deduplicates concurrent requests for the same URL.
 * - Clones Object3D hierarchies while sharing geometries, materials, and textures.
 * - Prevents premature disposal when multiple handles or StrictMode mounts share an asset.
 * - Tracks resource ownership across cached entries before invoking `.dispose()`.
 */
export class AssetManager {
  private readonly cache = new Map<string, CacheEntry>()
  private readonly inFlight = new Map<string, Promise<CacheEntry>>()
  private readonly progressListeners = new Map<string, Set<(ratio: number) => void>>()
  private readonly maxRetainedIdle: number
  private readonly dracoDecoderPath: string
  private readonly customLoader?: AssetManagerOptions['loaderFn']
  private loaderBundle: LoaderBundle | null = null

  private usageSeq = 0
  private activeHandles = 0
  private totalLoads = 0
  private cacheHits = 0
  private disposedEntries = 0
  private lastLoadDurationMs: number | null = null
  private readonly loadDurationsMs = new Map<string, number>()

  constructor(options: AssetManagerOptions = {}) {
    this.maxRetainedIdle = options.maxRetainedIdle ?? 6
    this.dracoDecoderPath = options.dracoDecoderPath ?? DEFAULT_DRACO_DECODER_PATH
    this.customLoader = options.loaderFn
  }

  private getLoaderBundle(): LoaderBundle {
    if (!this.loaderBundle) {
      this.loaderBundle = createAssetLoaders(this.dracoDecoderPath)
    }
    return this.loaderBundle
  }

  private async defaultLoad(
    url: string,
    onProgress?: (ratio: number) => void,
  ): Promise<LoadedAssetRecord> {
    const bundle = this.getLoaderBundle()
    const gltf = await loadGlb(bundle.gltfLoader, url, (event) => {
      if (!onProgress) return
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(1, event.loaded / event.total))
      }
    })
    const resources = collectGpuResources(gltf.scene)
    return {
      key: url,
      scene: gltf.scene,
      gltf,
      resources,
    }
  }

  private notifyProgress(key: string, ratio: number): void {
    const listeners = this.progressListeners.get(key)
    if (!listeners) return
    for (const cb of listeners) {
      cb(ratio)
    }
  }

  async acquire(
    url: string,
    options?: { onProgress?: (ratio: number) => void; signal?: AbortSignal },
  ): Promise<AssetHandle> {
    if (options?.signal?.aborted) {
      throw new DOMException('Asset load aborted', 'AbortError')
    }

    const existing = this.cache.get(url)
    if (existing && !existing.disposed) {
      this.cacheHits += 1
      existing.lastUsedSeq = ++this.usageSeq
      options?.onProgress?.(1)
      return this.createHandle(existing)
    }

    if (options?.onProgress) {
      let set = this.progressListeners.get(url)
      if (!set) {
        set = new Set()
        this.progressListeners.set(url, set)
      }
      set.add(options.onProgress)
    }

    let pending = this.inFlight.get(url)
    if (!pending) {
      const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const loader = this.customLoader ?? ((u, cb) => this.defaultLoad(u, cb))
      this.totalLoads += 1

      pending = loader(url, (ratio) => this.notifyProgress(url, ratio))
        .then((record) => {
          const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
          const duration = Math.max(0, endMs - startMs)
          this.lastLoadDurationMs = duration
          this.loadDurationsMs.set(url, duration)

          const entry: CacheEntry = {
            key: url,
            record,
            refCount: 0,
            lastUsedSeq: ++this.usageSeq,
            disposed: false,
          }
          this.cache.set(url, entry)
          return entry
        })
        .finally(() => {
          this.inFlight.delete(url)
          this.progressListeners.delete(url)
        })

      this.inFlight.set(url, pending)
    }

    try {
      const entry = await pending
      if (options?.signal?.aborted) {
        // Still allow LRU eviction if nobody else retained the newly loaded asset
        this.evictIdleIfNeeded()
        throw new DOMException('Asset load aborted', 'AbortError')
      }
      entry.lastUsedSeq = ++this.usageSeq
      return this.createHandle(entry)
    } finally {
      if (options?.onProgress) {
        this.progressListeners.get(url)?.delete(options.onProgress)
      }
    }
  }

  private createHandle(entry: CacheEntry): AssetHandle {
    entry.refCount += 1
    this.activeHandles += 1
    let released = false

    const clonedScene = entry.record.scene.clone(true)
    return {
      key: entry.key,
      scene: clonedScene,
      source: entry.record.scene,
      resources: entry.record.resources,
      release: () => {
        if (released) return
        released = true
        this.activeHandles = Math.max(0, this.activeHandles - 1)
        entry.refCount = Math.max(0, entry.refCount - 1)
        entry.lastUsedSeq = ++this.usageSeq
        this.evictIdleIfNeeded()
      },
    }
  }

  private isResourceStillOwned(
    resource: BufferGeometry | Material | Texture,
    kind: keyof GpuResourceSet,
    excludingKey: string,
  ): boolean {
    for (const [key, entry] of this.cache.entries()) {
      if (key === excludingKey || entry.disposed) continue
      if ((entry.record.resources[kind] as Set<unknown>).has(resource)) {
        return true
      }
    }
    return false
  }

  private disposeEntry(entry: CacheEntry): void {
    if (entry.disposed) return
    if (entry.refCount > 0) return

    entry.disposed = true
    this.cache.delete(entry.key)
    this.disposedEntries += 1

    const { geometries, materials, textures } = entry.record.resources

    for (const geo of geometries) {
      if (!this.isResourceStillOwned(geo, 'geometries', entry.key)) {
        geo.dispose()
      }
    }
    for (const tex of textures) {
      if (!this.isResourceStillOwned(tex, 'textures', entry.key)) {
        tex.dispose()
      }
    }
    for (const mat of materials) {
      if (!this.isResourceStillOwned(mat, 'materials', entry.key)) {
        mat.dispose()
      }
    }
  }

  evictIdleIfNeeded(): void {
    const idleEntries = [...this.cache.values()]
      .filter((entry) => entry.refCount === 0 && !entry.disposed)
      .sort((a, b) => a.lastUsedSeq - b.lastUsedSeq)

    const excess = idleEntries.length - this.maxRetainedIdle
    for (let i = 0; i < excess; i += 1) {
      this.disposeEntry(idleEntries[i])
    }
  }

  /** Dispose all unused (refCount === 0) cached entries immediately. */
  flushUnused(): number {
    const idleEntries = [...this.cache.values()].filter((e) => e.refCount === 0 && !e.disposed)
    for (const entry of idleEntries) {
      this.disposeEntry(entry)
    }
    return idleEntries.length
  }

  /** Force dispose all cached entries and the underlying Draco loader. */
  disposeAll(): void {
    for (const entry of [...this.cache.values()]) {
      entry.refCount = 0
      this.disposeEntry(entry)
    }
    this.loaderBundle?.dispose()
    this.loaderBundle = null
  }

  hasCached(url: string): boolean {
    const entry = this.cache.get(url)
    return Boolean(entry && !entry.disposed)
  }

  getRefCount(url: string): number {
    return this.cache.get(url)?.refCount ?? 0
  }

  getStats(): AssetManagerStats {
    const uniqueGeos = new Set<BufferGeometry>()
    const uniqueMats = new Set<Material>()
    const uniqueTexs = new Set<Texture>()
    for (const entry of this.cache.values()) {
      if (entry.disposed) continue
      for (const g of entry.record.resources.geometries) uniqueGeos.add(g)
      for (const m of entry.record.resources.materials) uniqueMats.add(m)
      for (const t of entry.record.resources.textures) uniqueTexs.add(t)
    }

    return {
      cachedEntries: this.cache.size,
      inFlightLoads: this.inFlight.size,
      activeHandles: this.activeHandles,
      totalLoads: this.totalLoads,
      cacheHits: this.cacheHits,
      disposedEntries: this.disposedEntries,
      ownedGeometries: uniqueGeos.size,
      ownedMaterials: uniqueMats.size,
      ownedTextures: uniqueTexs.size,
      lastLoadDurationMs: this.lastLoadDurationMs,
      loadDurationsMs: Object.fromEntries(this.loadDurationsMs.entries()),
    }
  }
}

export const sharedAssetManager = new AssetManager({
  maxRetainedIdle: 8,
  dracoDecoderPath: DEFAULT_DRACO_DECODER_PATH,
})
