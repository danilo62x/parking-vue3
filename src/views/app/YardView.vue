<template>
  <div>
    <PageHeader :title="t('yard.title')" :subtitle="t('yard.subtitle', { lot: lot?.name ?? '' })" />

    <div class="grid gap-6 xl:grid-cols-[22rem_1fr]">
      <!-- ---------------- Entrada de veículo ---------------- -->
      <section class="surface-card min-w-0 self-start rounded-2xl border p-5 shadow-theme-sm">
        <header class="mb-5 flex items-center gap-3">
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-50 text-success-600 dark:bg-success-500/15"
          >
            <IconBase name="log-in" :size="20" />
          </span>
          <div class="min-w-0">
            <h2 class="text-base font-semibold text-heading">{{ t('yard.entryTitle') }}</h2>
            <p class="text-xs text-muted">{{ t('yard.entrySubtitle') }}</p>
          </div>
        </header>

        <div class="space-y-4">
          <PlateField :model-value="desk.draft.plate" :error="entryError || undefined" @update:model-value="onPlate" />

          <div
            v-if="draftSubscriber"
            class="flex items-start gap-2 rounded-lg bg-blue-light-50 px-3 py-2.5 text-xs text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500"
          >
            <IconBase name="ticket" :size="16" class-name="mt-0.5 shrink-0" />
            <span>{{ t('yard.subscriberFound', { name: draftSubscriber.name }) }}</span>
          </div>

          <div>
            <span class="mb-2 block text-sm font-medium text-heading">{{ t('yard.vehicleType') }}</span>
            <div class="grid grid-cols-4 gap-2">
              <button
                v-for="vt in VEHICLE_TYPES"
                :key="vt"
                type="button"
                :title="t(`vehicle.${vt}`)"
                :class="`flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-[11px] font-medium transition ${
                  desk.draft.type === vt
                    ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                    : 'border-themed text-muted hover:border-brand-300'
                }`"
                @click="desk.patchDraft({ type: vt, spotId: null })"
              >
                <IconBase :name="VEHICLE_ICON[vt]" :size="18" />
                <span class="w-full truncate text-center">{{ t(`vehicle.${vt}`) }}</span>
              </button>
            </div>
          </div>

          <div>
            <label for="spot" class="mb-2 block text-sm font-medium text-heading">{{ t('yard.spot') }}</label>
            <select
              id="spot"
              :value="desk.draft.spotId ?? ''"
              class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              @change="onSpotSelect"
            >
              <option value="">{{ t('yard.spotAuto') }}</option>
              <option v-for="s in freeSpots" :key="s.id" :value="s.id">
                {{ s.code }} — {{ t(`vehicle.${s.type}`) }} · {{ sectorOf(lot, s.sectorId)?.name }}
              </option>
            </select>

            <div
              v-if="chosenSpot"
              class="mt-2 flex items-center gap-2 rounded-lg bg-success-50 px-3 py-2.5 text-xs text-success-700 dark:bg-success-500/15 dark:text-success-500"
            >
              <IconBase name="check-circle" :size="16" class-name="shrink-0" />
              <span class="min-w-0">
                {{
                  desk.draft.spotId
                    ? t('yard.spotChosen', { spot: chosenSpot.code })
                    : t('yard.spotSuggested', {
                        spot: chosenSpot.code,
                        sector: sectorOf(lot, chosenSpot.sectorId)?.name ?? '',
                      })
                }}
              </span>
            </div>
            <div
              v-else
              class="mt-2 flex items-center gap-2 rounded-lg bg-error-50 px-3 py-2.5 text-xs text-error-600 dark:bg-error-500/15 dark:text-error-500"
            >
              <IconBase name="alert-triangle" :size="16" class-name="shrink-0" />
              <span class="min-w-0">{{ t('yard.errors.noSpot') }}</span>
            </div>
          </div>

          <div>
            <label for="note" class="mb-2 block text-sm font-medium text-heading">{{ t('yard.note') }}</label>
            <input
              id="note"
              :value="desk.draft.note"
              :placeholder="t('yard.notePlaceholder')"
              class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
              @input="desk.patchDraft({ note: ($event.target as HTMLInputElement).value })"
            />
          </div>

          <div class="flex gap-2">
            <button
              type="button"
              :disabled="!chosenSpot"
              class="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              @click="handleEnter"
            >
              <IconBase name="log-in" :size="18" />
              {{ t('yard.registerEntry') }}
            </button>
            <button
              type="button"
              class="flex h-11 items-center justify-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:text-heading"
              @click="clearDraft"
            >
              {{ t('common.clear') }}
            </button>
          </div>
        </div>
      </section>

      <!-- ---------------- Quem está dentro ---------------- -->
      <section class="min-w-0">
        <FilterBar
          :search="desk.search"
          :search-placeholder="t('yard.searchPlaceholder')"
          @update:search="desk.setSearch($event)"
        >
          <FilterSelect
            :value="desk.typeFilter"
            :label="t('yard.vehicleType')"
            @update:value="desk.setTypeFilter($event as VehicleType | 'todos')"
          >
            <option value="todos">{{ t('common.all') }}</option>
            <option v-for="vt in VEHICLE_TYPES" :key="vt" :value="vt">{{ t(`vehicle.${vt}`) }}</option>
          </FilterSelect>
          <template #action>
            <span class="text-sm whitespace-nowrap text-muted">
              {{ t('yard.insideCount', { count: filtered.length }, filtered.length) }}
            </span>
          </template>
        </FilterBar>

        <div v-if="filtered.length === 0" class="surface-card rounded-2xl border">
          <EmptyState icon="car" :title="t('yard.emptyTitle')" :description="t('yard.emptyDesc')">
            <template #action>
              <button
                type="button"
                class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
                @click="desk.clearFilters()"
              >
                {{ t('common.clearFilters') }}
              </button>
            </template>
          </EmptyState>
        </div>

        <div v-else class="surface-card overflow-hidden rounded-2xl border">
          <div class="overflow-x-auto">
            <table class="w-full min-w-[36rem] text-left text-sm">
              <thead>
                <tr class="border-b border-themed text-xs text-muted uppercase">
                  <th class="px-3 py-3 font-medium">{{ t('yard.plate') }}</th>
                  <th class="px-3 py-3 font-medium">{{ t('yard.spot') }}</th>
                  <th class="px-3 py-3 font-medium">{{ t('yard.typeShort') }}</th>
                  <th class="hidden px-3 py-3 font-medium 2xl:table-cell">{{ t('yard.entryAt') }}</th>
                  <th class="px-3 py-3 font-medium">{{ t('yard.stay') }}</th>
                  <th class="px-3 py-3 font-medium">{{ t('yard.due') }}</th>
                  <th class="px-3 py-3" />
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in rows" :key="row.ticket.id" class="border-b border-themed last:border-0">
                  <td class="px-3 py-3">
                    <div class="flex flex-wrap items-center gap-2">
                      <PlateTag :plate="row.ticket.plate" size="sm" />
                      <span
                        v-if="row.sub"
                        class="rounded-full bg-blue-light-50 px-2 py-0.5 text-[11px] font-medium text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500"
                      >
                        {{ t('subscribers.badge') }}
                      </span>
                    </div>
                  </td>
                  <td class="px-3 py-3 text-body">
                    <span class="font-medium text-heading">{{ row.spot?.code ?? '—' }}</span>
                    <span class="block text-xs text-muted">{{ sectorOf(lot, row.spot?.sectorId ?? -1)?.name ?? '' }}</span>
                  </td>
                  <td class="px-3 py-3"><VehicleTag :type="row.ticket.type" /></td>
                  <td class="hidden px-3 py-3 text-body 2xl:table-cell">
                    {{ formatTime(row.ticket.entryAt, locale) }}
                  </td>
                  <td class="px-3 py-3 font-mono text-body">
                    {{ formatStay(stayMinutes(row.ticket.entryAt, null, now)) }}
                  </td>
                  <td class="px-3 py-3 font-medium text-heading">
                    {{
                      row.charge.subscriber || row.charge.withinTolerance ? t('charge.free') : money(row.charge.total)
                    }}
                  </td>
                  <td class="px-3 py-3">
                    <div class="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        :title="t('yard.move')"
                        :aria-label="t('yard.move')"
                        class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-600"
                        @click="openMove(row.ticket)"
                      >
                        <IconBase name="move" :size="16" />
                      </button>
                      <button
                        type="button"
                        class="flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-medium text-white transition hover:bg-brand-600"
                        @click="openExit(row.ticket)"
                      >
                        <IconBase name="log-out" :size="15" />
                        {{ t('yard.exit') }}
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>

    <!-- ---------------- Modal de saída ---------------- -->
    <ModalBase
      :open="Boolean(exitTicket)"
      :title="t('yard.exitTitle')"
      :subtitle="exitTicket ? t('yard.exitSubtitle', { spot: spotById(store.spots, exitTicket.spotId)?.code ?? '' }) : ''"
      size="lg"
      @close="exitTicket = null"
    >
      <div v-if="exitTicket && exitCharge" class="grid gap-5 sm:grid-cols-2">
        <div class="min-w-0 space-y-3">
          <div class="flex flex-wrap items-center gap-2">
            <PlateTag :plate="exitTicket.plate" />
            <VehicleTag :type="exitTicket.type" />
          </div>
          <dl class="space-y-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-muted">{{ t('yard.entryAt') }}</dt>
              <dd class="text-heading">{{ formatTime(exitTicket.entryAt, locale) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted">{{ t('yard.stay') }}</dt>
              <dd class="font-mono text-heading">{{ formatStay(exitCharge.minutes) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-muted">{{ t('yard.spot') }}</dt>
              <dd class="text-heading">{{ spotById(store.spots, exitTicket.spotId)?.code ?? '—' }}</dd>
            </div>
          </dl>

          <div>
            <span class="mb-2 block text-sm font-medium text-heading">{{ t('yard.method') }}</span>
            <p
              v-if="exitTicket.subscriberId !== null"
              class="rounded-lg bg-blue-light-50 px-3 py-2.5 text-xs text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500"
            >
              {{ t('yard.methodSubscriber') }}
            </p>
            <div v-else class="grid grid-cols-2 gap-2">
              <button
                v-for="m in CASH_METHODS"
                :key="m"
                type="button"
                :class="`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                  method === m
                    ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                    : 'border-themed text-muted hover:border-brand-300'
                }`"
                @click="method = m"
              >
                <IconBase :name="METHOD_ICON[m]" :size="15" />
                <span class="truncate">{{ t(`payMethod.${m}`) }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="min-w-0">
          <ChargeBreakdown :charge="exitCharge" :rate="rateFor(store.rates, exitTicket.lotId, exitTicket.type)" />
        </div>
      </div>

      <template #footer="{ close }">
        <button
          type="button"
          class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:text-heading"
          @click="close"
        >
          {{ t('common.cancel') }}
        </button>
        <button
          type="button"
          class="flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="confirmExit"
        >
          <IconBase name="check" :size="16" />
          {{ t('yard.confirmExit') }}
        </button>
      </template>
    </ModalBase>

    <!-- ---------------- Modal de troca de vaga ---------------- -->
    <ModalBase
      :open="Boolean(moveTarget)"
      :title="t('yard.moveTitle')"
      :subtitle="moveTarget ? t('yard.moveSubtitle', { plate: moveTarget.plate }) : ''"
      @close="moveTarget = null"
    >
      <label for="move-spot" class="mb-2 block text-sm font-medium text-heading">{{ t('yard.newSpot') }}</label>
      <select
        id="move-spot"
        v-model="moveSpotId"
        class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
      >
        <option value="">{{ t('yard.chooseSpot') }}</option>
        <option v-for="s in freeSpots" :key="s.id" :value="s.id">
          {{ s.code }} — {{ t(`vehicle.${s.type}`) }} · {{ sectorOf(lot, s.sectorId)?.name }}
        </option>
      </select>
      <p v-if="freeSpots.length === 0" class="mt-2 text-xs text-error-500">{{ t('yard.errors.noSpot') }}</p>

      <template #footer="{ close }">
        <button
          type="button"
          class="rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:text-heading"
          @click="close"
        >
          {{ t('common.cancel') }}
        </button>
        <button
          type="button"
          :disabled="moveSpotId === ''"
          class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-50"
          @click="confirmMove"
        >
          {{ t('yard.confirmMove') }}
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useNow } from '@/composables/useNow'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { useUiStore } from '@/stores/ui'
import {
  CASH_METHODS,
  computeCharge,
  effectiveState,
  formatStay,
  lotById,
  normalizePlate,
  openTickets,
  rateFor,
  sectorOf,
  spotById,
  spotsOfLot,
  stayMinutes,
  subscriberByPlate,
  subscriberById,
  suggestSpot,
} from '@/data/query'
import { formatCurrency, formatTime } from '@/lib/format'
import { METHOD_ICON, VEHICLE_ICON, VEHICLE_TYPES } from '@/lib/parking'
import type { PayMethod, Ticket, VehicleType } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import IconBase from '@/components/ui/IconBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import PlateField from '@/components/pk/PlateField.vue'
import PlateTag from '@/components/pk/PlateTag.vue'
import VehicleTag from '@/components/pk/VehicleTag.vue'
import ChargeBreakdown from '@/components/pk/ChargeBreakdown.vue'

const { t, locale } = useI18n()
usePageTitle(() => t('yard.title'))
const now = useNow(30000)

const store = useParkingStore()
const desk = useDeskStore()
const ui = useUiStore()

const entryError = ref('')
const exitTicket = ref<Ticket | null>(null)
const method = ref<PayMethod>('pix')
const moveTarget = ref<Ticket | null>(null)
const moveSpotId = ref<number | ''>('')

const lot = computed(() => lotById(store.lots, desk.lotId))
const money = (v: number) => formatCurrency(v, locale.value)

const inside = computed(() =>
  openTickets(store.tickets, desk.lotId).sort((a, b) => b.entryAt.localeCompare(a.entryAt))
)

const filtered = computed(() => {
  const q = normalizePlate(desk.search)
  return inside.value.filter((ticket) => {
    const matchesPlate = !q || normalizePlate(ticket.plate).includes(q)
    const matchesType = desk.typeFilter === 'todos' || ticket.type === desk.typeFilter
    return matchesPlate && matchesType
  })
})

const rows = computed(() =>
  filtered.value.map((ticket) => {
    const sub = ticket.subscriberId ? subscriberById(store.subscribers, ticket.subscriberId) : undefined
    return {
      ticket,
      sub,
      spot: spotById(store.spots, ticket.spotId),
      charge: computeCharge({
        rate: rateFor(store.rates, ticket.lotId, ticket.type),
        entryAt: ticket.entryAt,
        exitAt: null,
        isSubscriber: Boolean(sub),
        now: now.value,
      }),
    }
  })
)

// A vaga sugerida é sempre recalculada: livre, compatível e mais próxima.
const suggestion = computed(() =>
  suggestSpot(store.spots, store.tickets, desk.lotId, desk.draft.type, lot.value)
)

const chosenSpot = computed(() =>
  desk.draft.spotId ? spotById(store.spots, desk.draft.spotId) : suggestion.value
)

const draftSubscriber = computed(() =>
  desk.draft.plate.length >= 7 ? subscriberByPlate(store.subscribers, desk.draft.plate) : undefined
)

const freeSpots = computed(() =>
  spotsOfLot(store.spots, desk.lotId).filter((s) => effectiveState(s, store.tickets) === 'livre')
)

const exitCharge = computed(() =>
  exitTicket.value
    ? computeCharge({
        rate: rateFor(store.rates, exitTicket.value.lotId, exitTicket.value.type),
        entryAt: exitTicket.value.entryAt,
        exitAt: null,
        isSubscriber: exitTicket.value.subscriberId !== null,
        now: now.value,
      })
    : null
)

function onPlate(value: string) {
  desk.patchDraft({ plate: value })
  entryError.value = ''
}

function onSpotSelect(e: Event) {
  const value = (e.target as HTMLSelectElement).value
  desk.patchDraft({ spotId: value ? Number(value) : null })
}

function clearDraft() {
  desk.resetDraft()
  entryError.value = ''
}

// ---- Entrada -----------------------------------------------------------
function handleEnter() {
  entryError.value = ''
  const result = store.enterVehicle({
    lotId: desk.lotId,
    plate: desk.draft.plate,
    type: desk.draft.type,
    spotId: desk.draft.spotId,
    note: desk.draft.note,
  })
  if (!result.ok) {
    const message = t(`yard.errors.${result.error ?? 'invalidPlate'}`)
    entryError.value = message
    if (result.error === 'noSpot') {
      ui.notifyWarning(t('yard.errors.noSpotToast', { type: t(`vehicle.${desk.draft.type}`) }))
    } else {
      ui.notifyError(message)
    }
    return
  }
  ui.notifySuccess(t('yard.entrySuccess', { plate: result.ticket!.plate, spot: result.spot!.code }))
  desk.resetDraft()
}

// ---- Saída -------------------------------------------------------------
function openExit(ticket: Ticket) {
  exitTicket.value = ticket
  method.value = ticket.subscriberId !== null ? 'mensalista' : 'pix'
}

function confirmExit() {
  if (!exitTicket.value) return
  const result = store.exitVehicle(exitTicket.value.id, method.value)
  if (!result.ok) {
    ui.notifyError(t('yard.exitError'))
    return
  }
  const closed = result.ticket!
  if (closed.method === 'mensalista') {
    ui.notifySuccess(t('yard.exitSubscriber', { plate: closed.plate }))
  } else {
    ui.notifySuccess(t('yard.exitSuccess', { plate: closed.plate, value: money(closed.amount ?? 0) }))
  }
  exitTicket.value = null
}

// ---- Trocar de vaga ----------------------------------------------------
function openMove(ticket: Ticket) {
  moveTarget.value = ticket
  moveSpotId.value = ''
}

function confirmMove() {
  if (!moveTarget.value || moveSpotId.value === '') return
  const ok = store.moveTicket(moveTarget.value.id, Number(moveSpotId.value))
  if (!ok) {
    ui.notifyError(t('yard.moveError'))
    return
  }
  const spot = spotById(store.spots, Number(moveSpotId.value))
  ui.notifySuccess(t('yard.moveSuccess', { plate: moveTarget.value.plate, spot: spot?.code ?? '' }))
  moveTarget.value = null
  moveSpotId.value = ''
}
</script>
