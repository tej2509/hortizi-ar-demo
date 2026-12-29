import { useEffect, useMemo, useRef, useState } from 'react'
import { sharedAssetManager, type AssetHandle, type AssetManager } from '../../assets/assetManager'
import {
  applyComposition,
  createArrangementRig,
  type ArrangementRig,
  type CompositionReport,
} from '../../scene/composition'
import type { PlantAsset, PlanterAsset } from '../../types/catalog'

export interface ArrangementLoadState {
  rig: ArrangementRig
  isLoadingPlant: boolean
  isLoadingPlanter: boolean
  isInitialLoading: boolean
  error: string | null
  report: CompositionReport | null
  activePlantId: string | null
  activePlanterId: string | null
  revision: number
  clearError: () => void
  retry: () => void
}

function enableShadows(root: { traverse: (cb: (obj: unknown) => void) => void }): void {
  root.traverse((obj) => {
    const mesh = obj as { isMesh?: boolean; castShadow?: boolean; receiveShadow?: boolean }
    if (mesh.isMesh) {
      mesh.castShadow = true
      mesh.receiveShadow = true
    }
  })
}

/**
 * Loads and composes independent plant & planter children into an ArrangementRig.
 * - Guards against rapid selection races using monotonically increasing request IDs.
 * - Keeps the previously valid child visible while the replacement loads.
 * - Restores cleanly and surfaces a warning message if replacement loading fails.
 * - Releases AssetHandles safely on replacement and unmount (StrictMode safe).
 */
export function useArrangementLoader(
  plant: PlantAsset,
  planter: PlanterAsset,
  manager: AssetManager = sharedAssetManager,
): ArrangementLoadState {
  const rig = useMemo(() => createArrangementRig('studio_preview'), [])

  const plantHandleRef = useRef<AssetHandle | null>(null)
  const planterHandleRef = useRef<AssetHandle | null>(null)
  const plantMetaRef = useRef<PlantAsset | null>(null)
  const planterMetaRef = useRef<PlanterAsset | null>(null)

  const plantRequestIdRef = useRef(0)
  const planterRequestIdRef = useRef(0)

  const [loadedPlantKey, setLoadedPlantKey] = useState<string | null>(null)
  const [loadedPlanterKey, setLoadedPlanterKey] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<CompositionReport | null>(null)
  const [activePlantId, setActivePlantId] = useState<string | null>(null)
  const [activePlanterId, setActivePlanterId] = useState<string | null>(null)
  const [revision, setRevision] = useState(0)
  const [retryNonce, setRetryNonce] = useState(0)

  const targetPlantKey = `${plant.id}:${retryNonce}`
  const targetPlanterKey = `${planter.id}:${retryNonce}`
  const isLoadingPlant = loadedPlantKey !== targetPlantKey
  const isLoadingPlanter = loadedPlanterKey !== targetPlanterKey

  const commitComposition = () => {
    const plHandle = planterHandleRef.current
    const pHandle = plantHandleRef.current
    const plMeta = planterMetaRef.current
    const pMeta = plantMetaRef.current
    if (!plHandle || !pHandle || !plMeta || !pMeta) return

    const nextReport = applyComposition(rig, plHandle.scene, pHandle.scene, plMeta, pMeta)
    setReport(nextReport)
    setActivePlanterId(plMeta.id)
    setActivePlantId(pMeta.id)
    setRevision((n) => n + 1)
  }

  // Load / replace planter independently
  useEffect(() => {
    const reqId = ++planterRequestIdRef.current
    const controller = new AbortController()
    let cancelled = false

    manager
      .acquire(planter.modelUrl, { signal: controller.signal })
      .then((nextHandle) => {
        if (cancelled || reqId !== planterRequestIdRef.current) {
          nextHandle.release()
          return
        }
        enableShadows(nextHandle.scene)
        const prevHandle = planterHandleRef.current
        planterHandleRef.current = nextHandle
        planterMetaRef.current = planter
        commitComposition()
        prevHandle?.release()
        setError(null)
        setLoadedPlanterKey(targetPlanterKey)
      })
      .catch((err: unknown) => {
        if (cancelled || reqId !== planterRequestIdRef.current) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        const msg = err instanceof Error ? err.message : 'Unknown error'
        setError(`Failed to load planter "${planter.shortName}": ${msg}. Keeping previous model.`)
        setLoadedPlanterKey(targetPlanterKey)
      })

    return () => {
      cancelled = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planter.id, planter.modelUrl, manager, retryNonce, targetPlanterKey])

  // Load / replace plant independently
  useEffect(() => {
    const reqId = ++plantRequestIdRef.current
    const controller = new AbortController()
    let cancelled = false

    manager
      .acquire(plant.modelUrl, { signal: controller.signal })
      .then((nextHandle) => {
        if (cancelled || reqId !== plantRequestIdRef.current) {
          nextHandle.release()
          return
        }
        enableShadows(nextHandle.scene)
        const prevHandle = plantHandleRef.current
        plantHandleRef.current = nextHandle
        plantMetaRef.current = plant
        commitComposition()
        prevHandle?.release()
        setError(null)
        setLoadedPlantKey(targetPlantKey)
      })
      .catch((err: unknown) => {
        if (cancelled || reqId !== plantRequestIdRef.current) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        const msg = err instanceof Error ? err.message : 'Unknown error'
        setError(`Failed to load plant "${plant.name}": ${msg}. Keeping previous model.`)
        setLoadedPlantKey(targetPlantKey)
      })

    return () => {
      cancelled = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plant.id, plant.modelUrl, manager, retryNonce, targetPlantKey])

  // Release handles on unmount (StrictMode safe: remount re-acquires cleanly from cache)
  useEffect(() => {
    return () => {
      plantHandleRef.current?.release()
      plantHandleRef.current = null
      planterHandleRef.current?.release()
      planterHandleRef.current = null
    }
  }, [])

  const isInitialLoading = activePlantId === null || activePlanterId === null

  return {
    rig,
    isLoadingPlant,
    isLoadingPlanter,
    isInitialLoading,
    error,
    report,
    activePlantId,
    activePlanterId,
    revision,
    clearError: () => setError(null),
    retry: () => setRetryNonce((n) => n + 1),
  }
}
