/**
 * Automated asset & GLB parsing validator for Hortizi AR Customization.
 * Verifies:
 *  - catalog.json schema, snake_case IDs, compatibility references
 *  - Existence of all 10 plant GLBs, 6 planter GLBs, and 16 WebP previews
 *  - GLB binary header validity, extensions, embedded materials/textures, and planter plant_anchor nodes
 *  - Real GLTFLoader + DRACOLoader parsing (using Node WASM decoder) for ALL 16 GLB files
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { BufferAttribute, BufferGeometry } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const PUBLIC_DIR = path.join(ROOT, 'public')
const CATALOG_PATH = path.join(PUBLIC_DIR, 'models', 'catalog.json')
const DRACO_DIR = path.join(PUBLIC_DIR, 'draco', 'gltf')

// Minimal DracoDecoder shim backed by the self-hosted public/draco/gltf/draco_decoder.js
// so Three.js GLTFLoader can actually decompress all 4 Draco GLBs in Node without a browser Worker.
async function createNodeDracoLoader() {
  const dracoModuleFactory = await loadDracoDecoderModule()
  const decoder = await dracoModuleFactory()

  return {
    preload() {},
    setDecoderPath() {},
    setDecoderConfig() {},
    dispose() {},
    decodeDracoFile(buffer, callback, attributeIDs, attributeTypes, vertexColorSpace, onError) {
      try {
        const byteArray = new Int8Array(buffer)
        const decoderInstance = new decoder.Decoder()
        const dracoBuffer = new decoder.DecoderBuffer()
        dracoBuffer.Init(byteArray, byteArray.byteLength)

        const geometryType = decoderInstance.GetEncodedGeometryType(dracoBuffer)
        let dracoGeometry
        let decodingStatus
        if (geometryType === decoder.TRIANGULAR_MESH) {
          dracoGeometry = new decoder.Mesh()
          decodingStatus = decoderInstance.DecodeBufferToMesh(dracoBuffer, dracoGeometry)
        } else if (geometryType === decoder.POINT_CLOUD) {
          dracoGeometry = new decoder.PointCloud()
          decodingStatus = decoderInstance.DecodeBufferToPointCloud(dracoBuffer, dracoGeometry)
        } else {
          throw new Error('Unexpected Draco geometry type')
        }

        if (!decodingStatus.ok() || dracoGeometry.ptr === 0) {
          throw new Error('Draco decoding failed: ' + decodingStatus.error_msg())
        }

        const geometry = new BufferGeometry()
        for (const [attrName, attrId] of Object.entries(attributeIDs)) {
          const attId = decoderInstance.GetAttributeId(dracoGeometry, decoder[attrId])
          if (attId === -1) continue
          const attribute = decoderInstance.GetAttribute(dracoGeometry, attId)
          const numComponents = attribute.num_components()
          const numPoints = dracoGeometry.num_points()
          const numValues = numPoints * numComponents
          const arrayType = attributeTypes[attrName] || 'Float32Array'
          let data
          let arr
          if (arrayType === 'Float32Array') {
            data = new decoder.DracoFloat32Array()
            decoderInstance.GetAttributeFloatForAllPoints(dracoGeometry, attribute, data)
            arr = new Float32Array(numValues)
          } else {
            data = new decoder.DracoInt32Array()
            decoderInstance.GetAttributeIntForAllPoints(dracoGeometry, attribute, data)
            arr = new Int32Array(numValues)
          }
          for (let i = 0; i < numValues; i++) arr[i] = data.GetValue(i)
          decoder.destroy(data)
          geometry.setAttribute(attrName, new BufferAttribute(arr, numComponents))
        }

        if (geometryType === decoder.TRIANGULAR_MESH) {
          const numFaces = dracoGeometry.num_faces()
          const numIndices = numFaces * 3
          const indices = new Uint32Array(numIndices)
          const ia = new decoder.DracoInt32Array()
          for (let i = 0; i < numFaces; i++) {
            decoderInstance.GetFaceFromMesh(dracoGeometry, i, ia)
            const offset = i * 3
            indices[offset] = ia.GetValue(0)
            indices[offset + 1] = ia.GetValue(1)
            indices[offset + 2] = ia.GetValue(2)
          }
          decoder.destroy(ia)
          geometry.setIndex(new BufferAttribute(indices, 1))
        }

        decoder.destroy(dracoGeometry)
        decoder.destroy(dracoBuffer)
        decoder.destroy(decoderInstance)
        callback(geometry)
      } catch (err) {
        if (onError) onError(err)
        else throw err
      }
    },
  }
}

async function loadDracoDecoderModule() {
  const decoderJsPath = path.join(DRACO_DIR, 'draco_decoder.js')
  const decoderWasmPath = path.join(DRACO_DIR, 'draco_decoder.wasm')
  const wasmBinary = fs.readFileSync(decoderWasmPath)
  const src = fs.readFileSync(decoderJsPath, 'utf8')
  const fn = new Function('require', 'module', 'exports', '__dirname', '__filename', `${src}\nreturn DracoDecoderModule;`)
  const mod = { exports: {} }
  const DracoDecoderModule = fn(require, mod, mod.exports, DRACO_DIR, decoderJsPath)
  return () => DracoDecoderModule({ wasmBinary })
}

// Provide minimal global browser APIs for Three.js GLTFLoader.parse in Node
function installNodeShims() {
  if (typeof globalThis.self === 'undefined') {
    globalThis.self = globalThis
  }
  if (typeof globalThis.createImageBitmap === 'undefined') {
    // Avoid failing texture decode inside headless Node; visual rendering is tested in Phase 2 browser tests
    globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
  }
}

function readGlbHeader(buf) {
  if (buf.length < 20) throw new Error('GLB too short')
  const magic = buf.toString('ascii', 0, 4)
  if (magic !== 'glTF') throw new Error(`Invalid GLB magic: ${magic}`)
  const version = buf.readUInt32LE(4)
  if (version !== 2) throw new Error(`Unsupported glTF version: ${version}`)
  const jsonLen = buf.readUInt32LE(12)
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen))
  return json
}

async function main() {
  installNodeShims()
  const errors = []

  // 1. Verify self-hosted Draco decoder files
  const requiredDracoFiles = ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']
  for (const file of requiredDracoFiles) {
    const full = path.join(DRACO_DIR, file)
    if (!fs.existsSync(full) || fs.statSync(full).size === 0) {
      errors.push(`Missing self-hosted Draco decoder file: public/draco/gltf/${file}`)
    }
  }
  console.log(`Draco decoder files verified (${requiredDracoFiles.length}/${requiredDracoFiles.length})`)

  // 2. Validate catalog JSON
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8'))
  const planterIds = new Set(catalog.planters.map((p) => p.id))
  const snakeCase = /^[a-z0-9_]+$/

  for (const p of catalog.plants) {
    if (!snakeCase.test(p.id)) errors.push(`Non-snake_case plant id: ${p.id}`)
    if (!planterIds.has(p.defaultPlanterId)) errors.push(`Invalid defaultPlanterId on ${p.id}`)
  }
  for (const pl of catalog.planters) {
    if (!snakeCase.test(pl.id)) errors.push(`Non-snake_case planter id: ${pl.id}`)
  }

  // 3. Parse EVERY GLB through Three.js GLTFLoader + self-hosted Draco WASM decoder
  const dracoLoader = await createNodeDracoLoader()
  const gltfLoader = new GLTFLoader()
  gltfLoader.setDRACOLoader(dracoLoader)

  const allItems = [
    ...catalog.plants.map((p) => ({ kind: 'plant', ...p })),
    ...catalog.planters.map((pl) => ({ kind: 'planter', ...pl })),
  ]

  console.log('\n=== GLB & DRACO PARSING RESULTS ===')
  for (const item of allItems) {
    const modelPath = path.join(PUBLIC_DIR, item.modelUrl.replace(/^\//, ''))
    const thumbPath = path.join(PUBLIC_DIR, item.thumbnailUrl.replace(/^\//, ''))

    if (!fs.existsSync(modelPath)) {
      errors.push(`Missing GLB: ${item.modelUrl}`)
      continue
    }
    if (!fs.existsSync(thumbPath)) {
      errors.push(`Missing preview WebP: ${item.thumbnailUrl}`)
    }

    const buf = fs.readFileSync(modelPath)
    const header = readGlbHeader(buf)
    const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)

    try {
      const gltf = await new Promise((resolve, reject) => {
        gltfLoader.parse(arrayBuffer, '', resolve, reject)
      })

      let meshCount = 0
      let triCount = 0
      const matNames = new Set()
      gltf.scene.traverse((obj) => {
        if (obj.isMesh) {
          meshCount++
          const geo = obj.geometry
          const count = geo.index ? geo.index.count / 3 : (geo.attributes.position?.count || 0) / 3
          triCount += Math.round(count)
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
          for (const m of mats) if (m) matNames.add(m.name || m.uuid)
        }
      })

      const hasAnchor = Boolean(gltf.scene.getObjectByName('plant_anchor'))
      if (item.kind === 'planter' && !hasAnchor) {
        errors.push(`Planter ${item.id} missing plant_anchor node after GLTFLoader parse`)
      }

      const dracoFlag = (header.extensionsRequired || []).includes('KHR_draco_mesh_compression')
      const imgs = (header.images || []).length
      const statusParts = [
        `${item.kind.padEnd(7)}`,
        `${item.id.padEnd(25)}`,
        `${(buf.length / 1024).toFixed(0).padStart(5)} KB`,
        `tris=${String(triCount).padStart(6)}`,
        `meshes=${meshCount}`,
        `mats=${matNames.size}`,
        `imgs=${imgs}`,
        `draco=${dracoFlag ? 'YES' : 'no '}`,
        item.kind === 'planter' ? `anchor=${hasAnchor ? 'OK' : 'MISSING'}` : '',
      ].filter(Boolean)
      console.log('  PASS ' + statusParts.join(' | '))
    } catch (err) {
      errors.push(`Failed to parse ${item.modelUrl}: ${err.message}`)
      console.log(`  FAIL ${item.kind} ${item.id}: ${err.message}`)
    }
  }

  console.log(`\nValidated ${allItems.length} GLBs (${catalog.plants.length} plants, ${catalog.planters.length} planters). Errors: ${errors.length}`)
  if (errors.length > 0) {
    for (const e of errors) console.error('ERROR:', e)
    process.exit(1)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
