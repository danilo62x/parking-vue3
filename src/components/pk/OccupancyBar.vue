<template>
  <div>
    <div :class="`flex w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 ${h}`">
      <div class="bg-brand-500" :style="{ width: `${pct(occupancy.occupied)}%` }" :title="t('spotState.ocupada')" />
      <div
        class="bg-gray-300 dark:bg-gray-600"
        :style="{ width: `${pct(occupancy.blocked)}%` }"
        :title="t('map.unavailable')"
      />
      <div class="bg-success-400" :style="{ width: `${pct(occupancy.free)}%` }" :title="t('spotState.livre')" />
    </div>
    <div v-if="showLegend" class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2 w-2 rounded-full bg-brand-500" />
        {{ t('map.occupiedCount', { count: occupancy.occupied }, occupancy.occupied) }}
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2 w-2 rounded-full bg-success-400" />
        {{ t('map.freeCount', { count: occupancy.free }, occupancy.free) }}
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2 w-2 rounded-full bg-gray-400" />
        {{ t('map.blockedCount', { count: occupancy.blocked }, occupancy.blocked) }}
      </span>
      <span class="ml-auto font-medium text-heading">{{ t('map.percent', { value: occupancy.percent }) }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Occupancy } from '@/data/types'

/**
 * Barra de ocupação. Recebe o resultado de `occupancyOf` — o mesmo que o mapa
 * e os KPIs usam —, nunca um número gravado.
 */
const props = withDefaults(
  defineProps<{
    occupancy: Occupancy
    /** Mostra a legenda numérica abaixo da barra. */
    showLegend?: boolean
    size?: 'sm' | 'md'
  }>(),
  { showLegend: true, size: 'md' }
)

const { t } = useI18n()

const h = computed(() => (props.size === 'sm' ? 'h-1.5' : 'h-2.5'))
const pct = (n: number) => (props.occupancy.total ? (n / props.occupancy.total) * 100 : 0)
</script>
