import { useId } from 'react'
import {
  MARK_BAR_PATH,
  MARK_TAIL_PATH,
  WORDMARK_BAR_PATH,
  WORDMARK_FLOW_PATH,
  WORDMARK_GLYPHS,
} from './brand-paths'

function useGradientId(prefix: string) {
  const raw = useId()
  return `${prefix}-${raw.replace(/[^a-zA-Z0-9_-]/g, '')}`
}

export function TaskFlowLogo({
  className = 'h-8 w-auto',
}: {
  className?: string
}) {
  const gradientId = useGradientId('tf-logo')

  return (
    <svg
      viewBox='0 0 550 137'
      role='img'
      aria-label='TaskFlow'
      className={className}
      xmlns='http://www.w3.org/2000/svg'
    >
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits='userSpaceOnUse'
          x1='17'
          y1='26'
          x2='536'
          y2='104'
        >
          <stop offset='0' stopColor='#00C8FF' />
          <stop offset='0.48' stopColor='#3D6BFF' />
          <stop offset='1' stopColor='#8B5CF6' />
        </linearGradient>
      </defs>
      <g transform='translate(3.5 -6.5)'>
        <g fill='currentColor'>
          {WORDMARK_GLYPHS.map((glyph, index) => (
            <path key={index} transform={glyph.transform} d={glyph.d} />
          ))}
        </g>
        <g fill={`url(#${gradientId})`}>
          <path d={WORDMARK_FLOW_PATH} />
          <path d={WORDMARK_BAR_PATH} />
        </g>
      </g>
    </svg>
  )
}

export function TaskFlowMark({
  className = 'h-8 w-8',
}: {
  className?: string
}) {
  const gradientId = useGradientId('tf-mark')

  return (
    <svg
      viewBox='0 0 32 32'
      aria-hidden='true'
      className={className}
      xmlns='http://www.w3.org/2000/svg'
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1='2'
          y1='2'
          x2='30'
          y2='30'
          gradientUnits='userSpaceOnUse'
        >
          <stop offset='0' stopColor='#00C8FF' />
          <stop offset='0.5' stopColor='#3D6BFF' />
          <stop offset='1' stopColor='#8B5CF6' />
        </linearGradient>
      </defs>
      <rect width='32' height='32' rx='8.5' fill={`url(#${gradientId})`} />
      <g fill='#FFFFFF'>
        <path d={MARK_TAIL_PATH} />
        <path d={MARK_BAR_PATH} />
      </g>
    </svg>
  )
}
