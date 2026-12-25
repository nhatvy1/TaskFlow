import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { validateUsername } from '@/features/auth/validation'
import {
  PERSONAL_WORKSPACE,
  isPersonalWorkspaceSlug,
} from '@/features/workspace/personal-workspace'
import { fetchBoardDetail, fetchBoards } from '@/features/workspace/queries'
import { api } from '@/lib/api'
import { getErrorMessage } from '@/lib/errors'
import type { BoardMember } from '@/lib/types'
import { SearchIcon, PlusIcon } from '@/components/ui/icons'

export function MembersPage() {
  const { t, i18n } = useTranslation('workspace')
  const { slug } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const [username, setUsername] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [memberToRemove, setMemberToRemove] = useState<BoardMember | null>(null)

  const validSlug = isPersonalWorkspaceSlug(slug)

  const boardsQuery = useQuery({
    queryKey: ['boards'],
    queryFn: fetchBoards,
    enabled: validSlug,
  })

  const boards = boardsQuery.data ?? []
  const boardIdParam = Number(searchParams.get('board'))
  const selectedBoard =
    boards.find((board) => board.id === boardIdParam) ?? boards[0]

  const boardQuery = useQuery({
    queryKey: ['boards', selectedBoard?.id],
    queryFn: () => {
      if (!selectedBoard) {
        throw new Error('Board not selected')
      }
      return fetchBoardDetail(selectedBoard.id)
    },
    enabled: validSlug && Boolean(selectedBoard),
  })

  const board = boardQuery.data
  const canManage = board?.role === 'owner'

  function refreshBoard() {
    if (!selectedBoard) {
      return
    }

    void queryClient.invalidateQueries({
      queryKey: ['boards', selectedBoard.id],
    })
    void queryClient.invalidateQueries({ queryKey: ['boards'] })
    void queryClient.invalidateQueries({ queryKey: ['workspace'] })
  }

  const inviteMember = useMutation({
    mutationFn: async (input: { boardId: number; username: string }) => {
      const { data } = await api.post<BoardMember>(
        `/boards/${input.boardId}/members`,
        { username: input.username },
      )
      return data
    },
    onSuccess: (member) => {
      setUsername('')
      setFieldError(null)
      setInviteError(null)
      setSuccess(
        t('membersPage.successAdded', {
          name: member.fullName,
          username: member.username,
        }),
      )
      refreshBoard()
    },
    onError: (err) => {
      setSuccess(null)
      setInviteError(getErrorMessage(err, t('membersPage.inviteError')))
    },
  })

  const removeMember = useMutation({
    mutationFn: async (member: BoardMember) => {
      if (!selectedBoard) {
        throw new Error('Board not selected')
      }
      await api.delete(`/boards/${selectedBoard.id}/members/${member.id}`)
      return member
    },
    onSuccess: (member) => {
      setMemberToRemove(null)
      setInviteError(null)
      setSuccess(
        t('membersPage.successRemoved', {
          name: member.fullName,
          username: member.username,
        }),
      )
      refreshBoard()
    },
    onError: (err) => {
      setSuccess(null)
      setInviteError(getErrorMessage(err, t('membersPage.removeError')))
    },
  })

  if (!validSlug) {
    return (
      <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
        <EmptyState
          icon={<SearchIcon className='h-5 w-5' />}
          title={t('membersPage.notFoundTitle')}
          description={t('membersPage.notFoundDescription')}
          action={
            <Link
              to='/workspaces'
              className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white dark:text-canvas'
            >
              {t('actions.backToWorkspaces')}
            </Link>
          }
        />
      </div>
    )
  }

  function handleSelectBoard(nextBoardId: string) {
    const next = new URLSearchParams(searchParams)
    next.set('board', nextBoardId)
    setSearchParams(next, { replace: true })
    setSuccess(null)
    setInviteError(null)
    setFieldError(null)
  }

  function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedBoard) {
      return
    }

    const trimmed = username.trim()
    const validationError = validateUsername(trimmed)

    if (validationError) {
      setFieldError(validationError)
      return
    }

    setFieldError(null)
    setInviteError(null)
    setSuccess(null)
    inviteMember.mutate({ boardId: selectedBoard.id, username: trimmed })
  }

  return (
    <div className='mx-auto w-full max-w-5xl px-4 py-8 sm:px-6'>
      <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
        <div>
          <p className='text-sm font-semibold text-text-muted'>
            {PERSONAL_WORKSPACE.name}
          </p>
          <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text'>
            {t('labels.members')}
          </h1>
          <p className='mt-1 max-w-2xl text-sm leading-6 text-text-muted'>
            {t('membersPage.subtitle')}
          </p>
        </div>
        <Link
          to={`/workspace/${PERSONAL_WORKSPACE.slug}`}
          className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
        >
          {t('actions.backToWorkspace')}
        </Link>
      </div>

      {boardsQuery.isLoading ? (
        <div className='mt-8 space-y-3'>
          <Skeleton className='h-10 w-full max-w-xs border border-border' />
          <Skeleton className='h-56 border border-border' />
        </div>
      ) : boardsQuery.isError ? (
        <Callout
          tone='danger'
          className='mt-6'
          title={t('membersPage.boardsLoadError')}
          action={
            <button
              type='button'
              onClick={() => void boardsQuery.refetch()}
              className='text-sm font-semibold underline underline-offset-2'
            >
              {t('actions.tryAgain')}
            </button>
          }
        >
          {getErrorMessage(
            boardsQuery.error,
            t('errors.pleaseTryAgainShortly'),
          )}
        </Callout>
      ) : boards.length === 0 ? (
        <div className='mt-6'>
          <EmptyState
            icon={<PlusIcon className='h-5 w-5' />}
            title={t('membersPage.noBoardsTitle')}
            description={t('membersPage.noBoardsDescription')}
            action={
              <Link
                to={`/workspace/${PERSONAL_WORKSPACE.slug}?new=1`}
                className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white dark:text-canvas'
              >
                {t('membersPage.createBoard')}
              </Link>
            }
          />
        </div>
      ) : (
        <div className='mt-6 space-y-4'>
          <label className='block max-w-sm'>
            <span className='mb-1.5 block text-[13px] font-semibold text-text'>
              {t('labels.board')}
            </span>
            <select
              value={selectedBoard?.id ?? ''}
              onChange={(event) => handleSelectBoard(event.target.value)}
              className='h-10 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-text outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15'
            >
              {boards.map((item) => (
                <option key={item.id} value={item.id}>
                  {t('membersPage.boardOption', {
                    name: item.name,
                    role: t(`roles.${item.role}`),
                  })}
                </option>
              ))}
            </select>
          </label>

          {success ? <Callout tone='success'>{success}</Callout> : null}
          {inviteError ? <Callout tone='danger'>{inviteError}</Callout> : null}

          <div className='rounded-[16px] border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5'>
            {boardQuery.isLoading ? (
              <div className='space-y-3'>
                {[0, 1, 2].map((item) => (
                  <Skeleton key={item} className='h-14 border border-border' />
                ))}
              </div>
            ) : boardQuery.isError ? (
              <Callout
                tone='danger'
                title={t('membersPage.boardLoadError')}
                action={
                  <button
                    type='button'
                    onClick={() => void boardQuery.refetch()}
                    className='text-sm font-semibold underline underline-offset-2'
                  >
                    {t('actions.tryAgain')}
                  </button>
                }
              >
                {getErrorMessage(
                  boardQuery.error,
                  t('errors.pleaseTryAgainShortly'),
                )}
              </Callout>
            ) : board ? (
              <>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex items-center gap-2'>
                    <h2 className='text-base font-semibold text-text'>
                      {board.name}
                    </h2>
                    <Badge tone={board.role === 'owner' ? 'accent' : 'neutral'}>
                      {t('membersPage.yourRole', {
                        role: t(`roles.${board.role}`),
                      })}
                    </Badge>
                  </div>
                  <span className='text-xs text-text-muted'>
                    {t('counts.members', { count: board.members.length })}
                  </span>
                </div>

                <div className='mt-4 overflow-x-auto'>
                  <table className='w-full min-w-[560px] border-collapse text-left text-sm'>
                    <caption className='sr-only'>
                      {t('membersPage.tableCaption', { name: board.name })}
                    </caption>
                    <thead>
                      <tr className='border-b border-border text-xs font-semibold text-text-muted'>
                        <th scope='col' className='py-2 pr-3 font-semibold'>
                          {t('membersPage.columns.member')}
                        </th>
                        <th scope='col' className='py-2 pr-3 font-semibold'>
                          {t('membersPage.columns.role')}
                        </th>
                        <th scope='col' className='py-2 pr-3 font-semibold'>
                          {t('membersPage.columns.joined')}
                        </th>
                        {canManage ? (
                          <th
                            scope='col'
                            className='py-2 text-right font-semibold'
                          >
                            {t('membersPage.columns.actions')}
                          </th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody>
                      {board.members.map((member) => (
                        <tr
                          key={member.id}
                          className='border-b border-border last:border-0'
                        >
                          <td className='py-3 pr-3'>
                            <div className='flex items-center gap-3'>
                              <Avatar name={member.fullName} size='lg' />
                              <div className='min-w-0'>
                                <p className='truncate font-medium text-text'>
                                  {member.fullName}
                                </p>
                                <p className='truncate text-xs text-text-muted'>
                                  @{member.username}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className='py-3 pr-3'>
                            <Badge
                              tone={
                                member.role === 'owner' ? 'accent' : 'neutral'
                              }
                            >
                              {t(`roles.${member.role}`)}
                            </Badge>
                          </td>
                          <td className='py-3 pr-3 text-xs text-text-muted'>
                            {new Intl.DateTimeFormat(i18n.language, {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            }).format(new Date(member.joinedAt))}
                          </td>
                          {canManage ? (
                            <td className='py-3 text-right'>
                              {member.role === 'owner' ? (
                                <span className='text-xs text-text-muted'>
                                  {t('roles.owner')}
                                </span>
                              ) : (
                                <Button
                                  size='sm'
                                  variant='ghost'
                                  onClick={() => setMemberToRemove(member)}
                                  className='text-danger hover:bg-danger-soft'
                                >
                                  {t('actions.remove')}
                                </Button>
                              )}
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className='mt-5 border-t border-border pt-4'>
                  {canManage ? (
                    <form
                      onSubmit={handleInvite}
                      className='flex flex-col gap-2 sm:flex-row sm:items-start'
                      noValidate
                    >
                      <div className='flex-1'>
                        <Input
                          label={t('membersPage.inviteLabel')}
                          value={username}
                          onChange={(event) => setUsername(event.target.value)}
                          maxLength={32}
                          placeholder={t('membersPage.invitePlaceholder')}
                          error={fieldError}
                          hint={t('membersPage.inviteHint')}
                        />
                      </div>
                      <Button
                        type='submit'
                        loading={inviteMember.isPending}
                        disabled={!username.trim()}
                        className='sm:mt-6'
                      >
                        {t('actions.invite')}
                      </Button>
                    </form>
                  ) : (
                    <Callout tone='info'>{t('membersPage.ownerOnly')}</Callout>
                  )}
                </div>
              </>
            ) : null}
          </div>

          <p className='text-xs leading-5 text-text-muted'>
            {t('membersPage.footnote')}
          </p>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => {
          if (!open) {
            setMemberToRemove(null)
          }
        }}
        title={t('membersPage.removeTitle')}
        description={
          memberToRemove
            ? t('membersPage.removeDescription', {
                name: memberToRemove.fullName,
                username: memberToRemove.username,
              })
            : ''
        }
        confirmLabel={t('membersPage.removeConfirm')}
        pending={removeMember.isPending}
        onConfirm={() => {
          if (memberToRemove) {
            removeMember.mutate(memberToRemove)
          }
        }}
      />
    </div>
  )
}
