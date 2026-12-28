import { create } from 'zustand'

export type ArAnchorStatus = 'pending' | 'anchored' | 'world_fallback'
export type ArInteractionMode = 'scan_place' | 'select'

export interface PlacedArrangement {
  readonly id: string
  readonly label: string
  readonly plantId: string
  readonly planterId: string
  /** World-space position in meters (immutable relative to other placed items). */
  readonly position: readonly [number, number, number]
  /** World-space upright orientation quaternion [x, y, z, w]. */
  readonly quaternion: readonly [number, number, number, number]
  /** Locked to 1.0 (real-world metric scale) in standard AR mode. */
  readonly scale: 1
  readonly anchorStatus: ArAnchorStatus
  readonly createdAt: number
}

export interface AddArrangementInput {
  plantId: string
  planterId: string
  label?: string
  position: [number, number, number]
  quaternion: [number, number, number, number]
}

interface ArSceneState {
  items: PlacedArrangement[]
  selectedId: string | null
  interactionMode: ArInteractionMode
  addArrangement: (input: AddArrangementInput) => PlacedArrangement
  selectArrangement: (id: string | null) => void
  setAnchorStatus: (id: string, status: ArAnchorStatus) => void
  removeArrangement: (id: string) => void
  clearAll: () => void
  setInteractionMode: (mode: ArInteractionMode) => void
}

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

/**
 * Multi-object AR scene registry.
 * Enforces unique identities, independent poses, metric 1:1 scale,
 * and isolated mutation semantics so adding or removing one item never disturbs others.
 */
export const useArSceneStore = create<ArSceneState>((set) => ({
  items: [],
  selectedId: null,
  interactionMode: 'scan_place',

  addArrangement: (input) => {
    const seq = nextSequence
    const item: PlacedArrangement = {
      id: generateArrangementId(),
      label: input.label ?? `#${seq}`,
      plantId: input.plantId,
      planterId: input.planterId,
      position: [input.position[0], input.position[1], input.position[2]],
      quaternion: [
        input.quaternion[0],
        input.quaternion[1],
        input.quaternion[2],
        input.quaternion[3],
      ],
      scale: 1,
      anchorStatus: 'pending',
      createdAt: Date.now(),
    }
    set((state) => ({
      items: [...state.items, item],
      selectedId: item.id,
    }))
    return item
  },

  selectArrangement: (selectedId) =>
    set((state) => ({
      selectedId:
        selectedId && state.items.some((item) => item.id === selectedId) ? selectedId : null,
    })),

  setAnchorStatus: (id, anchorStatus) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, anchorStatus } : item)),
    })),

  removeArrangement: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    })),

  clearAll: () => set({ items: [], selectedId: null, interactionMode: 'scan_place' }),

  setInteractionMode: (interactionMode) => set({ interactionMode }),
}))
