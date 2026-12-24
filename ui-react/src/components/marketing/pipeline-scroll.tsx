import { useEffect, useRef, useState } from 'react'
import { useTheme } from '@/hooks/useTheme'
import { cn } from '@/lib/cn'
import type { PipelineSceneHandle } from './pipeline-scroll-runtime'

const STEPS = [
  {
    label: '01 · Backlog',
    title: 'Capture every idea before it slips',
    description:
      'New work lands in Backlog with a priority and a clear title. Scroll on to pick a card up and carry it forward.',
    dotClass: 'bg-[#0083FF] dark:bg-[#3B9EFF]',
  },
  {
    label: '02 · In progress',
    title: 'Drag a card — everyone sees it move',
    description:
      'Cards travel between columns in realtime. Teammates watching the same board get the update instantly, with conflict detection when two people edit at once.',
    dotClass: 'bg-[#FFB020]',
  },
  {
    label: '03 · Done',
    title: 'Finish the loop and keep the context',
    description:
      'Completed cards keep their description, priority and assignee, so the next sprint starts from what actually shipped.',
    dotClass: 'bg-[#2FC48A]',
  },
]

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Scroll-driven "follow a task through the pipeline" section.
 * The 3D scene is lazy-loaded when the section approaches the viewport, and
 * renders only when the scroll progress actually changes.
 */
export function PipelineScroll() {
  const sectionRef = useRef<HTMLElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<PipelineSceneHandle | null>(null)
  const progressRef = useRef(0)
  const [reduced] = useState(prefersReducedMotion)
  const [step, setStep] = useState(() => (prefersReducedMotion() ? 2 : 0))
  const { theme } = useTheme()

  // Mount / dispose the Three.js scene; lazy-load it near the viewport.
  useEffect(() => {
    const host = hostRef.current
    const section = sectionRef.current
    if (!host || !section) return

    let disposed = false
    let started = false
    let io: IntersectionObserver | undefined
    let handle: PipelineSceneHandle | null = null

    const start = () => {
      if (started) return
      started = true
      import('./pipeline-scroll-runtime')
        .then(({ mountPipelineScene }) => {
          if (disposed) return
          try {
            handle = mountPipelineScene(host, { theme })
            handleRef.current = handle
            handle.setProgress(reduced ? 0.9 : progressRef.current)
          } catch {
            handle = null
          }
        })
        .catch(() => {
          // Chunk failed to load — the DOM steps remain fully readable.
        })
    }

    if (reduced) {
      start()
    } else if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            start()
            io?.disconnect()
          }
        },
        { rootMargin: '500px 0px' },
      )
      io.observe(section)
    } else {
      start()
    }

    return () => {
      disposed = true
      io?.disconnect()
      if (handleRef.current === handle) handleRef.current = null
      handle?.dispose()
    }
  }, [theme, reduced])

  // Scroll progress -> 3D scene, progress bar and active step.
  useEffect(() => {
    if (reduced) return
    const section = sectionRef.current
    const sticky = stickyRef.current
    if (!section || !sticky) return

    let raf = 0

    const update = () => {
      raf = 0
      const rect = section.getBoundingClientRect()
      const stickyHeight = sticky.offsetHeight
      const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0
      const total = Math.max(1, rect.height - stickyHeight)
      const progress = Math.min(1, Math.max(0, (stickyTop - rect.top) / total))

      progressRef.current = progress
      handleRef.current?.setProgress(progress)
      barRef.current?.style.setProperty(
        'transform',
        `scaleX(${progress.toFixed(4)})`,
      )

      const next = progress < 0.35 ? 0 : progress < 0.68 ? 1 : 2
      setStep((prev) => (prev === next ? prev : next))
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [reduced])

  return (
    <section
      ref={sectionRef}
      aria-labelledby='pipeline-scroll-heading'
      className={cn(
        'relative bg-surface-sunken/40',
        reduced ? 'py-4' : 'h-[280vh]',
      )}
    >
      <div
        ref={stickyRef}
        className={cn(
          'overflow-hidden',
          reduced ? 'relative py-14' : 'sticky top-16 h-[calc(100svh-4rem)]',
        )}
      >
        <div
          ref={hostRef}
          aria-hidden='true'
          className={cn(
            'pipeline-scene pointer-events-none',
            reduced
              ? 'relative mx-auto h-[300px] w-full max-w-4xl sm:h-[380px]'
              : 'absolute inset-0',
          )}
        />

        <div
          className={cn(
            'relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6',
            reduced
              ? ''
              : 'flex h-full flex-col justify-end pb-9 lg:justify-center lg:pb-0',
          )}
        >
          <div className='max-w-[29rem]'>
            <span className='inline-flex items-center gap-2 rounded-full border border-border bg-surface/85 px-3 py-1 text-[12px] font-medium text-text-muted backdrop-blur'>
              <span className='h-1.5 w-1.5 rounded-full bg-accent' />
              How the pipeline moves
            </span>
            <h2
              id='pipeline-scroll-heading'
              className='mt-4 text-[clamp(1.8rem,3.8vw,2.85rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-text'
            >
              Follow one card from idea to shipped
            </h2>
            <p className='mt-3 hidden max-w-md text-base leading-7 text-text-muted sm:block'>
              {reduced
                ? 'Three columns, one flow: cards move from Backlog through In progress to Done.'
                : 'Keep scrolling — the camera glides along the board while cards travel from Backlog to Done.'}
            </p>

            <ol className='mt-6 space-y-2.5 sm:mt-7 sm:space-y-3'>
              {STEPS.map((item, index) => {
                const active = reduced || step === index
                return (
                  <li
                    key={item.label}
                    className={cn(
                      'rounded-2xl border p-3.5 transition-all duration-500 sm:p-4',
                      active
                        ? 'border-border bg-surface/95 shadow-[0_16px_34px_-24px_rgba(0,0,0,0.4)] backdrop-blur'
                        : 'border-transparent opacity-45',
                    )}
                  >
                    <div className='flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-accent'>
                      <span
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          item.dotClass,
                        )}
                      />
                      {item.label}
                    </div>
                    <h3 className='mt-1.5 text-[15px] font-semibold tracking-[-0.015em] text-text sm:text-base'>
                      {item.title}
                    </h3>
                    <div
                      className={cn(
                        'grid transition-[grid-template-rows] duration-500 ease-out',
                        active ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                      )}
                    >
                      <div className='overflow-hidden'>
                        <p className='mt-1 text-[13px] leading-6 text-text-muted sm:text-sm'>
                          {item.description}
                        </p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>

            {!reduced ? (
              <div className='mt-6 hidden h-[3px] w-full max-w-[18rem] overflow-hidden rounded-full bg-border lg:block'>
                <div
                  ref={barRef}
                  className='h-full w-full origin-left rounded-full bg-accent'
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
