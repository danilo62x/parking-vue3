<template>
  <article
    class="surface-card group flex flex-col overflow-hidden rounded-2xl border shadow-theme-sm transition hover:shadow-theme-lg"
  >
    <RouterLink :to="`/unidade/${lot.slug}`" class="relative block aspect-[16/9] overflow-hidden">
      <img
        :src="pkImage(lot.seeds[0], 800, 450)"
        :alt="lot.name"
        loading="lazy"
        class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
      />
      <span
        class="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-gray-800 backdrop-blur dark:bg-gray-900/85 dark:text-gray-100"
      >
        <span :class="`h-2 w-2 rounded-full ${occupancy.free > 6 ? 'bg-success-500' : 'bg-warning-500'}`" />
        {{ t('lots.freeNow', { count: occupancy.free }, occupancy.free) }}
      </span>
    </RouterLink>

    <div class="flex flex-1 flex-col gap-4 p-5">
      <div class="min-w-0">
        <h3 class="truncate text-lg font-semibold text-heading">
          <RouterLink :to="`/unidade/${lot.slug}`" class="hover:text-brand-600">{{ lot.name }}</RouterLink>
        </h3>
        <p class="mt-1 flex items-start gap-1.5 text-sm text-muted">
          <IconBase name="map-pin" :size="15" class-name="mt-0.5 shrink-0" />
          <span class="min-w-0">{{ lot.address }} — {{ lot.city }}</span>
        </p>
        <p class="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <IconBase name="clock" :size="15" class-name="shrink-0" />
          {{ lot.openTime }} — {{ lot.closeTime }}
        </p>
      </div>

      <OccupancyBar :occupancy="occupancy" :show-legend="false" size="sm" />

      <ul class="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
        <li v-for="type in shownTypes" :key="type" class="inline-flex items-center gap-1.5">
          <IconBase :name="VEHICLE_ICON[type]" :size="14" class-name="text-brand-500" />
          {{ t(`vehicle.${type}`) }}: <span class="font-medium text-heading">{{ free[type] }}</span>
        </li>
      </ul>

      <RouterLink
        :to="`/unidade/${lot.slug}`"
        class="mt-auto flex h-10 items-center justify-center gap-2 rounded-lg border border-themed text-sm font-medium text-body transition hover:border-brand-500 hover:text-brand-600"
      >
        {{ t('lots.seeDetails') }}
        <IconBase name="arrow-right" :size="16" />
      </RouterLink>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import OccupancyBar from './OccupancyBar.vue'
import { pkImage } from '@/data/mock'
import { freeByType, occupancyOfLot } from '@/data/query'
import { VEHICLE_ICON, VEHICLE_TYPES } from '@/lib/parking'
import type { Lot, Spot, Ticket } from '@/data/types'

/** Cartão de unidade do site público, com disponibilidade calculada agora. */
const props = defineProps<{
  lot: Lot
  spots: Spot[]
  tickets: Ticket[]
}>()

const { t } = useI18n()

const occupancy = computed(() => occupancyOfLot(props.spots, props.tickets, props.lot.id))
const free = computed(() => freeByType(props.spots, props.tickets, props.lot.id))
const shownTypes = computed(() => VEHICLE_TYPES.filter((type) => free.value[type] > 0 || type === 'carro'))
</script>
