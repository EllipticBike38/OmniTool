import type { ReactNode } from 'react'
import { SlidersHorizontal, PencilLine, ScanEye, KeyRound } from 'lucide-react'

const icons = { input: PencilLine, options: SlidersHorizontal, result: ScanEye, key: KeyRound }

interface BoxProps {
  children: ReactNode
  title?: string
  kind?: keyof typeof icons
  action?: ReactNode
  className?: string
}

export default function Box({ children, title, kind = 'input', action, className = '' }: BoxProps) {
  const Icon = icons[kind]
  return (
    <section className={'tool-box ' + className} data-kind={kind}>
      {title && (
        <header>
          <span className="badge">
            <Icon size={18} />
          </span>
          <h2>{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
