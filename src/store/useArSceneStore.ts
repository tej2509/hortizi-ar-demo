import { create } from 'zustand'
import { DEFAULT_STALE_HIT_MS, isHitPoseFresh } from '../ar/placement/hitTestMath'
import type { PreparedArrangement } from './usePreparedStore'

export type ArAnchorStatus = 'pending' | 'anchored' | 'world_fallback'

/**
 * Explicit AR interaction mode separating preparation, placement, selection, and relocation.
 */
export type ArInteractionMode = 'SCANNING' | 'PLACE_READY' | 'SELECTED' | 'REPOSITIONING'

export interface PlacedArrangement {
  readonly id: string
  /** Links strictly 1:1 to a PreparedArrangement entry from the session snapshot. */
  readonly preparedId: string
  readonly label: string
  readonly plantId: string
  readonly planterId: string
  /** World-space position in meters. */
  readonly position: readonly [number, number, number]
  /** World-up Y-axis rotation in radians. */
  readonly yawRad: number
  /** Locked to 1.0 (real-world metric scale) in standard AR mode. */
  readonly scale: 1
  /** When true, blocks move, rotate, remove, and Clear Unlocked at the store layer. */
  readonly locked: boolean
  readonly anchorStatus: ArAnchorStatus
  /** Incremented whenever a reposition is confirmed so the anchor refreshes cleanly. */
  readonly poseVersion: number
  readonly createdAt: number
}

export interface PlaceAuthorizationInput {
  position: [number, number, number]
  yawRad: number
  hitTimestampMs: number | null
  nowMs?: number
  maxAgeMs?: number
  debounceMs?: number
}

interface ArSceneState {
  preparedSnapshot: PreparedArrangement[]
  activePreparedId: string | null
  items: PlacedArrangement[]
  selectedId: string | null
  interactionMode: ArInteractionMode
  lastPlacementTimeMs: number | null

  initSession: (snapshot: PreparedArrangement[]) => void
  selectPrepared: (preparedId: string) => void
  setHitAvailability: (hasValidHit: boolean) => void
  authorizeAndPlace: (input: PlaceAuthorizationInput) => PlacedArrangement | null
  selectPlaced: (id: string | null) => void
  startReposition: (id: string) => boolean
  confirmReposition: (input: {
    id: string
    position: [number, number, number]
    hitTimestampMs: number | null
    nowMs?: number
    maxAgeMs?: number
  }) => boolean
  cancelReposition: () => void
  rotateObjectByDeg: (id: string, deltaDeg: number) => boolean
  setObjectRotationDeg: (id: string, deg: number) => boolean
  resetObjectRotation: (id: string) => boolean
  setObjectLocked: (id: string, locked: boolean) => boolean
  toggleObjectLock: (id: string) => boolean
  setAnchorStatus: (id: string, status: ArAnchorStatus) => void
  removeArrangement: (id: string) => boolean
  clearUnlocked: () => number
  clearSession: () => void
}

const DEFAULT_PLACE_DEBOUNCE_MS = 350

let nextSequence = 1

function generateArrangementId(): string {
  const seq = nextSequence++
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `arr_${seq}_${crypto.randomUUID().slice(0, 8)}`
  }
  return `arr_${seq}_${Date.now().toString(36)}`
}

export function resetArrangementSequenceForTests(): void {
  nextSequence = 1
}

export function normalizeYawDeg(deg: number): number {
  const wrapped = ((deg % 360) + 360) % 360
  return wrapped > 180 ? wrapped - 360 : wrapped
}

export function yawRadToDeg(rad: number): number {
  return Math.round(normalizeYawDeg((rad * 180) / Math.PI))
}

/**
 * AR scene registry (Phases 5–6E).
 * Enforces strict separation between:
 *  - Prepared arrangements (session snapshot configured before AR)
 *  - Placed AR objects (at most 1 placed instance per preparedId)
 *  - Explicit placement authorization (NEVER triggered by swipe/scroll/select)
 *  - Safe repositioning (Cancel preserves original pose; Confirm preserves rotation & scale)
 *  - Explicit Y-axis rotation (preserves position, scale 1:1, and plant-planter alignment)
 *  - Store-level object locking (locked objects cannot move, rotate, remove, or bulk-clear)
 */
