<template>
  <div>
    <PageHeader :title="t('rates.title')" :subtitle="t('rates.subtitle', { lot: lot?.name ?? '' })" />

    <RateTable :rates="lotRates">
      <template #action="{ rate }">
        <button
          type="button"
          class="flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:border-brand-500 hover:text-brand-600"
          @click="editing = { ...rate }"
        >
          <IconBase name="edit" :size="15" />
          {{ t('common.edit') }}
        </button>
      </template>
    </RateTable>

    <section class="mt-6 grid gap-6 lg:grid-cols-2">
      <div class="surface-card min-w-0 rounded-2xl border p-5">
        <h2 class="text-base font-semibold text-heading">{{ t('rates.simulatorTitle') }}</h2>
        <p class="mt-1 mb-5 text-sm text-muted">{{ t('rates.simulatorSubtitle') }}</p>

        <div class="space-y-4">
          <label class="block">
            <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('yard.vehicleType') }}</span>
            <select
              v-model="simType"
              class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
            >
              <option v-for="vt in VEHICLE_TYPES" :key="vt" :value="vt">{{ t(`vehicle.${vt}`) }}</option>
            </select>
          </label>

          <div>
            <div class="mb-2 flex items-center justify-between gap-3">
              <span class="text-sm font-medium text-heading">{{ t('rates.stayLabel') }}</span>
              <span class="font-mono text-sm text-brand-600">
                {{ t('rates.minutes', { count: simMinutes }, simMinutes) }}
              </span>
            </div>
            <input
              :value="simMinutes"
              type="range"
              :min="5"
              :max="2900"
              :step="5"
              :aria-label="t('rates.stayLabel')"
              class="w-full"
              @input="simMinutes = Number(($event.target as HTMLInputElement).value)"
            />
            <div class="mt-3 flex flex-wrap gap-2">
              <button
                v-for="p in PRESETS"
                :key="p"
                type="button"
                :class="`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  simMinutes === p
                    ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                    : 'border-themed text-muted hover:text-heading'
                }`"
                @click="simMinutes = p"
              >
                {{ t('rates.minutes', { count: p }, p) }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="surface-card min-w-0 rounded-2xl border p-5">
        <h2 class="mb-4 text-base font-semibold text-heading">{{ t('charge.title') }}</h2>
        <ChargeBreakdown :charge="simulation" :rate="rateFor(store.rates, desk.lotId, simType)" bare />
      </div>
    </section>

    <p class="mt-4 text-xs text-muted">{{ t('rates.footnote') }}</p>

    <!-- ---------------- Edição ---------------- -->
    <ModalBase
      :open="Boolean(editing)"
      :title="editing ? t('rates.editTitle', { type: t(`vehicle.${editing.type}`) }) : ''"
      :subtitle="t('rates.editSubtitle')"
      size="lg"
      @close="editing = null"
    >
      <div v-if="editing" class="grid gap-4 sm:grid-cols-2">
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('rates.firstPeriod') }}</span>
          <div class="relative">
            <input
              :value="editing.firstPeriodMin"
              type="number"
              :min="0"
              :step="5"
              class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 pr-12 text-sm text-body"
              @input="editing.firstPeriodMin = num($event)"
            />
            <span class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">
              {{ t('common.minShort') }}
            </span>
          </div>
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('rates.firstPrice') }}</span>
          <input
            :value="editing.firstPrice"
            type="number"
            :min="0"
            :step="0.5"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 pr-12 text-sm text-body"
            @input="editing.firstPrice = num($event)"
          />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('rates.extraPeriod') }}</span>
          <div class="relative">
            <input
              :value="editing.extraPeriodMin"
              type="number"
              :min="0"
              :step="5"
              class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 pr-12 text-sm text-body"
              @input="editing.extraPeriodMin = num($event)"
            />
            <span class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">
              {{ t('common.minShort') }}
            </span>
          </div>
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('rates.extraPrice') }}</span>
          <input
            :value="editing.extraPrice"
            type="number"
            :min="0"
            :step="0.5"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 pr-12 text-sm text-body"
            @input="editing.extraPrice = num($event)"
          />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('rates.tolerance') }}</span>
          <div class="relative">
            <input
              :value="editing.toleranceMin"
              type="number"
              :min="0"
              :step="5"
              class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 pr-12 text-sm text-body"
              @input="editing.toleranceMin = num($event)"
            />
            <span class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">
              {{ t('common.minShort') }}
            </span>
          </div>
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('rates.daily') }}</span>
          <input
            :value="editing.dailyMax"
            type="number"
            :min="0"
            :step="1"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 pr-12 text-sm text-body"
            @input="editing.dailyMax = num($event)"
          />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('rates.night') }}</span>
          <input
            :value="editing.nightExtra"
            type="number"
            :min="0"
            :step="1"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 pr-12 text-sm text-body"
            @input="editing.nightExtra = num($event)"
          />
        </label>
        <div class="flex items-end">
          <p class="text-xs text-muted">{{ t('rates.editHint', { value: money(editing.dailyMax) }) }}</p>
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
          class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="saveRate"
        >
          {{ t('common.save') }}
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { useUiStore } from '@/stores/ui'
import { computeCharge, lotById, rateFor } from '@/data/query'
import { formatCurrency } from '@/lib/format'
import { VEHICLE_TYPES } from '@/lib/parking'
import type { Rate, VehicleType } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import IconBase from '@/components/ui/IconBase.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import RateTable from '@/components/pk/RateTable.vue'
import ChargeBreakdown from '@/components/pk/ChargeBreakdown.vue'

const PRESETS = [10, 45, 90, 240, 600, 1500, 2900]

const { t, locale } = useI18n()
usePageTitle(() => t('rates.title'))

const store = useParkingStore()
const desk = useDeskStore()
const ui = useUiStore()

const editing = ref<Rate | null>(null)
const simType = ref<VehicleType>('carro')
const simMinutes = ref(90)

const lot = computed(() => lotById(store.lots, desk.lotId))
const money = (v: number) => formatCurrency(v, locale.value)
const lotRates = computed(() => store.rates.filter((r) => r.lotId === desk.lotId))

// A simulação usa exatamente a mesma função da saída de veículo.
const simulation = computed(() => {
  const entry = new Date(Date.now() - simMinutes.value * 60000)
  return computeCharge({
    rate: rateFor(store.rates, desk.lotId, simType.value),
    entryAt: entry.toISOString(),
    exitAt: new Date().toISOString(),
  })
})

const num = (e: Event) => Number((e.target as HTMLInputElement).value)

function saveRate() {
  if (!editing.value) return
  store.updateRate(editing.value.id, editing.value)
  ui.notifySuccess(t('rates.saved', { type: t(`vehicle.${editing.value.type}`) }))
  editing.value = null
}
</script>
