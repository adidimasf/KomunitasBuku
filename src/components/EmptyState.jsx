export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="zine-card rounded-md px-6 py-12 text-center">
      {Icon && (
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#7A5C9C]/25 bg-[#7A5C9C]/10 text-[#7A5C9C]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-base font-semibold text-[#1F2A5F]">{title}</h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#1F2A5F]/75">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}
