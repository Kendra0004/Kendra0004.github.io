interface PageHeaderProps {
  title: string
  lede?: string
}

export function PageHeader({ title, lede }: PageHeaderProps) {
  return (
    <header className="mb-8 border-b-2 border-line pb-6">
      <h1 className="text-2xl sm:text-3xl">{title}</h1>
      {lede ? <p className="mt-3 max-w-2xl text-lg text-ink-soft">{lede}</p> : null}
    </header>
  )
}
