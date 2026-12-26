import { useMemo } from 'react'
import qrcode from 'qrcode-generator'

function isLocalHostname(hostname) {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname === '[::1]'
  )
}

export function QrHandoff({ shareUrl, plantName, planterName }) {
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
      const rects = []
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
    <section className="qr-handoff" aria-label="Open on your phone with QR code">
      <div className="qr-svg-wrap">
        <svg
          className="qr-svg"
          viewBox={`-4 -4 ${qrData.size + 8} ${qrData.size + 8}`}
          role="img"
          aria-label={`QR code to open ${plantName}${planterName ? ` in ${planterName}` : ''} on your phone`}
        >
          <rect x="-4" y="-4" width={qrData.size + 8} height={qrData.size + 8} fill="#ffffff" />
          <path d={qrData.path} fill="#17241c" />
        </svg>
      </div>
      <div className="qr-copy">
        <h3 className="qr-title">View on your phone</h3>
        <p className="qr-text">
          Scan to open <strong>{plantName}</strong>
          {planterName ? ` (${planterName})` : ''} in AR.
        </p>
        {isLocal && (
          <p className="qr-local-note">
            Local address detected — use a network or HTTPS link for phone scanning.
          </p>
        )}
      </div>
    </section>
  )
}
