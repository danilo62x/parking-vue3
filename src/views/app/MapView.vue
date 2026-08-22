<template>
  <div>
    <PageHeader :title="t('map.title')" :subtitle="t('map.subtitle', { lot: lot?.name ?? '' })" />

    <div class="surface-card mb-5 rounded-2xl border p-4">
      <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div class="min-w-0 flex-1">
          <OccupancyBar :occupancy="occupancy" />
        </div>
        <div class="shrink-0">
          <FilterSelect
            :value="String(desk.sectorFilter)"
            :label="t('map.sectorFilter')"
            @update:value="desk.setSectorFilter($event === 'todos' ? 'todos' : Number($event))"
          >
            <option value="todos">{{ t('common.all') }}</option>
            <option v-for="sector in lot?.sectors ?? []" :key="sector.id" :value="sector.id">
              {{ sector.name }} — {{ t(`map.floor.${floorKey(sector.floor).key}`, floorKey(sector.floor).params) }}
            </option>
          </FilterSelect>
        </div>
      </div>
      <div class="mt-4 border-t border-themed pt-4">
        <SpotLegend
          :model-value="desk.stateFilter"
          interactive
          @update:model-value="desk.setStateFilter($event)"
        />
      </div>
    </div>

    <div v-if="!visibleLot || lotSpots.length === 0" class="surface-card rounded-2xl border">
      <EmptyState icon="grid" :title="t('map.emptyTitle')" :description="t('map.emptyDesc')" />
    </div>

    <!-- O mapa rola dentro do próprio contêiner, nunca empurrando a página. -->
    <div v-else class="max-h-[70vh] overflow-y-auto pr-1">
      <SpotMap
        :lot="visibleLot"
        :spots="lotSpots"
        :tickets="store.tickets"
        :highlight="desk.stateFilter"
        :selected-id="current?.id ?? null"
        selectable
        @select="selected = $event"
      />
    </div>

    <!-- ---------------- Detalhe da vaga ---------------- -->
    <Drawer
      :open="Boolean(current)"
      :title="current ? t('map.spotTitle', { code: current.code }) : ''"
      :subtitle="
        current
          ? `${t('map.sector', { name: sectorOf(lot, current.sectorId)?.name ?? '' })} · ${t(
              `vehicle.${current.type}`
            )}`
          : ''
      "
      @close="selected = null"
    >
      <div v-if="current && currentState" class="space-y-5">
        <div class="flex items-center gap-3">
          <span
            :class="`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border text-sm font-bold ${SPOT_STATE_STYLE[currentState].chip}`"
          >
            {{ current.code }}
          </span>
          <div class="min-w-0">
            <span
              :class="`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${SPOT_STATE_STYLE[currentState].badge}`"
            >
              <span :class="`h-1.5 w-1.5 rounded-full ${SPOT_STATE_STYLE[currentState].dot}`" />
              {{ t(`spotState.${currentState}`) }}
            </span>
            <p class="mt-1 truncate text-xs text-muted">
              {{ t(`map.floor.${currentFloor.key}`, currentFloor.params) }}
            </p>
          </div>
        </div>

        <section v-if="currentTicket && currentCharge" class="rounded-xl border border-themed p-4">
          <h3 class="mb-3 text-sm font-semibold text-heading">{{ t('map.currentVehicle') }}</h3>
          <div class="flex flex-wrap items-center gap-2">
            <PlateTag :plate="currentTicket.plate" />
            <VehicleTag :type="currentTicket.type" />
          </div>
          <dl class="mt-3 space-y-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-muted">{{ t('yard.entryAt') }}</dt>
              <dd class="text-heading">{{ formatDateTime(currentTicket.entryAt, locale) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted">{{ t('yard.stay') }}</dt>
              <dd class="font-mono text-heading">{{ formatStay(stayMinutes(currentTicket.entryAt, null, now)) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted">{{ t('yard.due') }}</dt>
              <dd class="font-semibold text-heading">
                {{
                  currentCharge.subscriber || currentCharge.withinTolerance
                    ? t('charge.free')
                    : money(currentCharge.total)
                }}
              </dd>
            </div>
          </dl>
        </section>

        <section v-if="currentSub" class="rounded-xl border border-themed p-4">
          <h3 class="mb-2 text-sm font-semibold text-heading">{{ t('map.fixedSpot') }}</h3>
          <p class="text-sm text-body">{{ currentSub.name }}</p>
          <p class="mt-1 text-xs text-muted">
            {{ t(`plans.planNames.${currentSub.plan}`) }} · {{ money(currentSub.price) }}
          </p>
        </section>

        <p
          v-if="currentState === 'livre'"
          class="rounded-xl bg-success-50 px-4 py-3 text-sm text-success-700 dark:bg-success-500/15 dark:text-success-500"
        >
          {{ t('map.freeHint') }}
        </p>
        <p
          v-if="currentState === 'bloqueada'"
          class="rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300"
        >
          {{ t('map.blockedHint') }}
        </p>
      </div>

      <template v-if="current" #footer>
        <div class="flex flex-wrap gap-2">
          <button
            v-if="currentState === 'livre'"
            type="button"
            class="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="registerEntryHere(current)"
          >
            <IconBase name="log-in" :size="16" />
            {{ t('map.entryHere') }}
          </button>
          <button
            v-if="currentState === 'ocupada'"
            type="button"
            class="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            @click="goToExit"
          >
            <IconBase name="log-out" :size="16" />
            {{ t('map.goToExit') }}
          </button>
          <button
            v-if="currentState === 'reservada'"
            type="button"
            class="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:text-heading"
            @click="release(current)"
          >
            <IconBase name="unlock" :size="16" />
            {{ t('map.release') }}
          </button>
          <button
            v-if="currentState !== 'ocupada'"
            type="button"
            class="flex h-10 items-center justify-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:text-heading"
            @click="toggleBlock(current)"
          >
            <IconBase :name="currentState === 'bloqueada' ? 'unlock' : 'lock'" :size="16" />
            {{ currentState === 'bloqueada' ? t('map.unblock') : t('map.block') }}
          </button>
        </div>
      </template>
    </Drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { useUiStore } from '@/stores/ui'
import {
  computeCharge,
  effectiveState,
  formatStay,
  lotById,
  occupancyOfLot,
  rateFor,
  sectorOf,
  spotsOfLot,
  stayMinutes,
  subscriberById,
  ticketOnSpot,
} from '@/data/query'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { SPOT_STATE_STYLE, floorKey } from '@/lib/parking'
import type { Spot } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Drawer from '@/components/ui/Drawer.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import SpotMap from '@/components/pk/SpotMap.vue'
import SpotLegend from '@/components/pk/SpotLegend.vue'
import OccupancyBar from '@/components/pk/OccupancyBar.vue'
import PlateTag from '@/components/pk/PlateTag.vue'
import VehicleTag from '@/components/pk/VehicleTag.vue'

const { t, locale } = useI18n()
usePageTitle(() => t('map.title'))
const router = useRouter()
const now = useNow(30000)

const store = useParkingStore()
const desk = useDeskStore()
const ui = useUiStore()

const selected = ref<Spot | null>(null)

const lot = computed(() => lotById(store.lots, desk.lotId))
const money = (v: number) => formatCurrency(v, locale.value)

const visibleLot = computed(() => {
  if (!lot.value) return null
  if (desk.sectorFilter === 'todos') return lot.value
  return { ...lot.value, sectors: lot.value.sectors.filter((s) => s.id === desk.sectorFilter) }
})

const lotSpots = computed(() => spotsOfLot(store.spots, desk.lotId))
const occupancy = computed(() => occupancyOfLot(store.spots, store.tickets, desk.lotId))

const current = computed(() => (selected.value ? store.spots.find((s) => s.id === selected.value!.id) ?? null : null))
const currentState = computed(() => (current.value ? effectiveState(current.value, store.tickets) : null))
const currentTicket = computed(() => (current.value ? ticketOnSpot(store.tickets, current.value.id) : undefined))
const currentSub = computed(() =>
  current.value?.subscriberId != null ? subscriberById(store.subscribers, current.value.subscriberId) : undefined
)
const currentFloor = computed(() => floorKey(sectorOf(lot.value, current.value?.sectorId ?? -1)?.floor ?? 0))
const currentCharge = computed(() =>
  currentTicket.value
    ? computeCharge({
        rate: rateFor(store.rates, currentTicket.value.lotId, currentTicket.value.type),
        entryAt: currentTicket.value.entryAt,
        exitAt: null,
        isSubscriber: currentTicket.value.subscriberId !== null,
        now: now.value,
      })
    : null
)

function registerEntryHere(spot: Spot) {
  desk.patchDraft({ spotId: spot.id, type: spot.type })
  selected.value = null
  router.push('/app/patio')
}

function goToExit() {
  selected.value = null
  router.push('/app/patio')
}

function release(spot: Spot) {
  store.setSpotState(spot.id, 'livre')
  ui.notifySuccess(t('map.released', { code: spot.code }))
}

function toggleBlock(spot: Spot) {
  const wasBlocked = currentState.value === 'bloqueada'
  store.toggleBlock(spot.id)
  ui.notifySuccess(
    wasBlocked ? t('map.unblocked', { code: spot.code }) : t('map.blocked', { code: spot.code })
  )
}
</script>
