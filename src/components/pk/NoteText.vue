<template>
  <span>{{ text }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { noteToken } from '@/lib/parking'

/**
 * Notas de exemplo chegam como `#chave` e são traduzidas; o que o operador
 * digita aparece exatamente como digitou.
 */
const props = withDefaults(
  defineProps<{
    note: string
    /** Prefixo do namespace i18n das notas semeadas. */
    scope?: 'cash' | 'ticket'
    fallback?: string
  }>(),
  { scope: 'cash', fallback: '—' }
)

const { t } = useI18n()

const text = computed(() => {
  if (!props.note) return props.fallback
  const token = noteToken(props.note)
  return token ? t(`${props.scope}.notes.${token}`) : props.note
})
</script>
