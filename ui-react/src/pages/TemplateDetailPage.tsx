import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { createBoardFromTemplate } from '@/features/templates/apply-template'
import {
  findTemplate,
  getTemplates,
  templateCardCount,
  type BoardTemplate,
} from '@/features/templates/catalog'
import { getErrorMessage } from '@/lib/errors'
import type { BoardSummary } from '@/lib/types'
import { useAuth } from '@/providers/AuthProvider'
import { ArrowLeftIcon, SearchIcon } from '@/components/ui/icons'

function TemplateDetailContent({ template }: { template: BoardTemplate }) {
  const { t } = useTranslation('templates')
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [boardName, setBoardName] = useState(template.name)
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const createBoard = useMutation({
    mutationFn: (name: string) => createBoardFromTemplate(template, name),
    onSuccess: (board: BoardSummary) => {
      setDialogOpen(false)
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
      void queryClient.invalidateQueries({ queryKey: ['workspace'] })
      navigate(`/boards/${board.id}`)
    },
    onError: (err) => {
      setServerError(getErrorMessage(err, t('detail.createError')))
      void queryClient.invalidateQueries({ queryKey: ['boards'] })
      void queryClient.invalidateQueries({ queryKey: ['workspace'] })
    },
  })

  function handleUseTemplate() {
    if (!user) {
      navigate(
        `/login?next=${encodeURIComponent(`/templates/${template.slug}`)}`,
      )
      return
    }

    setBoardName(template.name)
    setFieldError(null)
    setServerError(null)
    setDialogOpen(true)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = boardName.trim()

    if (!name) {
      setFieldError(t('validation.boardNameRequired'))
      return
    }

    if (name.length > 80) {
      setFieldError(t('validation.boardNameMax', { max: 80 }))
      return
    }

    setFieldError(null)
    setServerError(null)
    createBoard.mutate(name)
  }

  const templates = getTemplates(t)
  const related = [
    ...templates.filter(
      (item) =>
        item.category === template.category && item.slug !== template.slug,
    ),
    ...templates.filter((item) => item.category !== template.category),
  ].slice(0, 3)

  return (
    <div className='mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:px-8'>
      <Link
        to='/templates'
        className='inline-flex items-center gap-2 text-[13px] font-medium text-text-muted transition hover:text-text'
      >
        <ArrowLeftIcon className='h-4 w-4' />
        {t('detail.allTemplates')}
      </Link>

      <div className='mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]'>
        <div>
          <Badge tone='accent'>{t(`categories.${template.category}`)}</Badge>
          <h1 className='mt-3 max-w-[16ch] text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-text'>
            {template.name}
          </h1>
          <p className='mt-3 max-w-2xl text-base leading-7 text-text-muted'>
            {template.description}
          </p>
          <p className='mt-2 text-[13px] font-medium text-text-muted'>
            {t('detail.meta', {
              columns: t('counts.columns', {
                count: template.columns.length,
              }),
              cards: t('counts.cards', { count: templateCardCount(template) }),
            })}
          </p>

          <section aria-labelledby='preview-heading' className='mt-9'>
            <h2
              id='preview-heading'
              className='text-lg font-medium tracking-[-0.015em] text-text'
            >
              {t('detail.previewTitle')}
            </h2>
            <p className='mt-1 text-[13px] text-text-muted'>
              {t('detail.previewDescription')}
            </p>

            <div className='mt-4 grid gap-3 sm:grid-cols-2'>
              {template.columns.map((column) => (
                <div
                  key={column.title}
                  className='rounded-[16px] bg-surface-sunken p-2.5 pt-3'
                >
                  <div className='flex items-center justify-between gap-2 px-1'>
                    <h3 className='truncate text-sm font-medium text-text'>
                      {column.title}
                    </h3>
                    <span className='text-xs font-medium text-text-muted'>
                      {column.tasks.length}
                    </span>
                  </div>
                  <ul className='mt-2 space-y-2'>
                    {column.tasks.map((task) => (
                      <li
                        key={task.title}
                        className='rounded-[10px] border border-border bg-surface p-3 shadow-[0_1px_1px_rgba(0,0,0,0.04)]'
                      >
                        <p className='text-[13px] font-medium leading-[18px] text-text'>
                          {task.title}
                        </p>
                        {task.description ? (
                          <p className='mt-1 text-xs leading-5 text-text-muted'>
                            {task.description}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className='h-fit rounded-[16px] border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:sticky lg:top-20'>
          <h2 className='text-lg font-medium tracking-[-0.015em] text-text'>
            {t('detail.sidebarTitle')}
          </h2>
          <p className='mt-2 text-sm leading-6 text-text-muted'>
            {t('detail.sidebarDescription', {
              columns: t('counts.columns', {
                count: template.columns.length,
              }),
              cards: t('counts.cards', { count: templateCardCount(template) }),
            })}
          </p>
          {user ? (
            <p className='mt-3 text-xs leading-5 text-text-muted'>
              {t('detail.signedInAs', { username: user.username })}
            </p>
          ) : (
            <p className='mt-3 text-xs leading-5 text-text-muted'>
              {t('detail.signInHint')}
            </p>
          )}
          <Button fullWidth className='mt-5' onClick={handleUseTemplate}>
            {user ? t('detail.useTemplate') : t('detail.signInToUse')}
          </Button>
          {serverError && !dialogOpen ? (
            <Callout tone='danger' className='mt-3'>
              {serverError}
            </Callout>
          ) : null}
        </aside>
      </div>

      {related.length > 0 ? (
        <section aria-labelledby='related-heading' className='mt-14'>
          <h2
            id='related-heading'
            className='text-lg font-medium tracking-[-0.015em] text-text'
          >
            {t('detail.relatedTitle')}
          </h2>
          <div className='mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {related.map((item) => (
              <Link
                key={item.slug}
                to={`/templates/${item.slug}`}
                className='group rounded-[16px] border border-border bg-surface p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(0,0,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
              >
                <div
                  aria-hidden='true'
                  className='flex h-20 items-end gap-1.5 rounded-[10px] bg-surface-sunken p-3'
                >
                  <span className='h-10 flex-1 rounded-md border border-border bg-surface' />
                  <span className='h-7 flex-1 rounded-md border border-border bg-surface' />
                  <span className='h-12 flex-1 rounded-md border border-border bg-surface' />
                </div>
                <div className='px-2.5 pb-2.5 pt-3.5'>
                  <Badge tone='accent'>
                    {t(`categories.${item.category}`)}
                  </Badge>
                  <h3 className='mt-2 text-[15px] font-medium tracking-[-0.01em] text-text group-hover:text-accent'>
                    {item.name}
                  </h3>
                  <p className='mt-1 text-xs leading-5 text-text-muted'>
                    {item.description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) {
            setFieldError(null)
            setServerError(null)
          }
        }}
        eyebrow={t('dialog.eyebrow')}
        title={t('dialog.title', { name: template.name })}
        footer={
          <>
            <Button
              variant='secondary'
              onClick={() => setDialogOpen(false)}
              disabled={createBoard.isPending}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              type='submit'
              form='create-from-template-form'
              loading={createBoard.isPending}
            >
              {t('dialog.create')}
            </Button>
          </>
        }
      >
        <form
          id='create-from-template-form'
          onSubmit={handleSubmit}
          className='space-y-4'
        >
          <Input
            label={t('labels.boardName')}
            value={boardName}
            onChange={(event) => setBoardName(event.target.value)}
            maxLength={80}
            autoFocus
            error={fieldError}
          />

          <label className='block'>
            <span className='mb-1.5 block text-[13px] font-medium text-text'>
              {t('labels.workspace')}
            </span>
            <select
              defaultValue='personal'
              className='h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm text-text outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15'
            >
              <option value='personal'>{t('labels.personalWorkspace')}</option>
            </select>
            <span className='mt-1.5 block text-xs text-text-muted'>
              {t('dialog.workspaceHint')}
            </span>
          </label>

          {serverError ? <Callout tone='danger'>{serverError}</Callout> : null}
        </form>
      </Dialog>
    </div>
  )
}

export function TemplateDetailPage() {
  const { t } = useTranslation('templates')
  const { slug } = useParams()
  const template = findTemplate(slug, t)

  if (!template) {
    return (
      <div className='mx-auto w-full max-w-3xl px-4 py-16 sm:px-6'>
        <EmptyState
          icon={<SearchIcon className='h-5 w-5' />}
          title={t('detail.notFoundTitle')}
          description={t('detail.notFoundDescription')}
          action={
            <Link
              to='/templates'
              className='inline-flex h-9 items-center justify-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white dark:text-[#07172b]'
            >
              {t('detail.backToTemplates')}
            </Link>
          }
        />
      </div>
    )
  }

  return <TemplateDetailContent key={template.slug} template={template} />
}
