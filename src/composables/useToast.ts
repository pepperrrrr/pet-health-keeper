import { readonly, ref } from 'vue'

interface Toast {
  id: number
  text: string
}

const toasts = ref<Toast[]>([])
let seq = 0

export function useToast() {
  function toast(text: string, duration = 2600): void {
    const id = ++seq
    toasts.value.push({ id, text })
    window.setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }, duration)
  }
  return { toasts: readonly(toasts), toast }
}
