import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()

  return (
    <main className='flex min-h-screen items-center justify-center bg-canvas px-4 py-12'>
      <div
        role='alert'
        className='w-full max-w-md rounded-[16px] border border-border bg-surface p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
      >
        <span className='mx-auto grid h-10 w-10 place-items-center rounded-xl bg-danger-soft text-sm font-black text-danger'>
          !
        </span>
        <h1 className='mt-5 text-xl font-semibold tracking-tight text-text'>
          {t('system.errorTitle')}
        </h1>
        <p className='mt-2 text-sm leading-6 text-text-muted'>
          {t('system.errorDescription')}
        </p>
        <div className='mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center'>
          <button
            type='button'
            onClick={onRetry}
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 dark:text-canvas'
          >
            {t('actions.tryAgain')}
          </button>
          <a
            href='/'
            className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
          >
            {t('actions.backToHome')}
          </a>
        </div>
      </div>
    </main>
  )
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info)
  }

  private handleRetry = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return <ErrorFallback onRetry={this.handleRetry} />
  }
}
