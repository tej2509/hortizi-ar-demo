import { useRef } from 'react'
import { CloseIcon, SearchIcon } from '../ui/Icons'

interface SearchFieldProps {
  value: string
  onChange: (next: string) => void
  totalCount: number
  visibleCount: number
}

export function SearchField({ value, onChange, totalCount, visibleCount }: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const hasQuery = value.trim().length > 0

  return (
    <div className="relative flex w-full items-center sm:max-w-[290px]">
      <label htmlFor="catalogue-search" className="sr-only">
        Search plants by name, scientific name, or category
      </label>
      <SearchIcon className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--color-text-muted)]" />
      <input
        ref={inputRef}
        id="catalogue-search"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault()
            onChange('')
          }
        }}
        placeholder="Search specimens…"
        autoComplete="off"
        spellCheck={false}
        aria-describedby="catalogue-result-count"
        className="kota-inset-track min-h-[44px] w-full rounded-full py-2 pr-11 pl-10 text-[13.5px] font-medium text-[var(--color-text)] placeholder:text-[var(--color-text-subtle)] transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] [&::-webkit-search-cancel-button]:hidden"
      />
      {hasQuery && (
        <button
          type="button"
          onClick={() => {
            onChange('')
            inputRef.current?.focus()
          }}
          aria-label="Clear search"
          className="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface)]/70 hover:text-[var(--color-text)]"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      )}
      <span id="catalogue-result-count" className="sr-only" aria-live="polite">
        Showing {visibleCount} of {totalCount} plants
      </span>
    </div>
  )
}
