export function PipelineMark({
  className = 'h-8 w-8',
}: {
  className?: string
}) {
  return (
    <svg
      viewBox='0 0 32 32'
      aria-hidden='true'
      className={className}
      xmlns='http://www.w3.org/2000/svg'
    >
      <rect width='32' height='32' rx='8' fill='#0083FF' />
      <rect x='7' y='7' width='5' height='18' rx='1.5' fill='#FFFFFF' />
      <rect
        x='13.5'
        y='7'
        width='5'
        height='11'
        rx='1.5'
        fill='#FFFFFF'
        opacity='0.86'
      />
      <rect
        x='20'
        y='7'
        width='5'
        height='14'
        rx='1.5'
        fill='#FFFFFF'
        opacity='0.66'
      />
    </svg>
  )
}
