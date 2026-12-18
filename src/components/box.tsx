import style from '../style.ts'

interface BoxProps {
  children: React.ReactNode
}

export default function Box({ children }: BoxProps) {
  return (
    <div
      className="flex w-max-full items-center justify-between gap-4 border rounded-lg px-6 py-4 text-lg font-semibold"
      style={{
        borderColor: style.colors.secondary,
        color: style.colors.text,
      }}
    >
      {children}
    </div>
  )
}
