<template>
  <EmptyState v-if="groups.length === 0" icon="grid" :title="t('map.emptyTitle')" :description="t('map.emptyDesc')" />

  <div v-else class="space-y-6">
    <section v-for="group in groups" :key="group.sector.id" class="surface-card rounded-2xl border p-4 sm:p-5">
      <header class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="min-w-0">
          <h3 class="text-base font-semibold text-heading">{{ t('map.sector', { name: group.sector.name }) }}</h3>
          <p class="text-xs text-muted">
            {{ t(`map.floor.${floorKey(group.sector.floor).key}`, floorKey(group.sector.floor).params) }} ·
            {{ t('map.spotsTotal', { count: group.rows.length }, group.rows.length) }}
          </p>
        </div>
        <div class="w-full sm:w-56">
          <OccupancyBar :occupancy="group.occ" :show-legend="false" size="sm" />
          <p class="mt-1.5 text-right text-xs text-muted">
            {{ t('map.freeOfTotal', { free: group.occ.free, total: group.occ.total }) }}
          </p>
        </div>
      </header>

      <div class="-mx-1 overflow-x-auto px-1 pb-1">
        <div
          :class="`grid gap-2 ${
            compact
              ? 'grid-cols-[repeat(auto-fill,minmax(56px,1fr))]'
              : 'grid-cols-[repeat(auto-fill,minmax(72px,1fr))]'
          }`"
          :style="{ minWidth: compact ? '280px' : '340px' }"
        >
          <button
            v-for="spot in group.rows"
            :key="spot.id"
            type="button"
            :disabled="!selectable"
            :title="titleOf(spot)"
            :class="`flex flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-[11px] font-semibold transition ${
              SPOT_STATE_STYLE[stateOf(spot)].chip
            } ${dimmed(spot) ? 'opacity-30' : ''} ${
              selectedId === spot.id ? 'ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-gray-900' : ''
            } ${selectable ? 'cursor-pointer' : 'cursor-default'}`"
            @click="selectable && emit('select', spot)"
          >
            <IconBase :name="VEHICLE_ICON[spot.type]" :size="compact ? 13 : 15" :stroke-width="2" />
            <span class="truncate">{{ spot.code }}</span>
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import OccupancyBar from './OccupancyBar.vue'
import { effectiveState, occupancyOf, sectorOf } from '@/data/query'
import { SPOT_STATE_STYLE, VEHICLE_ICON, floorKey } from '@/lib/parking'
import type { Lot, Spot, SpotState, Ticket } from '@/data/types'

/**
 * Mapa de vagas em grade por setor e andar. Cada vaga mostra o estado real
 * (derivado dos tickets abertos) e responde ao clique. A grade rola dentro
 * do próprio contêiner — nunca empurra a página no celular.
 */
const props = withDefaults(
  defineProps<{
    lot: Lot
    spots: Spot[]
    tickets: Ticket[]
    /** Estado destacado; as demais vagas ficam esmaecidas. */
    highlight?: SpotState | 'todos'
    selectedId?: number | null
    selectable?: boolean
    /** Versão reduzida usada na página pública da unidade. */
    compact?: boolean
  }>(),
  { highlight: 'todos', selectedId: null, selectable: false, compact: false }
)

const emit = defineEmits<{ select: [spot: Spot] }>()

const { t } = useI18n()

const groups = computed(() =>
  props.lot.sectors
    .map((sector) => {
      const rows = props.spots.filter((s) => s.sectorId === sector.id)
      return { sector, rows, occ: occupancyOf(rows, props.tickets) }
    })
    .filter((group) => group.rows.length > 0)
)

function stateOf(spot: Spot) {
  return effectiveState(spot, props.tickets)
}

function dimmed(spot: Spot) {
  return props.highlight !== 'todos' && props.highlight !== stateOf(spot)
}

function titleOf(spot: Spot) {
  const sec = sectorOf(props.lot, spot.sectorId)
  return `${spot.code} · ${t(`spotState.${stateOf(spot)}`)} · ${t(`vehicle.${spot.type}`)}${sec ? ` · ${sec.name}` : ''}`
}
</script>
