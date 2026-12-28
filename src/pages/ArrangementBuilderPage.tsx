import { useMemo } from 'react'
import type { XrSupportStatus } from '../ar/session/xrSupport'
import { ArrangementCard } from '../components/builder/ArrangementCard'
import { HoldButton } from '../components/ui/HoldButton'
import {
  ArrowLeftIcon,
  CameraArIcon,
  CloseIcon,
  LeafMark,
  PlusIcon,
} from '../components/ui/Icons'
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
 * Pre-AR Arrangement Preparation Workspace (selection list — NOT a shopping cart / checkout).
 */
export function ArrangementBuilderPage({
  catalog,
  arSupport,
  emulateEnabled,
  onNavigate,
  onLaunchAr,
}: ArrangementBuilderPageProps) {
  const arrangements = usePreparedStore((s) => s.arrangements)
  const hydrationNotice = usePreparedStore((s) => s.hydrationNotice)
  const dismissHydrationNotice = usePreparedStore((s) => s.dismissHydrationNotice)
  const updatePlanter = usePreparedStore((s) => s.updatePlanter)
  const duplicateArrangement = usePreparedStore((s) => s.duplicateArrangement)
  const removeArrangement = usePreparedStore((s) => s.removeArrangement)
  const clearAll = usePreparedStore((s) => s.clearAll)
  const researchOverrideEnabled = useAppStore((s) => s.researchOverrideEnabled)

  const canLaunchAr = arrangements.length > 0 && (arSupport.supported || emulateEnabled)

  const uniqueSpeciesCount = useMemo(
    () => new Set(arrangements.map((entry) => entry.plantId)).size,
    [arrangements],
  )

  return (
    <main className="mx-auto mt-5 max-w-3xl space-y-6 pb-28 sm:mt-6 sm:pb-12">
      {/* Back navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onNavigate({ view: 'catalogue' })}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold text-[var(--color-secondary)] transition-colors hover:text-[var(--color-primary)]"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Back to Catalogue</span>
        </button>

        {arrangements.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ view: 'catalogue' })}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--color-primary-border)] bg-[var(--color-surface)] px-4 text-[12.5px] font-semibold text-[var(--color-primary)] shadow-[var(--shadow-raised-sm)] transition-colors hover:bg-[var(--color-primary-soft)]"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>Add Plant</span>
            </button>

            <HoldButton label="Clear All" onConfirm={clearAll} />
          </div>
        )}
      </div>

      {/* Editorial Workspace Intro */}
      <header className="space-y-1.5">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-[var(--color-secondary)] uppercase">
          Pre-AR Workspace · Saved Locally
        </p>
        <h1 className="font-display text-[32px] leading-[1.08] font-medium tracking-[-0.025em] text-[var(--color-text)] sm:text-[40px]">
          My Arrangements
        </h1>
        <p className="max-w-[56ch] text-[14px] leading-relaxed text-[var(--color-text-muted)]">
          Organize the plant and planter pairings you want to inspect in AR. Spatial placement is
          temporary inside each session, while this list stays saved on your device.
        </p>
      </header>

      {/* Corrupt/outdated persisted-data recovery notice */}
      {hydrationNotice && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-start justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] px-4 py-3 text-[12.5px] text-[var(--color-warning-text)]"
        >
          <span>{hydrationNotice}</span>
          <button
            type="button"
            onClick={dismissHydrationNotice}
            aria-label="Dismiss notice"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Empty State */}
      {arrangements.length === 0 ? (
        <section className="kota-card rounded-[var(--radius-lg)] px-6 py-12 text-center sm:px-10 sm:py-14">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            <LeafMark className="h-6 w-6" />
          </span>
          <h2 className="font-display mx-auto mt-4 max-w-[16ch] text-[24px] leading-snug font-medium tracking-[-0.015em] text-[var(--color-text)] text-balance sm:max-w-none">
            No arrangements prepared yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[13.5px] leading-relaxed text-[var(--color-text-muted)]">
            Explore the specimen catalogue, pair a compatible planter in 3D, and tap{' '}
            <strong className="font-semibold text-[var(--color-text)]">Add to AR List</strong>. You
            can prepare multiple species or repeated copies before launching WebXR AR.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ view: 'catalogue' })}
            className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--color-primary)] px-6 text-[14px] font-semibold text-[#f8f7f3] shadow-[var(--shadow-raised-sm)] transition-colors hover:bg-[var(--color-primary-hover)]"
          >
            <PlusIcon className="h-4 w-4" />
            <span>Browse Plant Catalogue</span>
          </button>
        </section>
      ) : (
        <section aria-label="Prepared arrangements" className="space-y-3.5">
          <ul className="space-y-3">
            {arrangements.map((entry, idx) => {
              const plant = catalog.plants.find((p) => p.id === entry.plantId)
              const planter = catalog.planters.find((pl) => pl.id === entry.planterId)
              if (!plant || !planter) return null

              return (
                <ArrangementCard
                  key={entry.id}
                  index={idx}
                  entry={entry}
                  plant={plant}
                  planter={planter}
                  catalog={catalog}
                  researchOverrideEnabled={researchOverrideEnabled}
                  onEdit={() =>
                    onNavigate({
                      view: 'detail',
                      plantId: entry.plantId,
                      planterId: entry.planterId,
                    })
                  }
                  onChangePlanter={(planterId) =>
                    updatePlanter(catalog, entry.id, planterId, {
                      allowResearchOverride: true,
                    })
                  }
                  onDuplicate={() => duplicateArrangement(catalog, entry.id)}
                  onRemove={() => removeArrangement(entry.id)}
                />
              )
            })}
          </ul>

          {/* Quiet workspace summary */}
          <p className="px-1 text-[12px] font-medium text-[var(--color-secondary)] tabular-nums">
            {arrangements.length} arrangement{arrangements.length === 1 ? '' : 's'} prepared ·{' '}
            {uniqueSpeciesCount} species · Scale locked at 1:1 metric
          </p>
        </section>
      )}

      {/* Desktop Launch Card (Specular Button CSS look — ZERO WebGL, ZERO click delay) */}
      <section className="kota-card hidden items-center justify-between gap-4 rounded-[var(--radius-lg)] p-5 sm:flex">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-[21px] font-medium tracking-[-0.015em] text-[var(--color-text)]">
              Step into WebXR AR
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
          <p className="text-[13px] leading-relaxed text-[var(--color-text-muted)]">
            {arrangements.length === 0
              ? 'Add at least one plant and planter pairing to enable AR launch.'
              : emulateEnabled && !arSupport.supported
                ? 'Dev emulator flag (?xr-emulate=1) is enabled. Physical Android ARCore validation remains required.'
                : arSupport.message}
          </p>
        </div>

        <button
          type="button"
          disabled={!canLaunchAr}
          onClick={onLaunchAr}
          className="specular-btn inline-flex min-h-[52px] shrink-0 items-center gap-2 rounded-full px-7 text-[14.5px] font-semibold text-[#f8f7f3]"
        >
          <CameraArIcon className="h-[18px] w-[18px]" />
          <span>Start AR ({arrangements.length})</span>
        </button>
      </section>

      {/* Mobile Sticky Launch Bar */}
      <div
        className="fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--color-border)] bg-[var(--color-bg)]/94 px-4 pt-3 backdrop-blur-md sm:hidden"
        style={{ paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-display text-[15px] font-medium text-[var(--color-text)]">
              {arrangements.length === 0
                ? 'AR list empty'
                : `${arrangements.length} prepared`}
            </p>
            <p className="truncate text-[11px] font-medium text-[var(--color-secondary)]">
              {arSupport.supported
                ? 'WebXR AR ready'
                : emulateEnabled
                  ? 'Emulator ready'
                  : arSupport.code === 'checking'
                    ? 'Checking AR…'
                    : 'AR unavailable'}
            </p>
          </div>
          <button
            type="button"
            disabled={!canLaunchAr}
            onClick={onLaunchAr}
            className="specular-btn inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-full px-5 text-[13.5px] font-semibold text-[#f8f7f3]"
          >
            <CameraArIcon className="h-4 w-4" />
            <span>Start AR ({arrangements.length})</span>
          </button>
        </div>
      </div>
    </main>
  )
}
