import { ref, onMounted, onUnmounted, type Ref } from 'vue'

/**
 * Relógio compartilhado pelas telas do pátio: a permanência e o valor a pagar
 * são derivados de `entryAt` → agora, então precisam de um tique periódico.
 */
export function useNow(intervalMs = 30000): Ref<number> {
  const now = ref(Date.now())
  let id: ReturnType<typeof setInterval> | undefined

  onMounted(() => {
    id = setInterval(() => {
      now.value = Date.now()
    }, intervalMs)
  })
  onUnmounted(() => {
    if (id) clearInterval(id)
  })

  return now
}
