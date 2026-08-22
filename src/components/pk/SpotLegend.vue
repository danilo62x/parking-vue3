<template>
  <div class="flex flex-wrap items-center gap-2">
    <button
      v-for="item in items"
      :key="item"
      type="button"
      :disabled="!interactive"
      :class="`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
        modelValue === item
          ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
          : 'border-themed text-muted hover:text-heading'
      } ${interactive ? '' : 'cursor-default'}`"
      @click="interactive && emit('update:modelValue', item)"
    >
      <span :class="`h-2 w-2 rounded-full ${dotOf(item)}`" />
      {{ item === 'todos' ? t('map.allStates') : t(`spotState.${item}`) }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SPOT_STATES, SPOT_STATE_STYLE } from '@/lib/parking'
import type { SpotState } from '@/data/types'

/** Legenda de cores do mapa; quando `interactive`, vira filtro. */
withDefaults(
  defineProps<{
    modelValue?: SpotState | 'todos'
    interactive?: boolean
  }>(),
  { modelValue: 'todos', interactive: false }
)

const emit = defineEmits<{ 'update:modelValue': [value: SpotState | 'todos'] }>()

const { t } = useI18n()

const items = computed<(SpotState | 'todos')[]>(() => ['todos', ...SPOT_STATES])

function dotOf(item: SpotState | 'todos') {
  return item === 'todos' ? 'bg-gradient-to-r from-brand-500 to-success-400' : SPOT_STATE_STYLE[item].dot
}
</script>
