import { useMemo } from 'react'
import qrcode from 'qrcode-generator'

interface QrHandoffProps {
  shareUrl: string
  label: string
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname === '[::1]'
  )
}

export function QrHandoff({ shareUrl, label }: QrHandoffProps) {
  const isLocal = useMemo(() => {
    if (typeof window === 'undefined') return false
    return isLocalHostname(window.location.hostname)
  }, [])

  const qrData = useMemo(() => {
    if (!shareUrl) return null
    try {
      const qr = qrcode(0, 'M')
      qr.addData(shareUrl)
      qr.make()
      const count = qr.getModuleCount()
      const rects: string[] = []
      for (let r = 0; r < count; r += 1) {
        for (let c = 0; c < count; c += 1) {
          if (qr.isDark(r, c)) {
            rects.push(`M${c},${r}h1v1h-1z`)
          }
        }
      }
      return { size: count, path: rects.join('') }
    } catch {
      return null
    }
  }, [shareUrl])

  if (!qrData) return null

  return (
    <section
      className="flex items-center gap-3.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)]/80 p-3.5"
      aria-label="Open URL on mobile device"
    >
      <div className="shrink-0 overflow-hidden rounded-lg border border-[var(--color-border)] bg-white p-1.5">
        <svg
          className="h-16 w-16"
          viewBox={`-4 -4 ${qrData.size + 8} ${qrData.size + 8}`}
          role="img"
          aria-label={`QR code for ${label}`}
        >
          <rect x="-4" y="-4" width={qrData.size + 8} height={qrData.size + 8} fill="#ffffff" />
          <path d={qrData.path} fill="#1C1F1A" />
        </svg>
      </div>
      <div className="min-w-0">
        <h3 className="text-[12.5px] font-semibold text-[var(--color-text)]">Open on mobile</h3>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--color-text-muted)]">
          Scan to open this exact plant and planter pairing on another device.
        </p>
        {isLocal && (
          <p className="mt-1 text-[11px] font-medium text-[var(--color-warning-text)]">
            Local address — requires HTTPS hosting for mobile WebXR.
          </p>
        )}
      </div>
    </section>
  )
}
