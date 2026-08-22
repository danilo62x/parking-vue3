<template>
  <div>
    <PageHeader :title="t('dashboard.title')" :subtitle="t('dashboard.subtitle', { lot: lot?.name ?? '' })">
      <template #action>
        <RouterLink
          to="/app/patio"
          class="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
        >
          <IconBase name="car" :size="18" />
          {{ t('yard.newEntry') }}
        </RouterLink>
      </template>
    </PageHeader>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        :title="t('dashboard.kpi.occupancy')"
        :value="t('map.percent', { value: occupancy.percent })"
        :hint="t('dashboard.kpi.occupancyHint', { occupied: occupancy.occupied, total: occupancy.total })"
        icon="parking"
        accent="brand"
      >
        <OccupancyBar :occupancy="occupancy" :show-legend="false" size="sm" />
      </KpiCard>
      <KpiCard
        :title="t('dashboard.kpi.entries')"
        :value="entries.length"
        :hint="t('dashboard.kpi.exitsHint', { count: exits.length }, exits.length)"
        icon="log-in"
        accent="success"
      />
      <KpiCard
        :title="t('dashboard.kpi.revenue')"
        :value="money(revenue)"
        :hint="t('dashboard.kpi.revenueHint')"
        icon="banknote"
        accent="warning"
      />
      <KpiCard
        :title="t('dashboard.kpi.avgStay')"
        :value="formatStay(avg)"
        :hint="t('dashboard.kpi.avgStayHint')"
        icon="timer"
        accent="info"
      />
    </div>

    <div class="mt-6 grid gap-6 xl:grid-cols-3">
      <section class="surface-card min-w-0 rounded-2xl border p-5 xl:col-span-2">
        <header class="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-heading">{{ t('dashboard.hourlyTitle') }}</h2>
            <p class="text-xs text-muted">{{ t('dashboard.hourlySubtitle') }}</p>
          </div>
          <span class="shrink-0 text-xs text-muted">
            {{ t('dashboard.capacity', { count: occupancy.total }, occupancy.total) }}
          </span>
        </header>
        <ApexChart type="area" :height="280" :series="hourlySeries" :options="hourlyOptions" />
      </section>

      <section class="surface-card min-w-0 rounded-2xl border p-5">
        <header class="mb-4">
          <h2 class="text-base font-semibold text-heading">{{ t('dashboard.revenueTitle') }}</h2>
          <p class="text-xs text-muted">{{ t('dashboard.revenueSubtitle') }}</p>
        </header>
        <ApexChart type="bar" :height="280" :series="revenueSeriesData" :options="revenueOptions" />
      </section>
    </div>

    <div class="mt-6 grid gap-6 xl:grid-cols-2">
      <!-- Veículos no pátio -->
      <section class="surface-card min-w-0 rounded-2xl border">
        <header class="flex items-center justify-between gap-3 border-b border-themed px-5 py-4">
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-heading">{{ t('dashboard.insideTitle') }}</h2>
            <p class="text-xs text-muted">{{ t('dashboard.insideCount', { count: inside.length }, inside.length) }}</p>
          </div>
          <RouterLink to="/app/patio" class="shrink-0 text-sm font-medium text-brand-600 hover:text-brand-700">
            {{ t('common.seeAll') }}
          </RouterLink>
        </header>
        <EmptyState
          v-if="inside.length === 0"
          icon="car"
          :title="t('dashboard.insideEmpty')"
          :description="t('dashboard.insideEmptyDesc')"
        />
        <ul v-else class="divide-y divide-themed">
          <li v-for="row in insideRows" :key="row.ticket.id" class="flex items-center gap-3 px-5 py-3">
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <PlateTag :plate="row.ticket.plate" size="sm" />
                <span
                  v-if="row.sub"
                  class="rounded-full bg-blue-light-50 px-2 py-0.5 text-[11px] font-medium text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500"
                >
                  {{ t('subscribers.badge') }}
                </span>
              </div>
              <p class="mt-1 truncate text-xs text-muted">
                {{ row.spot?.code }} · {{ t('yard.since', { time: formatTime(row.ticket.entryAt, locale) }) }}
              </p>
            </div>
            <div class="shrink-0 text-right">
              <VehicleTag :type="row.ticket.type" icon-only />
              <p class="mt-1 font-mono text-xs text-heading">{{ formatStay(stayMinutes(row.ticket.entryAt)) }}</p>
            </div>
          </li>
        </ul>
      </section>

      <!-- Saídas recentes -->
      <section class="surface-card min-w-0 rounded-2xl border">
        <header class="flex items-center justify-between gap-3 border-b border-themed px-5 py-4">
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-heading">{{ t('dashboard.exitsTitle') }}</h2>
            <p class="text-xs text-muted">{{ t('dashboard.exitsCount', { count: exits.length }, exits.length) }}</p>
          </div>
          <RouterLink to="/app/caixa" class="shrink-0 text-sm font-medium text-brand-600 hover:text-brand-700">
            {{ t('appNav.cash') }}
          </RouterLink>
        </header>
        <EmptyState
          v-if="exits.length === 0"
          icon="log-out"
          :title="t('dashboard.exitsEmpty')"
          :description="t('dashboard.exitsEmptyDesc')"
        />
        <ul v-else class="divide-y divide-themed">
          <li v-for="ticket in exits.slice(0, 6)" :key="ticket.id" class="flex items-center gap-3 px-5 py-3">
            <div class="min-w-0 flex-1">
              <PlateTag :plate="ticket.plate" size="sm" />
              <p class="mt-1 truncate text-xs text-muted">
                {{ formatStay(stayMinutes(ticket.entryAt, ticket.exitAt)) }} ·
                {{ t(`payMethod.${ticket.method ?? 'dinheiro'}`) }}
              </p>
            </div>
            <div class="shrink-0 text-right">
              <p class="text-sm font-semibold text-heading">
                {{ ticket.method === 'mensalista' ? t('charge.free') : money(ticket.amount ?? 0) }}
              </p>
              <p class="text-xs text-muted">{{ formatTime(ticket.exitAt ?? '', locale) }}</p>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { ApexOptions } from 'apexcharts'
