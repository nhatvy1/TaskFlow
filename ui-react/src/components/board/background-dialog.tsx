import { useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  DEFAULT_BOARD_BACKGROUND,
  TASKFLOW_BACKGROUNDS,
  TASKFLOW_THREE_BACKGROUNDS,
  prepareLocalBackground,
  type BoardBackgroundValue,
} from '@/features/board/backgrounds'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import {
  CheckIcon,
  CubeIcon,
  ImageIcon,
  TrashIcon,
  UploadIcon,
} from '@/components/ui/icons'
import { cn } from '@/lib/cn'

type BackgroundTab = 'images' | 'three' | 'upload'

export type ApplyBackgroundResult = { ok: true } | { ok: false; error: string }

const TABS: Array<{
  id: BackgroundTab
  labelKey: string
  icon: typeof ImageIcon
}> = [
  { id: 'images', labelKey: 'background.tabs.images', icon: ImageIcon },
  { id: 'three', labelKey: 'background.tabs.three', icon: CubeIcon },
  { id: 'upload', labelKey: 'background.tabs.upload', icon: UploadIcon },
]

const selectionRing =
  'border-accent ring-2 ring-accent/35 shadow-[0_8px_24px_-12px_rgba(0,131,255,0.55)]'

export function BackgroundDialog({
  open,
  onOpenChange,
  background,
  onApply,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  background: BoardBackgroundValue
  onApply: (value: BoardBackgroundValue) => ApplyBackgroundResult
}) {
  const { t } = useTranslation('board')
  const [tab, setTab] = useState<BackgroundTab>(() =>
    background.kind === 'three'
      ? 'three'
      : background.kind === 'custom'
        ? 'upload'
        : 'images',
  )
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function apply(value: BoardBackgroundValue) {
    const result = onApply(value)

    if (!result.ok) {
      setError(result.error)
      return
    }

    setError(null)
  }

  async function handleFile(file: File | undefined) {
    if (!file || pending) {
      return
    }

    setPending(true)
    setError(null)

    try {
      const prepared = await prepareLocalBackground(file)
      const result = onApply({ kind: 'custom', ...prepared })

      if (!result.ok) {
        setError(result.error)
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('background.errors.useImage'),
      )
    } finally {
      setPending(false)
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    void handleFile(event.dataTransfer.files[0])
  }

  const isDefault = background.kind === 'default'

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      eyebrow={t('background.eyebrow')}
      title={t('background.title')}
      size='lg'
      footer={
        <div className='flex w-full items-center justify-between gap-3'>
          <Button
            variant='secondary'
            size='sm'
            disabled={isDefault}
            onClick={() => apply(DEFAULT_BOARD_BACKGROUND)}
          >
            <TrashIcon className='h-4 w-4' />
            {t('background.resetToDefault')}
          </Button>
          <Button size='sm' onClick={() => onOpenChange(false)}>
            {t('background.done')}
          </Button>
        </div>
      }
    >
      <div>
        <div
          role='tablist'
          aria-label={t('background.sourcesLabel')}
          className='flex gap-1 rounded-[12px] bg-surface-sunken p-1'
        >
          {TABS.map((item) => {
            const TabIcon = item.icon
            const active = tab === item.id

            return (
              <button
                key={item.id}
                type='button'
                role='tab'
                id={`background-tab-${item.id}`}
                aria-selected={active}
                aria-controls={`background-panel-${item.id}`}
                onClick={() => {
                  setTab(item.id)
                  setError(null)
                }}
                className={cn(
                  'flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[9px] px-2 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                  active
                    ? 'bg-surface text-text shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-text-muted hover:text-text',
                )}
              >
                <TabIcon className='h-3.5 w-3.5 shrink-0' />
                {t(item.labelKey)}
              </button>
            )
          })}
        </div>

        {error ? (
          <p
            role='alert'
            className='mt-3 rounded-[10px] border border-danger/25 bg-danger-soft px-3 py-2 text-xs font-medium text-danger'
          >
            {error}
          </p>
        ) : null}

        {tab === 'images' ? (
          <div
            role='tabpanel'
            id='background-panel-images'
            aria-labelledby='background-tab-images'
            className='mt-4 grid grid-cols-2 gap-2.5'
          >
            <button
              type='button'
              aria-pressed={isDefault}
              onClick={() => apply(DEFAULT_BOARD_BACKGROUND)}
              className={cn(
                'group overflow-hidden rounded-[12px] border border-border bg-surface text-left transition hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                isDefault && selectionRing,
              )}
            >
              <span className='relative block aspect-[16/9] overflow-hidden bg-canvas'>
                <span className='flex h-full gap-1.5 p-2.5'>
                  {[0, 1, 2].map((column) => (
                    <span
                      key={column}
                      className='flex flex-1 flex-col gap-1 rounded-[5px] bg-surface-sunken p-1'
                    >
                      <span className='h-1 w-2/3 rounded-full bg-border-strong' />
                      <span className='h-2.5 rounded-[3px] bg-surface shadow-[0_1px_1px_rgba(0,0,0,0.06)]' />
                      {column === 1 ? (
                        <span className='h-2.5 rounded-[3px] bg-surface shadow-[0_1px_1px_rgba(0,0,0,0.06)]' />
                      ) : null}
                    </span>
                  ))}
                </span>
                {isDefault ? <SelectedBadge /> : null}
              </span>
              <span className='block px-2.5 py-2'>
                <span className='block truncate text-[13px] font-medium text-text'>
                  {t('background.defaultCanvas')}
                </span>
                <span className='block truncate text-[11px] text-text-muted'>
                  {t('background.defaultDescription')}
                </span>
              </span>
            </button>

            {TASKFLOW_BACKGROUNDS.map((preset) => {
              const selected =
                background.kind === 'preset' && background.id === preset.id

              return (
                <button
                  key={preset.id}
                  type='button'
                  aria-pressed={selected}
                  onClick={() => apply({ kind: 'preset', id: preset.id })}
                  className={cn(
                    'group overflow-hidden rounded-[12px] border border-border bg-surface text-left transition hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                    selected && selectionRing,
                  )}
                >
                  <span className='relative block aspect-[16/9] overflow-hidden bg-surface-sunken'>
                    <img
                      src={preset.url}
                      alt=''
                      draggable={false}
                      className='h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]'
                    />
                    {selected ? <SelectedBadge /> : null}
                  </span>
                  <span className='block px-2.5 py-2'>
                    <span className='block truncate text-[13px] font-medium text-text'>
                      {t(`background.presets.${preset.id}.name`, {
                        defaultValue: preset.name,
                      })}
                    </span>
                    <span className='block truncate text-[11px] text-text-muted'>
                      {t(`background.presets.${preset.id}.description`, {
                        defaultValue: preset.description,
                      })}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        ) : null}

        {tab === 'three' ? (
          <div
            role='tabpanel'
            id='background-panel-three'
            aria-labelledby='background-tab-three'
            className='mt-4 grid gap-2.5'
          >
            {TASKFLOW_THREE_BACKGROUNDS.map((scene) => {
              const selected =
                background.kind === 'three' && background.id === scene.id

              return (
                <button
                  key={scene.id}
                  type='button'
                  aria-pressed={selected}
                  onClick={() => apply({ kind: 'three', id: scene.id })}
                  className={cn(
                    'group flex items-stretch gap-0 overflow-hidden rounded-[12px] border border-border bg-surface text-left transition hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                    selected && selectionRing,
                  )}
                >
                  <span
                    className='relative block w-[38%] shrink-0 overflow-hidden sm:w-[42%]'
                    style={{ background: scene.preview }}
                  >
                    {selected ? <SelectedBadge /> : null}
                  </span>
                  <span className='flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-3'>
                    <span className='inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent'>
                      <CubeIcon className='h-3 w-3' />
                      {t('background.threeBadge')}
                    </span>
                    <span className='text-sm font-medium text-text'>
                      {t(`background.scenes.${scene.id}.name`, {
                        defaultValue: scene.name,
                      })}
                    </span>
                    <span className='text-xs leading-5 text-text-muted'>
                      {t(`background.scenes.${scene.id}.description`, {
                        defaultValue: scene.description,
                      })}
                    </span>
                  </span>
                </button>
              )
            })}
            <p className='text-xs leading-5 text-text-muted'>
              {t('background.threeFootnote')}
            </p>
          </div>
        ) : null}

        {tab === 'upload' ? (
          <div
            role='tabpanel'
            id='background-panel-upload'
            aria-labelledby='background-tab-upload'
            className='mt-4 space-y-3'
          >
            {background.kind === 'custom' ? (
              <div
                className={cn(
                  'overflow-hidden rounded-[12px] border bg-surface',
                  selectionRing,
                )}
              >
                <div className='relative aspect-[16/7] overflow-hidden bg-surface-sunken'>
                  <img
                    src={background.dataUrl}
                    alt={t('background.currentLocalAlt', {
                      name: background.name,
                    })}
                    className='h-full w-full object-cover'
                  />
                  <SelectedBadge />
                </div>
                <div className='flex items-center justify-between gap-3 px-3 py-2'>
                  <div className='min-w-0'>
                    <p className='text-[13px] font-medium text-text'>
                      {t('background.localImage')}
                    </p>
                    <p className='truncate text-[11px] text-text-muted'>
                      {background.name}
                    </p>
                  </div>
                  <span className='shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success'>
                    {t('background.inUse')}
                  </span>
                </div>
              </div>
            ) : null}

            <input
              ref={fileInputRef}
              type='file'
              accept='image/jpeg,image/png,image/webp'
              className='sr-only'
              onChange={(event) => {
                void handleFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
            <div
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed px-4 py-6 text-center transition',
                dragging
                  ? 'border-accent bg-accent-soft/50'
                  : 'border-border-strong bg-surface-sunken/50',
              )}
            >
              <span className='grid h-10 w-10 place-items-center rounded-full bg-accent-soft text-accent'>
                <UploadIcon className='h-4 w-4' />
              </span>
              <div>
                <p className='text-[13px] font-medium text-text'>
                  {pending
                    ? t('background.preparing')
                    : t('background.dropTitle')}
                </p>
                <p className='mt-1 text-xs leading-5 text-text-muted'>
                  {t('background.uploadHint')}
                </p>
              </div>
              <Button
                variant='secondary'
                size='sm'
                loading={pending}
                onClick={() => fileInputRef.current?.click()}
              >
                {background.kind === 'custom'
                  ? t('background.replaceImage')
                  : t('background.chooseImage')}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Dialog>
  )
}

function SelectedBadge() {
  return (
    <span className='absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-accent text-white shadow-[0_2px_6px_rgba(0,0,0,0.25)] dark:text-[#07172b]'>
      <CheckIcon className='h-3 w-3' />
    </span>
  )
}
