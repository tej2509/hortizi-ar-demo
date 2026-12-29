import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Box3, Vector3, type Group } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { sharedAssetManager, type AssetHandle } from '../../assets/assetManager'
import { applyComposition, createArrangementRig, measureObjectMetrics } from '../../scene/composition'
import type { AssetCatalog, PlantAsset, PlanterAsset } from '../../types/catalog'

export type BenchmarkPreset = 'china_doll_3x' | 'lobby_shrub_3x' | 'mixed_trio'

export interface PerfSnapshot {
  fps: number
  drawCalls: number
  triangles: number
  sceneTriangles: number
  sceneMeshes: number
  geometries: number
  textures: number
  cachedEntries: number
  activeHandles: number
  cacheHits: number
  totalLoads: number
  disposedEntries: number
  lastLoadDurationMs: number | null
}

interface StudioSceneProps {
  rig?: Group
  revision: number
  resetToken: number
  isBenchmark: boolean
  benchmarkPreset: BenchmarkPreset
  catalog: AssetCatalog
  onPerfUpdate?: (snapshot: PerfSnapshot) => void
}

function StudioLights() {
  return (
    <>
      <hemisphereLight args={['#f5f7f2', '#9c9282', 0.95]} />
      <directionalLight
        position={[3.2, 5.4, 3.8]}
        intensity={1.65}
        color="#fffaf0"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-2.8}
        shadow-camera-right={2.8}
        shadow-camera-top={3.2}
        shadow-camera-bottom={-1.8}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[-3.2, 2.6, -2.8]} intensity={0.65} color="#dce8f2" />
      <Environment resolution={256} frames={1} environmentIntensity={0.65}>
        <Lightformer
          form="rect"
          intensity={1.6}
          position={[0, 6, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[8, 6, 1]}
          color="#fffcf5"
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          position={[5, 2.5, 4]}
          rotation={[0, -Math.PI / 3, 0]}
          scale={[4, 4, 1]}
          color="#ffffff"
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          position={[-5, 2.5, -3]}
          rotation={[0, Math.PI / 1.4, 0]}
          scale={[5, 4, 1]}
          color="#d9e5f0"
        />
        <Lightformer
          form="ring"
          intensity={0.5}
          position={[0, -2, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={8}
          color="#cbc3b4"
        />
      </Environment>
    </>
  )
}

function BenchmarkInstances({
  catalog,
  preset,
  onReady,
}: {
  catalog: AssetCatalog
  preset: BenchmarkPreset
  onReady: (group: Group) => void
}) {
  const containerRef = useRef<Group>(null)
  const onReadyRef = useRef(onReady)
  useEffect(() => {
    onReadyRef.current = onReady
  }, [onReady])

  const [readyKey, setReadyKey] = useState(0)

  const slots = useMemo((): Array<{ plant: PlantAsset; planter: PlanterAsset; x: number; z: number; rotY: number }> => {
    const byPlant = (id: string) => catalog.plants.find((p) => p.id === id) ?? catalog.plants[0]
    const byPlanter = (id: string) => catalog.planters.find((pl) => pl.id === id) ?? catalog.planters[0]

    if (preset === 'china_doll_3x') {
      const p = byPlant('china_doll')
      const pl = byPlanter('harlequin_ceramic_40')
      return [
        { plant: p, planter: pl, x: -0.85, z: 0, rotY: 0 },
        { plant: p, planter: pl, x: 0, z: -0.25, rotY: 1.1 },
        { plant: p, planter: pl, x: 0.85, z: 0, rotY: 2.3 },
      ]
    }
    if (preset === 'lobby_shrub_3x') {
      const p = byPlant('lobby_shrub')
      const pl = byPlanter('espresso_square_60')
      return [
        { plant: p, planter: pl, x: -1.05, z: 0, rotY: 0 },
        { plant: p, planter: pl, x: 0, z: -0.35, rotY: 0.8 },
        { plant: p, planter: pl, x: 1.05, z: 0, rotY: 1.9 },
      ]
    }
    return [
      { plant: byPlant('china_doll'), planter: byPlanter('harlequin_ceramic_40'), x: -0.95, z: 0.05, rotY: 0.2 },
      { plant: byPlant('lobby_shrub'), planter: byPlanter('espresso_square_60'), x: 0, z: -0.3, rotY: 0.6 },
      { plant: byPlant('areca_palm'), planter: byPlanter('dark_ribbed_ceramic_21'), x: 0.95, z: 0.1, rotY: -0.4 },
    ]
  }, [catalog, preset])

  useEffect(() => {
    const group = containerRef.current
    if (!group) return

    let cancelled = false
    const acquired: AssetHandle[] = []

    Promise.all(
      [...slots].map(async (slot, idx) => {
        const { plant, planter, x, z, rotY } = slot
        const [pHandle, plHandle] = await Promise.all([
          sharedAssetManager.acquire(plant.modelUrl),
          sharedAssetManager.acquire(planter.modelUrl),
        ])
        if (cancelled) {
          pHandle.release()
          plHandle.release()
          return null
        }
        acquired.push(pHandle, plHandle)
        const rig = createArrangementRig(`bench_${idx}`)
        applyComposition(rig, plHandle.scene, pHandle.scene, planter, plant)
        rig.arrangementGroup.position.set(x, 0, z)
        rig.arrangementGroup.rotation.y = rotY
        rig.arrangementGroup.traverse((obj) => {
          const m = obj as { isMesh?: boolean; castShadow?: boolean; receiveShadow?: boolean }
          if (m.isMesh) {
            m.castShadow = true
            m.receiveShadow = true
          }
        })
        return rig.arrangementGroup
      }),
    ).then((built) => {
      if (cancelled || !containerRef.current) return
      while (containerRef.current.children.length > 0) {
        containerRef.current.remove(containerRef.current.children[0])
      }
      for (const item of built) {
        if (item) containerRef.current.add(item)
      }
      setReadyKey((k) => k + 1)
      onReadyRef.current(containerRef.current)
    })

    return () => {
      cancelled = true
      for (const handle of acquired) handle.release()
    }
  }, [slots])

  return (
    <>
      <group ref={containerRef} />
      <ContactShadows
        key={`bench-shadow-${readyKey}`}
        position={[0, 0.002, 0]}
        opacity={0.36}
        scale={5}
        blur={2}
        far={2.8}
        resolution={512}
        color="#17241c"
        frames={1}
      />
    </>
  )
}

export function StudioScene({
  rig,
  revision,
  resetToken,
  isBenchmark,
  benchmarkPreset,
  catalog,
  onPerfUpdate,
}: StudioSceneProps) {
  const { gl } = useThree()
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const hasFramedRef = useRef(false)
  const lastResetTokenRef = useRef(resetToken)
  const lastModeRef = useRef(isBenchmark)

  const frameCountRef = useRef(0)
  const lastSampleTimeRef = useRef<number | null>(null)
  const benchGroupRef = useRef<Group | null>(null)

  const frameTargetObject = (targetObj: Group | undefined) => {
    const controls = controlsRef.current
    if (!targetObj || !controls) return
    const box = new Box3().setFromObject(targetObj)
    if (box.isEmpty()) return

    const center = new Vector3()
    const size = new Vector3()
    box.getCenter(center)
    box.getSize(size)

    const cam = controls.object
    const maxDim = Math.max(size.x, size.y, size.z, 0.4)
    const fovRad = ((cam as { fov?: number }).fov ?? 40) * (Math.PI / 180)
    const dist = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.48

    controls.target.copy(center)
    cam.position.set(center.x + dist * 0.52, center.y + dist * 0.3, center.z + dist * 0.92)
    if ('near' in cam && 'far' in cam && 'updateProjectionMatrix' in cam) {
      const pCam = cam as { near: number; far: number; updateProjectionMatrix: () => void }
      pCam.near = Math.max(0.05, dist * 0.02)
      pCam.far = Math.max(40, dist * 20)
      pCam.updateProjectionMatrix()
    }
    controls.update()
    hasFramedRef.current = true
  }

  // Frame ONLY on initial ready, explicit reset, or switching studio <-> benchmark mode
  useEffect(() => {
    const modeChanged = lastModeRef.current !== isBenchmark
    const resetRequested = lastResetTokenRef.current !== resetToken
    if (modeChanged) {
      hasFramedRef.current = false
      lastModeRef.current = isBenchmark
    }
    if (resetRequested) {
      lastResetTokenRef.current = resetToken
    }

    if (!hasFramedRef.current || resetRequested) {
      const target = isBenchmark ? benchGroupRef.current ?? undefined : rig
      if (target && target.children.length > 0 && revision >= 0) {
        frameTargetObject(target)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision, resetToken, isBenchmark, rig])

  // Expose live FPS + WebGL + cache metrics at ~2 Hz without causing unnecessary 60 Hz React renders
  useFrame(() => {
    if (!onPerfUpdate) return
    frameCountRef.current += 1
    const now = performance.now()
    if (lastSampleTimeRef.current === null) {
      lastSampleTimeRef.current = now
      return
    }
    const elapsed = now - lastSampleTimeRef.current
    if (elapsed >= 500) {
      const fps = Math.round((frameCountRef.current * 1000) / elapsed)
      frameCountRef.current = 0
      lastSampleTimeRef.current = now
      const stats = sharedAssetManager.getStats()
      const activeRoot = isBenchmark ? benchGroupRef.current : rig
      const sceneMetrics = activeRoot
        ? measureObjectMetrics(activeRoot)
        : { triangles: 0, meshes: 0, drawCalls: 0, materials: 0, textures: 0 }
      onPerfUpdate({
        fps,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        sceneTriangles: sceneMetrics.triangles,
        sceneMeshes: sceneMetrics.meshes,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        cachedEntries: stats.cachedEntries,
        activeHandles: stats.activeHandles,
        cacheHits: stats.cacheHits,
        totalLoads: stats.totalLoads,
        disposedEntries: stats.disposedEntries,
        lastLoadDurationMs: stats.lastLoadDurationMs,
      })
    }
  })

  return (
    <>
      <StudioLights />

      {/* Subtle studio floor & reference grid (meters) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <circleGeometry args={[5.5, 64]} />
        <meshStandardMaterial color="#ece8df" roughness={0.94} metalness={0.0} />
      </mesh>
      <gridHelper args={[6, 24, '#cbc4b5', '#ded8cb']} position={[0, -0.001, 0]} />

      {isBenchmark ? (
        <BenchmarkInstances
          catalog={catalog}
          preset={benchmarkPreset}
          onReady={(grp) => {
            benchGroupRef.current = grp
            frameTargetObject(grp)
          }}
        />
      ) : (
        rig && (
          <>
            <primitive object={rig} />
            <ContactShadows
              key={`studio-shadow-${revision}`}
              position={[0, 0.002, 0]}
              opacity={0.38}
              scale={3.6}
              blur={2.1}
              far={2.6}
              resolution={512}
              color="#17241c"
              frames={1}
            />
          </>
        )
      )}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={0.35}
        maxDistance={9}
        maxPolarAngle={Math.PI * 0.495}
      />
    </>
  )
}
