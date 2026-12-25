import { Dropdown } from '@heroui/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface MenuItem {
  id: string
  label: string
  onSelect: () => void
  tone?: 'default' | 'danger'
  icon?: ReactNode
}

export function Menu({
  label,
  trigger,
  items,
  className,
}: {
  label: string
  trigger: ReactNode
  items: MenuItem[]
  className?: string
}) {
  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={label}
        className={cn(
          'grid h-8 w-8 place-items-center rounded-[10px] text-text-muted outline-none transition hover:bg-surface-sunken hover:text-text focus-visible:ring-2 focus-visible:ring-accent/40',
          className,
        )}
      >
        {trigger}
      </Dropdown.Trigger>
      <Dropdown.Popover>
        <Dropdown.Menu
          onAction={(key) => {
            items.find((item) => item.id === String(key))?.onSelect()
          }}
        >
          {items.map((item) => (
            <Dropdown.Item
              key={item.id}
              id={item.id}
              className={item.tone === 'danger' ? 'text-danger' : undefined}
            >
              {item.icon ? (
                <span className='inline-grid shrink-0 place-items-center'>
                  {item.icon}
                </span>
              ) : null}
              {item.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}
