import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

export const DEFAULT_DRACO_DECODER_PATH = '/draco/gltf/'

export interface LoaderBundle {
  gltfLoader: GLTFLoader
  dracoLoader: DRACOLoader
  dispose: () => void
}

/**
 * Creates a GLTFLoader configured with a self-hosted DRACOLoader.
 * Phase 1 uses this for GLB loading infrastructure and automated validation.
 * Reference-counted caching and scene composition will be added in Phase 2.
 */
export function createAssetLoaders(decoderPath: string = DEFAULT_DRACO_DECODER_PATH): LoaderBundle {
  const dracoLoader = new DRACOLoader()
  dracoLoader.setDecoderPath(decoderPath)

  const gltfLoader = new GLTFLoader()
  gltfLoader.setDRACOLoader(dracoLoader)

  return {
    gltfLoader,
    dracoLoader,
    dispose: () => {
      dracoLoader.dispose()
    },
  }
}

export function loadGlb(
  gltfLoader: GLTFLoader,
  url: string,
  onProgress?: (event: ProgressEvent<EventTarget>) => void,
): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    gltfLoader.load(url, resolve, onProgress, reject)
  })
}
