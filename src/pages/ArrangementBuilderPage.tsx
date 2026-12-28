import { useState } from 'react'
import type { XrSupportStatus } from '../ar/session/xrSupport'
import { getPlantersForPlant } from '../assets/catalog'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useAppStore } from '../store/useAppStore'
import { usePreparedStore } from '../store/usePreparedStore'
import type { AssetCatalog } from '../types/catalog'
import type { AppRoute } from '../utils/routing'

interface ArrangementBuilderPageProps {
  catalog: AssetCatalog
  arSupport: XrSupportStatus
  emulateEnabled: boolean
  onNavigate: (route: AppRoute) => void
  onLaunchAr: () => void
}

/**
 * Pre-AR Arrangement Builder (selection list — NOT a shopping cart / checkout).
 */
export function ArrangementBuilderPage({
  catalog,
  arSupport,
  emulateEnabled,
  onNavigate,
  onLaunchAr,
}: ArrangementBuilderPageProps) {
  const arrangements = usePreparedStore((s) => s.arrangements)
  const updatePlanter = usePreparedStore((s) => s.updatePlanter)
  const duplicateArrangement = usePreparedStore((s) => s.duplicateArrangement)
  const removeArrangement = usePreparedStore((s) => s.removeArrangement)
  const clearAll = usePreparedStore((s) => s.clearAll)
  const researchOverrideEnabled = useAppStore((s) => s.researchOverrideEnabled)
  const [confirmClear, setConfirmClear] = useState(false)

  const canLaunchAr = arrangements.length > 0 && (arSupport.supported || emulateEnabled)

  return (
    <main className="mx-auto mt-5 max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-strong)]">
            AR Arrangement List
          </h1>
          <p className="mt-1 text-sm text-[var(--text)]">
            Prepare the exact plant and planter combinations you want to place before starting AR.
            Each entry keeps its own real-world 1:1 metric scale.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalogue' })}
            className="min-h-[40px] rounded-full border border-[var(--border-strong)] bg-white px-4 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            + Add Plants
          </button>
          {arrangements.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true)
                  return
                }
                clearAll()
                setConfirmClear(false)
              }}
              className={`min-h-[40px] rounded-full border px-4 text-xs font-semibold ${
                confirmClear
                  ? 'border-amber-400 bg-amber-100 text-amber-900'
                  : 'border-[var(--border)] bg-white text-[var(--text)] hover:border-[var(--border-strong)]'
              }`}
            >
              {confirmClear ? 'Confirm Clear' : 'Clear All'}
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {arrangements.length === 0 ? (
        <section className="rounded-[var(--radius-lg)] border border-dashed border-[var(--border-strong)]/40 bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-sm)]">
          <h2 className="text-base font-bold text-[var(--text-strong)]">
            No arrangements prepared yet
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text)]">
            Browse the plant catalogue, choose a compatible planter on the details page, and tap{' '}
            <strong>Add to AR List</strong>. You can add different species or multiple copies of the
            same combination.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalogue' })}
            className="mt-5 min-h-[44px] rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-white shadow-sm hover:bg-[var(--accent-hover)]"
          >
            Browse Plant Catalogue
          </button>
        </section>
      ) : (
        <ul className="space-y-3" aria-label="Prepared arrangements">
          {arrangements.map((entry, idx) => {
            const plant = catalog.plants.find((p) => p.id === entry.plantId)
            const planter = catalog.planters.find((pl) => pl.id === entry.planterId)
            if (!plant || !planter) return null
            const compatiblePlanters = getPlantersForPlant(catalog, plant, {
              allowResearchOverride: researchOverrideEnabled,
            })
            return (
              <li
                key={entry.id}
                className="flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-sm)]"
              >
                <img
                  src={plant.thumbnailUrl}
                  alt={plant.name}
                  className="h-16 w-16 shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface-thumb)] object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge tone="accent">#{idx + 1}</StatusBadge>
                    <h2 className="text-sm font-bold text-[var(--text-strong)]">{plant.name}</h2>
                    <span className="text-xs text-[var(--earth)]">
                      {plant.dimensionsM.aboveSoilHeightM.toFixed(2)} m plant
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor={`planter-${entry.id}`} className="text-xs text-[var(--text)]">
                      Planter:
                    </label>
                    <select
                      id={`planter-${entry.id}`}
                      value={entry.planterId}
                      onChange={(e) =>
                        updatePlanter(catalog, entry.id, e.target.value, {
                          allowResearchOverride: researchOverrideEnabled,
                        })
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--text-strong)]"
                    >
                      {compatiblePlanters.map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {pl.shortName} ({pl.sizeLabel})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => duplicateArrangement(catalog, entry.id)}
                    className="min-h-[36px] rounded-lg border border-[var(--border)] bg-white px-2.5 text-xs font-semibold text-[var(--text-strong)] hover:border-[var(--border-strong)]"
                    title="Add another copy"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => removeArrangement(entry.id)}
                    className="min-h-[36px] rounded-lg border border-[var(--border)] bg-white px-2.5 text-xs font-semibold text-[#8f2d2d] hover:border-[#8f2d2d]"
                  >
                    Remove
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* AR Launch Card */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-sm)]">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold text-[var(--text-strong)]">
              Launch Custom WebXR AR
            </h2>
            {arSupport.supported || emulateEnabled ? (
              <StatusBadge tone="accent">
                {emulateEnabled && !arSupport.supported ? 'Emulator Ready' : 'AR Ready'}
              </StatusBadge>
            ) : (
              <StatusBadge tone="warning">
                {arSupport.code === 'checking' ? 'Checking…' : 'AR Unavailable'}
              </StatusBadge>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text)]">
            {arrangements.length === 0
              ? 'Add at least one plant–planter combination above to enable AR launch.'
              : emulateEnabled && !arSupport.supported
                ? 'Dev emulator flag (?xr-emulate=1) is enabled. Physical Android ARCore validation remains required.'
                : arSupport.message}
          </p>
        </div>
        <button
          type="button"
          disabled={!canLaunchAr}
          onClick={onLaunchAr}
          className="min-h-[48px] shrink-0 rounded-xl bg-[var(--accent)] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Start AR ({arrangements.length})
        </button>
      </section>
    </main>
  )
}
