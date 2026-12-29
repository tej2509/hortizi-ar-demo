import { describe, expect, it } from 'vitest'
import { DEFAULT_DRACO_DECODER_PATH, createAssetLoaders } from '../../src/assets/gltfLoader'

describe('GLB / Draco loader infrastructure', () => {
  it('points to self-hosted Draco decoder path by default', () => {
    expect(DEFAULT_DRACO_DECODER_PATH).toBe('/draco/gltf/')
  })

  it('creates a configured GLTFLoader bundle with DRACOLoader attached', () => {
    const bundle = createAssetLoaders()
    expect(bundle.gltfLoader).toBeDefined()
    expect(bundle.dracoLoader).toBeDefined()
    expect(bundle.gltfLoader.dracoLoader).toBe(bundle.dracoLoader)
    expect(() => bundle.dispose()).not.toThrow()
  })
})
