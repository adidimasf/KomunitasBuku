export default function LoadingState({ label = 'Memuat halaman...', compact = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8' : 'py-20'
      }`}
    >
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#1F2A5F]/20 border-t-[#1F2A5F]" />
      <p className="mt-3 text-xs font-medium uppercase tracking-[0.16em] text-[#1F2A5F]/70">
        {label}
      </p>
    </div>
  )
}
