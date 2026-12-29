import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

export class ViewerErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'WebGL viewer crashed unexpectedly.' }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ViewerErrorBoundary]', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex h-full min-h-[320px] flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[var(--warning-border)] bg-[var(--warning-bg)] p-6 text-center"
        >
          <p className="text-sm font-bold text-[var(--text-strong)]">3D preview encountered an error</p>
          <p className="mt-1 max-w-md text-xs text-[var(--warning-text)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-4 rounded-lg border border-[var(--border-strong)] bg-white px-4 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            Retry viewer
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
