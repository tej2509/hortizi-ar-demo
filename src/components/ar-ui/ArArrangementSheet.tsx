import type { PlacedArrangement } from '../../store/useArSceneStore'
import type { PreparedArrangement } from '../../store/usePreparedStore'
import type { AssetCatalog } from '../../types/catalog'
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, LockIcon } from '../ui/Icons'
import { LiquidGlassSurface } from './LiquidGlassSurface'

interface ArArrangementSheetProps {
  catalog: AssetCatalog
  snapshot: PreparedArrangement[]
  placedByPreparedId: Map<string, PlacedArrangement>
  activePreparedId: string | null
  expanded: boolean
  remainingCount: number
  onToggleExpanded: () => void
  onSelectPrepared: (preparedId: string) => void
}

/**
 * Compact collapsible prepared-arrangement bottom sheet.
 * NEVER exposes the full catalogue or plant/planter editing inside immersive AR.
 * Selecting, expanding, collapsing, or scrolling NEVER places an object.
 */
export function ArArrangementSheet({
  catalog,
  snapshot,
  placedByPreparedId,
  activePreparedId,
  expanded,
  remainingCount,
  onToggleExpanded,
  onSelectPrepared,
}: ArArrangementSheetProps) {
  const activeEntry = snapshot.find((p) => p.id === activePreparedId) ?? snapshot[0] ?? null
  const activePlant = activeEntry
    ? catalog.plants.find((p) => p.id === activeEntry.plantId)
    : null
  const activePlaced = activeEntry ? placedByPreparedId.get(activeEntry.id) : undefined

  return (
    <LiquidGlassSurface
      strong={expanded}
      className="w-full overflow-hidden rounded-[22px]"
    >
      {/* Expanded prepared-only list (scrolls cleanly with bounded height) */}
      {expanded && (
        <div className="ar-sheet-enter border-b border-white/15 px-3 pt-3 pb-2">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-[11px] font-semibold tracking-[0.1em] text-white/75 uppercase">
              Prepared Arrangements ({snapshot.length})
            </p>
            <button
              type="button"
              onClick={onToggleExpanded}
              className="min-h-[32px] rounded-full px-2.5 text-[11.5px] font-semibold text-[#c5e5be] hover:bg-white/10"
            >
              Done
            </button>
          </div>

          <ul
            aria-label="Prepared arrangements"
            className="no-scrollbar grid max-h-[36svh] grid-cols-1 gap-1.5 overflow-y-auto pb-1 sm:grid-cols-2"
          >
            {snapshot.map((prep, idx) => {
              const pMeta = catalog.plants.find((p) => p.id === prep.plantId)
              const plMeta = catalog.planters.find((pl) => pl.id === prep.planterId)
              const placedItem = placedByPreparedId.get(prep.id)
              const isActive = prep.id === activePreparedId

              return (
                <li key={prep.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPrepared(prep.id)
                      onToggleExpanded()
                    }}
                    className={`flex min-h-[54px] w-full items-center gap-2.5 rounded-2xl border p-2 text-left transition-colors ${
                      isActive
                        ? 'border-[#b7e2ae]/70 bg-[#33402f]/90 text-[#f8f7f3]'
                        : 'border-white/12 bg-white/6 text-white/90 hover:bg-white/12'
                    }`}
                  >
                    {pMeta && (
                      <img
                        src={pMeta.thumbnailUrl}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded-xl bg-[#c9cacb] object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-[12.5px] font-semibold">
                        #{idx + 1} {pMeta?.name ?? prep.plantId}
                      </p>
                      <p className="truncate text-[10.5px] text-white/70">
                        {plMeta?.shortName ?? prep.planterId}
                      </p>
                    </div>
                    <span className="shrink-0">
                      {placedItem ? (
                        placedItem.locked ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#756550]/65 px-2 py-0.5 text-[10px] font-semibold text-[#f3e6cf]">
                            <LockIcon className="h-2.5 w-2.5" />
                            Locked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#3d6b35]/75 px-2 py-0.5 text-[10px] font-semibold text-[#e6f4e4]">
                            <CheckIcon className="h-2.5 w-2.5" />
                            Placed
                          </span>
                        )
                      ) : (
                        <span className="rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-white/80">
                          Ready
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Compact collapsed toggle row */}
      <button
        type="button"
        onClick={onToggleExpanded}
        aria-expanded={expanded}
        aria-label={`${expanded ? 'Collapse' : 'Expand'} prepared arrangements list. ${remainingCount} remaining.`}
        className="flex min-h-[54px] w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-white/6"
      >
        {activePlant && (
          <img
            src={activePlant.thumbnailUrl}
            alt=""
            className="h-9 w-9 shrink-0 rounded-xl bg-[#c9cacb] object-cover"
          />
        )}
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[13px] font-semibold text-[#f8f7f3]">
            {activePlant?.name ?? 'Select arrangement'}
          </p>
          <p className="truncate text-[11px] text-white/75 tabular-nums">
            {activePlaced
              ? activePlaced.locked
                ? 'Locked · Tap to unlock'
                : 'Placed · Tap to adjust'
              : 'Ready to place'}
            {' · '}
            {remainingCount === 0 ? 'All placed' : `${remainingCount} left`}
          </p>
        </div>
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/12 text-white/90">
          {expanded ? (
            <ChevronDownIcon className="h-4 w-4" />
          ) : (
            <ChevronUpIcon className="h-4 w-4" />
          )}
        </span>
      </button>
    </LiquidGlassSurface>
  )
}