export const useArSceneStore = create<ArSceneState>((set, get) => ({
  preparedSnapshot: [],
  activePreparedId: null,
  items: [],
  selectedId: null,
  interactionMode: 'SCANNING',
  lastPlacementTimeMs: null,

  initSession: (snapshot) => {
    const cloned = snapshot.map((item) => ({ ...item }))
    set({
      preparedSnapshot: cloned,
      activePreparedId: cloned[0]?.id ?? null,
      items: [],
      selectedId: null,
      interactionMode: 'SCANNING',
      lastPlacementTimeMs: null,
    })
  },

  selectPrepared: (preparedId) => {
    const state = get()
    const target = state.preparedSnapshot.find((p) => p.id === preparedId)
    if (!target) return

    // If this prepared instance is already placed, switch to selecting that object (NEVER duplicate!)
    const existing = state.items.find((item) => item.preparedId === preparedId)
    if (existing) {
      set({
        activePreparedId: preparedId,
        selectedId: existing.id,
        interactionMode: 'SELECTED',
      })
      return
    }

    // Selecting an unplaced arrangement NEVER triggers placement
    set({
      activePreparedId: preparedId,
      selectedId: null,
      interactionMode: 'SCANNING',
    })
  },

  setHitAvailability: (hasValidHit) => {
    const state = get()
    if (state.interactionMode === 'SCANNING' && hasValidHit && state.activePreparedId) {
      const alreadyPlaced = state.items.some((i) => i.preparedId === state.activePreparedId)
      if (!alreadyPlaced) {
        set({ interactionMode: 'PLACE_READY' })
      }
    } else if (state.interactionMode === 'PLACE_READY' && !hasValidHit) {
      set({ interactionMode: 'SCANNING' })
    }
  },

  authorizeAndPlace: (input) => {
    const state = get()
    const now = input.nowMs ?? Date.now()
    const maxAge = input.maxAgeMs ?? DEFAULT_STALE_HIT_MS
    const debounce = input.debounceMs ?? DEFAULT_PLACE_DEBOUNCE_MS

    if (!state.activePreparedId) return null
    if (state.interactionMode !== 'PLACE_READY' && state.interactionMode !== 'SCANNING') {
      return null
    }

    // Prevent rapid double-tap / overlapping input duplicate placements
    if (state.lastPlacementTimeMs !== null && now - state.lastPlacementTimeMs < debounce) {
      return null
    }

    // Validate hit-test freshness
    if (!isHitPoseFresh(input.hitTimestampMs, now, maxAge)) {
      return null
    }

    const prepared = state.preparedSnapshot.find((p) => p.id === state.activePreparedId)
    if (!prepared) return null

    // Enforce strict 1:1 guard: each prepared entry may be placed only once
    if (state.items.some((item) => item.preparedId === prepared.id)) {
      return null
    }

    const indexInSnapshot = state.preparedSnapshot.findIndex((p) => p.id === prepared.id)
    const item: PlacedArrangement = {
      id: generateArrangementId(),
      preparedId: prepared.id,
      label: `#${indexInSnapshot + 1}`,
      plantId: prepared.plantId,
      planterId: prepared.planterId,
      position: [input.position[0], input.position[1], input.position[2]],
      yawRad: input.yawRad,
      scale: 1,
      locked: false,
      anchorStatus: 'pending',
      poseVersion: 1,
      createdAt: now,
    }

    // Do NOT auto-jump activePreparedId to avoid accidental chained placements
    set({
      items: [...state.items, item],
      selectedId: item.id,
      interactionMode: 'SELECTED',
      lastPlacementTimeMs: now,
    })
    return item
  },

  selectPlaced: (id) => {
    const state = get()
    // Do not interrupt active repositioning via stray taps
    if (state.interactionMode === 'REPOSITIONING') return
    if (!id) {
      set({ selectedId: null, interactionMode: 'SCANNING' })
      return
    }
    const existing = state.items.find((i) => i.id === id)
    if (!existing) return
    // Locked objects remain selectable so users can inspect or unlock them
    set({
      selectedId: existing.id,
      activePreparedId: existing.preparedId,
      interactionMode: 'SELECTED',
    })
  },

  startReposition: (id) => {
    const state = get()
    const existing = state.items.find((i) => i.id === id)
    if (!existing || existing.locked) return false
    set({
      selectedId: existing.id,
      activePreparedId: existing.preparedId,
      interactionMode: 'REPOSITIONING',
    })
    return true
  },

  confirmReposition: ({ id, position, hitTimestampMs, nowMs, maxAgeMs }) => {
    const state = get()
    if (state.interactionMode !== 'REPOSITIONING') return false
    const existing = state.items.find((i) => i.id === id)
    if (!existing || existing.locked) return false

    const now = nowMs ?? Date.now()
    if (!isHitPoseFresh(hitTimestampMs, now, maxAgeMs ?? DEFAULT_STALE_HIT_MS)) {
      return false
    }

    // Update ONLY position & poseVersion; preserve id, preparedId, plantId, planterId, yawRad, scale: 1, locked
    set({
      items: state.items.map((item) =>
        item.id === id
          ? {
              ...item,
              position: [position[0], position[1], position[2]],
              anchorStatus: 'pending',
              poseVersion: item.poseVersion + 1,
            }
          : item,
      ),
      interactionMode: 'SELECTED',
      selectedId: id,
    })
    return true
  },

  cancelReposition: () => {
    const state = get()
    if (state.interactionMode !== 'REPOSITIONING') return
    set({ interactionMode: state.selectedId ? 'SELECTED' : 'SCANNING' })
  },

  rotateObjectByDeg: (id, deltaDeg) => {
    const state = get()
    const existing = state.items.find((i) => i.id === id)
    if (!existing || existing.locked) return false
    const nextRad = existing.yawRad + (deltaDeg * Math.PI) / 180
    set({
      items: state.items.map((item) => (item.id === id ? { ...item, yawRad: nextRad } : item)),
    })
    return true
  },

  setObjectRotationDeg: (id, deg) => {
    const state = get()
    const existing = state.items.find((i) => i.id === id)
    if (!existing || existing.locked) return false
    const nextRad = (normalizeYawDeg(deg) * Math.PI) / 180
    set({
      items: state.items.map((item) => (item.id === id ? { ...item, yawRad: nextRad } : item)),
    })
    return true
  },

  resetObjectRotation: (id) => {
    const state = get()
    const existing = state.items.find((i) => i.id === id)
    if (!existing || existing.locked) return false
    set({
      items: state.items.map((item) => (item.id === id ? { ...item, yawRad: 0 } : item)),
    })
    return true
  },

  setObjectLocked: (id, locked) => {
    const state = get()
    const existing = state.items.find((i) => i.id === id)
    if (!existing) return false
    if (existing.locked === locked) return true
    set({
      items: state.items.map((item) => (item.id === id ? { ...item, locked } : item)),
      // Exit repositioning if an object is locked externally
      interactionMode:
        locked && state.selectedId === id && state.interactionMode === 'REPOSITIONING'
          ? 'SELECTED'
          : state.interactionMode,
    })
    return true
  },

  toggleObjectLock: (id) => {
    const existing = get().items.find((i) => i.id === id)
    if (!existing) return false
    return get().setObjectLocked(id, !existing.locked)
  },

  setAnchorStatus: (id, anchorStatus) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, anchorStatus } : item)),
    })),

  removeArrangement: (id) => {
    const state = get()
    const target = state.items.find((i) => i.id === id)
    if (!target || target.locked) return false

    const nextItems = state.items.filter((i) => i.id !== id)
    set({
      items: nextItems,
      selectedId: state.selectedId === id ? null : state.selectedId,
      activePreparedId: target.preparedId,
      interactionMode:
        state.selectedId === id || state.interactionMode === 'REPOSITIONING'
          ? 'SCANNING'
          : state.interactionMode,
    })
    return true
  },

  clearUnlocked: () => {
    const state = get()
    const kept = state.items.filter((i) => i.locked)
    const removedCount = state.items.length - kept.length
    if (removedCount === 0) return 0

    const selectedStillPresent = state.selectedId
      ? kept.some((i) => i.id === state.selectedId)
      : false

    set({
      items: kept,
      selectedId: selectedStillPresent ? state.selectedId : null,
      interactionMode: selectedStillPresent ? 'SELECTED' : 'SCANNING',
    })
    return removedCount
  },

  // Always cleans up entire transient scene on session exit (independent of lock flags)
  clearSession: () =>
    set({
      preparedSnapshot: [],
      activePreparedId: null,
      items: [],
      selectedId: null,
      interactionMode: 'SCANNING',
      lastPlacementTimeMs: null,
    }),
}))
