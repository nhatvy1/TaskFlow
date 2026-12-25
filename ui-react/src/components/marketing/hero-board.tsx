import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { TaskFlowLogo } from '@/components/ui/brand-mark'
import {
  BellIcon,
  HomeIcon,
  KanbanIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  TagIcon,
} from '@/components/ui/icons'

type Priority = 'Low' | 'Medium' | 'High' | 'Urgent'

const priorityClass: Record<Priority, string> = {
  Low: 'bg-[#B7DCFF] text-[#0040B8]',
  Medium: 'bg-[#FFEFA8] text-[#8C4A00]',
  High: 'bg-[#FFD6A8] text-[#A32D00]',
  Urgent: 'bg-[#FFCCD2] text-[#A70035]',
}

interface MockCard {
  key: string
  areaKey: string
  priority: Priority
  chip: string
  titleKey: string
  footerKey: string
  avatars: Array<{ initials: string; tone: string }>
}

const columns: Array<{ titleKey: string; count: string; cards: MockCard[] }> = [
  {
    titleKey: 'heroBoard.columns.backlog',
    count: '3/8',
    cards: [
      {
        key: 'FE-86',
        areaKey: 'heroBoard.areas.projectBoard',
        priority: 'Low',
        chip: 'vibl',
        titleKey: 'heroBoard.cards.savedViews.title',
        footerKey: 'heroBoard.cards.savedViews.footer',
        avatars: [
          { initials: 'AN', tone: 'bg-[#0083FF]' },
          { initials: 'MT', tone: 'bg-[#FF7A59]' },
        ],
      },
      {
        key: 'BE-23',
        areaKey: 'heroBoard.areas.activityApi',
        priority: 'Medium',
        chip: 'vibl',
        titleKey: 'heroBoard.cards.auditTrail.title',
        footerKey: 'heroBoard.cards.auditTrail.footer',
        avatars: [{ initials: 'NK', tone: 'bg-[#7C5CFF]' }],
      },
    ],
  },
  {
    titleKey: 'heroBoard.columns.inProgress',
    count: '2/4',
    cards: [
      {
        key: 'FE-79',
        areaKey: 'heroBoard.areas.agentProgress',
        priority: 'Medium',
        chip: 'firstview',
        titleKey: 'heroBoard.cards.nestedTaskGroups.title',
        footerKey: 'heroBoard.cards.nestedTaskGroups.footer',
        avatars: [
          { initials: 'MT', tone: 'bg-[#00A36C]' },
          { initials: 'AN', tone: 'bg-[#0083FF]' },
        ],
      },
      {
        key: 'DS-31',
        areaKey: 'heroBoard.areas.darkMode',
        priority: 'Urgent',
        chip: 'BoardUI',
        titleKey: 'heroBoard.cards.chartContrast.title',
        footerKey: 'heroBoard.cards.chartContrast.footer',
        avatars: [{ initials: 'AN', tone: 'bg-[#0083FF]' }],
      },
    ],
  },
  {
    titleKey: 'heroBoard.columns.done',
    count: '4/6',
    cards: [
      {
        key: 'DS-27',
        areaKey: 'heroBoard.areas.avatars',
        priority: 'Low',
        chip: 'BoardUI',
        titleKey: 'heroBoard.cards.avatarGroups.title',
        footerKey: 'heroBoard.cards.avatarGroups.footer',
        avatars: [{ initials: 'NK', tone: 'bg-[#7C5CFF]' }],
      },
      {
        key: 'FE-71',
        areaKey: 'heroBoard.areas.studioCanvas',
        priority: 'Medium',
        chip: 'firstview',
        titleKey: 'heroBoard.cards.screensAligned.title',
        footerKey: 'heroBoard.cards.screensAligned.footer',
        avatars: [
          { initials: 'MT', tone: 'bg-[#00A36C]' },
          { initials: 'AN', tone: 'bg-[#0083FF]' },
        ],
      },
    ],
  },
]

const mockNav = [
  { labelKey: 'nav.home', icon: HomeIcon, active: false },
  { labelKey: 'heroBoard.nav.projectBoard', icon: KanbanIcon, active: true },
  { labelKey: 'nav.templates', icon: SparklesIcon, active: false },
  { labelKey: 'nav.notifications', icon: BellIcon, active: false },
]

