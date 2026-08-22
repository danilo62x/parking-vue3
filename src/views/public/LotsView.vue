<template>
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
    <header class="max-w-2xl">
      <h1 class="text-title-sm font-bold text-heading">{{ t('lots.title') }}</h1>
      <p class="mt-2 text-sm text-muted">{{ t('lots.subtitle') }}</p>
    </header>

    <div class="mt-8">
      <FilterBar v-model:search="term" :search-placeholder="t('lots.searchPlaceholder')">
        <FilterSelect v-model:value="type" :label="t('lots.filterType')">
          <option value="todos">{{ t('common.all') }}</option>
          <option v-for="vt in VEHICLE_TYPES" :key="vt" :value="vt">{{ t(`vehicle.${vt}`) }}</option>
        </FilterSelect>
      </FilterBar>
    </div>

    <EmptyState v-if="rows.length === 0" icon="map-pin" :title="t('lots.emptyTitle')" :description="t('lots.emptyDesc')">
      <template #action>
        <button
          type="button"
          class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
          @click="clear"
        >
          {{ t('common.clearFilters') }}
        </button>
      </template>
    </EmptyState>

    <div v-else class="space-y-5">
      <article v-for="row in rows" :key="row.lot.id" class="surface-card overflow-hidden rounded-2xl border shadow-theme-sm">
        <div class="grid gap-0 lg:grid-cols-[18rem_1fr]">
          <RouterLink :to="`/unidade/${row.lot.slug}`" class="relative block h-44 overflow-hidden lg:h-full">
            <img
              :src="pkImage(row.lot.seeds[1], 640, 420)"
              :alt="row.lot.name"
              loading="lazy"
              class="h-full w-full object-cover"
            />
          </RouterLink>

          <div class="min-w-0 p-5 sm:p-6">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0">
                <h2 class="text-lg font-semibold text-heading">
                  <RouterLink :to="`/unidade/${row.lot.slug}`" class="hover:text-brand-600">
                    {{ row.lot.name }}
                  </RouterLink>
                </h2>
                <p class="mt-1 flex items-start gap-1.5 text-sm text-muted">
                  <IconBase name="map-pin" :size="15" class-name="mt-0.5 shrink-0" />
                  <span class="min-w-0">{{ row.lot.address }} — {{ row.lot.city }}</span>
                </p>
                <p class="mt-1 flex items-center gap-1.5 text-sm text-muted">
                  <IconBase name="clock" :size="15" class-name="shrink-0" />
                  {{ t('lots.hours', { open: row.lot.openTime, close: row.lot.closeTime }) }}
                </p>
              </div>
              <span
                :class="`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold ${
                  row.occupancy.free > 6
                    ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
                    : 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500'
                }`"
              >
                <span :class="`h-2 w-2 rounded-full ${row.occupancy.free > 6 ? 'bg-success-500' : 'bg-warning-500'}`" />
                {{ t('lots.freeNow', { count: row.occupancy.free }, row.occupancy.free) }}
              </span>
            </div>

            <div class="mt-5 grid gap-4 sm:grid-cols-2">
              <div class="min-w-0">
                <p class="mb-2 text-xs font-medium text-muted uppercase">{{ t('lots.occupancyNow') }}</p>
                <OccupancyBar :occupancy="row.occupancy" />
              </div>
              <div class="min-w-0">
                <p class="mb-2 text-xs font-medium text-muted uppercase">{{ t('lots.byType') }}</p>
                <ul class="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                  <li
                    v-for="vt in typesOf(row)"
                    :key="vt"
                    class="flex min-w-0 items-center gap-1.5 text-muted"
                  >
                    <IconBase :name="VEHICLE_ICON[vt]" :size="14" class-name="shrink-0 text-brand-500" />
                    <span class="truncate">{{ t(`vehicle.${vt}`) }}</span>
                    <span class="ml-auto shrink-0 font-medium text-heading">{{ row.free[vt] }}/{{ row.total[vt] }}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div class="mt-5 flex flex-wrap gap-3">
              <RouterLink
                :to="`/unidade/${row.lot.slug}`"
                class="flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {{ t('lots.seeDetails') }}
                <IconBase name="arrow-right" :size="16" />
              </RouterLink>
              <RouterLink
                to="/planos"
                class="flex h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-brand-500 hover:text-brand-600"
              >
                {{ t('nav.plans') }}
              </RouterLink>
            </div>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { countByType, freeByType, occupancyOfLot } from '@/data/query'
import { VEHICLE_ICON, VEHICLE_TYPES } from '@/lib/parking'
import { pkImage } from '@/data/mock'
import IconBase from '@/components/ui/IconBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import OccupancyBar from '@/components/pk/OccupancyBar.vue'
import type { VehicleType } from '@/data/types'

const { t } = useI18n()
usePageTitle(() => t('lots.title'))
const route = useRoute()
const store = useParkingStore()

const term = ref(typeof route.query.q === 'string' ? route.query.q : '')
const type = ref<string>('todos')

const rows = computed(() => {
  const q = term.value.trim().toLowerCase()
  return store.lots
    .map((lot) => ({
      lot,
      occupancy: occupancyOfLot(store.spots, store.tickets, lot.id),
      free: freeByType(store.spots, store.tickets, lot.id),
      total: countByType(store.spots, lot.id),
    }))
    .filter((row) => {
      const matchesTerm =
        !q ||
        row.lot.name.toLowerCase().includes(q) ||
        row.lot.city.toLowerCase().includes(q) ||
        row.lot.address.toLowerCase().includes(q)
      const matchesType = type.value === 'todos' || row.total[type.value as VehicleType] > 0
      return matchesTerm && matchesType
    })
})

function typesOf(row: { total: Record<VehicleType, number> }) {
  return VEHICLE_TYPES.filter((vt) => row.total[vt] > 0)
}

function clear() {
  term.value = ''
  type.value = 'todos'
}
</script>
