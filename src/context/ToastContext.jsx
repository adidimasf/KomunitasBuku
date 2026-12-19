import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

let toastCounter = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    (message, type = 'info', duration = 3800) => {
      const id = ++toastCounter
      setToasts((prev) => [...prev, { id, message, type }])
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id)
        }, duration)
      }
      return id
    },
    [removeToast]
  )

  const toast = useMemo(
    () => ({
      success: (msg, duration) => showToast(msg, 'success', duration),
      error: (msg, duration) => showToast(msg, 'error', duration ?? 5000),
      info: (msg, duration) => showToast(msg, 'info', duration),
    }),
    [showToast]
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((item) => {
          const styles = {
            success: 'bg-[#1F2A5F] text-[#FFFDF8] border-[#161F47]',
            error: 'bg-[#8F2D3A] text-white border-[#6E202B]',
            info: 'bg-[#7A5C9C] text-white border-[#634882]',
          }

          const Icon =
            item.type === 'success'
              ? CheckCircle2
              : item.type === 'error'
                ? AlertCircle
                : Info

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-md border shadow-lg transition-all ${styles[item.type] || styles.info}`}
            >
              <Icon
                className={`w-4 h-4 mt-0.5 shrink-0 ${
                  item.type === 'success' ? 'text-[#FECD71]' : 'opacity-95'
                }`}
              />
              <p className="text-sm leading-snug flex-1">{item.message}</p>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="opacity-75 hover:opacity-100 transition-opacity p-0.5 cursor-pointer"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast harus digunakan di dalam ToastProvider')
  }
  return ctx
}