import { usePageTitle } from '@/composables/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import {
  averageStay,
  entriesOfDay,
  exitsOfDay,
  formatStay,
  lotById,
  occupancyByHour,
  occupancyOfLot,
  openTickets,
  revenueOfDay,
  revenueSeries,
  spotById,
  stayMinutes,
  subscriberById,
} from '@/data/query'
import { formatCurrency, formatTime } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader.vue'
import ApexChart from '@/components/ui/ApexChart.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import IconBase from '@/components/ui/IconBase.vue'
import KpiCard from '@/components/pk/KpiCard.vue'
import OccupancyBar from '@/components/pk/OccupancyBar.vue'
import PlateTag from '@/components/pk/PlateTag.vue'
import VehicleTag from '@/components/pk/VehicleTag.vue'

const { t, locale } = useI18n()
usePageTitle(() => t('dashboard.title'))

const store = useParkingStore()
const desk = useDeskStore()

const lot = computed(() => lotById(store.lots, desk.lotId))
const money = (v: number) => formatCurrency(v, locale.value)

const occupancy = computed(() => occupancyOfLot(store.spots, store.tickets, desk.lotId))
const inside = computed(() =>
  openTickets(store.tickets, desk.lotId).sort((a, b) => b.entryAt.localeCompare(a.entryAt))
)
const insideRows = computed(() =>
  inside.value.slice(0, 6).map((ticket) => ({
    ticket,
    spot: spotById(store.spots, ticket.spotId),
    sub: ticket.subscriberId ? subscriberById(store.subscribers, ticket.subscriberId) : undefined,
  }))
)
const entries = computed(() => entriesOfDay(store.tickets, desk.lotId))
const exits = computed(() => exitsOfDay(store.tickets, desk.lotId))
const revenue = computed(() => revenueOfDay(store.tickets, desk.lotId))
const avg = computed(() => averageStay(store.tickets, desk.lotId))

const hourly = computed(() => occupancyByHour(store.tickets, desk.lotId))
const revenue14 = computed(() => revenueSeries(store.tickets, desk.lotId, 14))

const hourlySeries = computed(() => [
  { name: t('dashboard.vehiclesInside'), data: hourly.value.map((p) => p.value) },
])
const hourlyOptions = computed<ApexOptions>(() => ({
  xaxis: { categories: hourly.value.map((p) => p.label), tickAmount: 8 },
  yaxis: { max: Math.max(occupancy.value.total, ...hourly.value.map((p) => p.value)) },
  fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05 } },
  stroke: { curve: 'smooth', width: 2 },
}))

const revenueSeriesData = computed(() => [
  { name: t('dashboard.kpi.revenue'), data: revenue14.value.map((p) => p.value) },
])
const revenueOptions = computed<ApexOptions>(() => ({
  xaxis: { categories: revenue14.value.map((p) => p.label), tickAmount: 6 },
  plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
  yaxis: { labels: { formatter: (v: number) => money(v) } },
}))
</script>