export function HeroBoard() {
  const { t } = useTranslation('marketing')
  const zoneRef = useRef<HTMLDivElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)

  // Pointer-driven 3D tilt + moving glare. Written straight to CSS vars so
  // React never re-renders while the pointer moves.
  useEffect(() => {
    const zone = zoneRef.current
    const shell = shellRef.current
    if (!zone || !shell) return
    if (
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return
    }

    const MAX_X = 4
    const MAX_Y = 6
    let raf = 0
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let targetGlare = 0
    let currentGlare = 0
    let glareX = 50
    let glareY = 50

    const apply = () => {
      currentX += (targetX - currentX) * 0.11
      currentY += (targetY - currentY) * 0.11
      currentGlare += (targetGlare - currentGlare) * 0.1
      shell.style.setProperty('--tilt-rx', `${currentX.toFixed(3)}deg`)
      shell.style.setProperty('--tilt-ry', `${currentY.toFixed(3)}deg`)
      shell.style.setProperty('--tilt-glare', currentGlare.toFixed(3))
      shell.style.setProperty('--glare-x', `${glareX.toFixed(2)}%`)
      shell.style.setProperty('--glare-y', `${glareY.toFixed(2)}%`)

      const settled =
        Math.abs(targetX - currentX) < 0.004 &&
        Math.abs(targetY - currentY) < 0.004 &&
        Math.abs(targetGlare - currentGlare) < 0.004

      if (!settled) {
        raf = requestAnimationFrame(apply)
      } else {
        raf = 0
        if (targetGlare === 0) shell.classList.remove('is-tilting')
      }
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(apply)
    }

    const onMove = (event: PointerEvent) => {
      const rect = zone.getBoundingClientRect()
      const px = Math.min(
        1,
        Math.max(0, (event.clientX - rect.left) / rect.width),
      )
      const py = Math.min(
        1,
        Math.max(0, (event.clientY - rect.top) / rect.height),
      )
      // Tilt keeps the corner nearest the pointer lifted toward the viewer.
      targetX = (py - 0.5) * 2 * MAX_X
      targetY = (0.5 - px) * 2 * MAX_Y
      glareX = px * 100
      glareY = py * 100
      targetGlare = 1
      shell.classList.add('is-tilting')
      kick()
    }

    const onLeave = () => {
      targetX = 0
      targetY = 0
      targetGlare = 0
      kick()
    }

    zone.addEventListener('pointermove', onMove)
    zone.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      zone.removeEventListener('pointermove', onMove)
      zone.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div ref={zoneRef} className='tilt-zone'>
      <div ref={shellRef} className='tilt-shell hero-board-shell'>
        <div className='relative overflow-hidden rounded-[24px] border border-[#EBEBEB] bg-white text-[#0A0A0A] shadow-[0_24px_70px_-32px_rgba(0,0,0,0.28)] dark:border-[#2A2A30]'>
          <div className='flex'>
            <div className='hidden w-[176px] shrink-0 flex-col justify-between border-r border-[#EBEBEB] bg-[#F7F7F7] p-2.5 lg:flex'>
              <div>
                <div className='flex items-center gap-1.5 px-1.5 py-1.5 text-[#0A0A0A]'>
                  <TaskFlowLogo className='h-[19px] w-auto' />
                  <span className='font-display text-[13px] font-semibold tracking-[-0.02em] text-[#737373]'>
                    {t('heroBoard.hq')}
                  </span>
                </div>

                <div className='mt-2 flex h-8 items-center gap-1.5 rounded-full bg-[#EBEBEB] px-2.5 text-[12px] font-medium text-[#737373]'>
                  <SearchIcon className='h-3.5 w-3.5' />
                  {t('heroBoard.quickSearch')}
                  <span className='ml-auto text-[10px]'>⌘L</span>
                </div>

                <div className='mt-3 space-y-0.5'>
                  {mockNav.map((item) => {
                    const NavIcon = item.icon
                    return (
                      <div
                        key={item.labelKey}
                        className={`flex h-8 items-center gap-2 rounded-[8px] px-2 text-[12px] font-medium ${
                          item.active
                            ? 'bg-[#0083FF] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                            : 'text-[#0A0A0A]'
                        }`}
                      >
                        <NavIcon className='h-3.5 w-3.5' />
                        {t(item.labelKey)}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className='rounded-[12px] border border-[#EBEBEB] bg-white p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]'>
                <div className='flex items-center gap-2'>
                  <span className='grid h-6 w-6 place-items-center rounded-full bg-[#D9D9D9] text-[9px] font-semibold text-[#4A4A4A]'>
                    M
                  </span>
                  <div className='min-w-0'>
                    <p className='truncate text-[11px] font-medium'>Mai Tran</p>
                    <p className='truncate text-[10px] text-[#737373]'>
                      @maitran
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className='min-w-0 flex-1'>
              <div className='flex flex-col gap-1.5 px-4 pt-3.5 sm:px-5'>
                <div className='flex items-center gap-1.5 text-[11px] font-medium text-[#737373]'>
                  <span className='grid h-4 w-4 place-items-center rounded-full bg-[#E6F3FF] text-[#0083FF]'>
                    <HomeIcon className='h-2.5 w-2.5' />
                  </span>
                  {t('heroBoard.breadcrumbTeam')}
                  <span className='text-[#D9D9D9]'>›</span>
                  <span className='grid h-4 w-4 place-items-center rounded-full bg-[#EFEFEF] text-[8px] font-semibold text-[#737373]'>
                    M
                  </span>
                  Mai Tran
                  <span className='text-[#D9D9D9]'>›</span>
                  <span className='rounded-full bg-[#EFEFEF] p-0.5 text-[#737373]'>
                    <KanbanIcon className='h-2.5 w-2.5' />
                  </span>
                  {t('heroBoard.boardName')}
                </div>

                <div className='flex flex-wrap items-center gap-2'>
                  <div className='flex min-w-0 flex-1 items-center gap-2'>
                    <p className='truncate text-[17px] font-medium tracking-[-0.02em] sm:text-[19px]'>
                      {t('heroBoard.boardName')}
                    </p>
                    <span className='rounded-md bg-[#F1F1F1] px-1.5 py-0.5 text-[10px] font-medium text-[#737373]'>
                      8
                    </span>
                    <span className='hidden items-center gap-1 rounded-full border border-[#EBEBEB] px-2 py-0.5 text-[10px] font-medium text-[#737373] sm:inline-flex'>
                      <span className='live-dot h-1.5 w-1.5 rounded-full bg-[#22C55E]' />
                      {t('labels.live')}
                    </span>
                  </div>
                  <div className='flex items-center gap-1.5'>
                    <span className='hidden h-7 w-7 place-items-center rounded-[8px] border border-[#EBEBEB] bg-white text-[#737373] shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid'>
                      <BellIcon className='h-3.5 w-3.5' />
                    </span>
                    <span className='hidden h-7 w-7 place-items-center rounded-[8px] border border-[#EBEBEB] bg-white text-[#737373] shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:grid'>
                      <MoreHorizontalIcon className='h-3.5 w-3.5' />
                    </span>
                    <span className='inline-flex h-7 items-center gap-1 rounded-[8px] bg-[#0083FF] px-2.5 text-[11px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]'>
                      <PlusIcon className='h-3 w-3' />
                      {t('heroBoard.newTicket')}
                    </span>
                  </div>
                </div>
              </div>

              <div className='relative grid grid-cols-3 gap-2 p-3 sm:gap-2.5 sm:p-4'>
                {columns.map((column) => (
                  <div
                    key={column.titleKey}
                    className='min-w-0 rounded-[16px] bg-[#F7F7F7] p-2 pt-2.5 sm:rounded-[18px]'
                  >
                    <div className='flex items-center justify-between gap-1 px-1'>
                      <div className='flex min-w-0 items-center gap-1.5'>
                        <p className='truncate text-[11px] font-medium sm:text-[13px]'>
                          {t(column.titleKey)}
                        </p>
                        <span className='text-[10px] font-medium text-[#737373] sm:text-[11px]'>
                          {column.count}
                        </span>
                      </div>
                      <div className='hidden items-center gap-1 text-[#737373] sm:flex'>
                        <MoreHorizontalIcon className='h-3.5 w-3.5' />
                        <PlusIcon className='h-3.5 w-3.5' />
                      </div>
                    </div>

                    <div className='mt-2 space-y-2'>
                      {column.cards.map((card) => (
                        <article
                          key={card.key}
                          className='rounded-[12px] bg-white p-2.5 shadow-[0_1px_1px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.04] sm:p-3'
                        >
                          <div className='flex items-center justify-between gap-1.5'>
                            <div className='flex min-w-0 items-center gap-1 text-[10px] font-medium text-[#737373] sm:text-[12px]'>
                              <span className='shrink-0'>{card.key}</span>
                              <span className='text-[#C4C4C4]'>›</span>
                              <span className='truncate'>
                                {t(card.areaKey)}
                              </span>
                            </div>
                            <div className='flex shrink-0 -space-x-1.5'>
                              {card.avatars.map((avatar) => (
                                <span
                                  key={avatar.initials}
                                  className={`grid h-4 w-4 place-items-center rounded-full border border-white text-[7px] font-semibold text-white sm:h-5 sm:w-5 sm:text-[8px] ${avatar.tone}`}
                                >
                                  {avatar.initials}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className='mt-2 flex flex-wrap items-center gap-1'>
                            <span
                              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium leading-[14px] sm:text-[11px] sm:leading-[16px] ${priorityClass[card.priority]}`}
                            >
                              {t(
                                `heroBoard.priority.${card.priority.toLowerCase()}`,
                              )}
                            </span>
                            <span className='inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-medium leading-[14px] text-[#737373] shadow-[inset_0_0_0_1px_#EBEBEB] sm:text-[11px] sm:leading-[16px]'>
                              <TagIcon className='h-2.5 w-2.5' />
                              {card.chip}
                            </span>
                          </div>

                          <p className='mt-1.5 text-[11px] font-medium leading-4 sm:text-[13px] sm:leading-[18px]'>
                            {t(card.titleKey)}
                          </p>
                          <p className='mt-1.5 text-[10px] font-medium leading-4 text-[#737373] sm:text-[11px]'>
                            {t(card.footerKey)}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>
                ))}

                <div className='pointer-events-none absolute left-[63%] top-[58%] z-10 hidden items-start xl:flex'>
                  <svg
                    viewBox='0 0 24 24'
                    className='h-5 w-5 drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]'
                    aria-hidden='true'
                  >
                    <path
                      d='M4 2 L4 19 L9 14 L12.5 21 L15.5 19.5 L12 12.5 L19 12 Z'
                      fill='#0083FF'
                      stroke='#ffffff'
                      strokeWidth='1.5'
                    />
                  </svg>
                  <span className='ml-0.5 mt-3 rounded-full bg-[#0083FF] px-2 py-0.5 text-[10px] font-medium text-white shadow-sm'>
                    Mai
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div aria-hidden='true' className='hero-board-glare' />

        <div
          aria-hidden='true'
          className='hero-board-float pointer-events-none absolute -bottom-5 left-8 hidden items-center gap-2 rounded-2xl border border-[#EBEBEB] bg-white/95 px-3 py-2 text-[11px] font-medium text-[#0A0A0A] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.35)] backdrop-blur sm:flex dark:border-[#2A2A30] dark:bg-[#17171a]/95 dark:text-[#f5f5f5]'
        >
          <span className='grid h-5 w-5 place-items-center rounded-full bg-[#FF7A59] text-[8px] font-semibold text-white'>
            MT
          </span>
          <span>
            <span className='font-semibold'>Mai</span>{' '}
            {t('heroBoard.toast.moved', {
              key: 'FE-79',
              status: t('heroBoard.columns.inProgress'),
            })}
          </span>
          <span className='live-dot ml-0.5 h-1.5 w-1.5 rounded-full bg-[#22C55E]' />
        </div>
      </div>
    </div>
  )
}
