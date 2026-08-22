<template>
  <span
    :class="`inline-flex items-center rounded-md border border-themed bg-gray-50 font-mono font-semibold tracking-widest text-heading dark:bg-gray-800 ${dim}`"
  >
    {{ formatPlate(plate) }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatPlate } from '@/data/query'

/** Placa em caixa alta com cara de placa — formatada, nunca gravada com traço. */
const props = withDefaults(
  defineProps<{
    plate: string
    size?: 'sm' | 'md'
  }>(),
  { size: 'md' }
)

const dim = computed(() => (props.size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'))
</script>
