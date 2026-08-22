<template>
  <div>
    <PageHeader :title="t('settings.title')" :subtitle="t('settings.subtitle')" />

    <Tabs v-model="tab" :tabs="tabs">
      <template #default="{ index }">
        <!-- ---------------- Perfil ---------------- -->
        <div v-if="index === 0" class="grid gap-6 lg:grid-cols-2">
          <div class="surface-card min-w-0 rounded-2xl border p-5">
            <h3 class="mb-4 text-base font-semibold text-heading">{{ t('settings.profileTitle') }}</h3>
            <div class="space-y-4">
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('contact.name') }}</span>
                <input v-model="name" :class="input" />
              </label>
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('contact.email') }}</span>
                <input v-model="email" type="email" :class="input" />
              </label>
              <label class="block">
                <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('settings.role') }}</span>
                <input v-model="role" :class="input" />
              </label>
              <button
                type="button"
                class="flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
                @click="saveProfile"
              >
                <IconBase name="check" :size="18" />
                {{ t('common.save') }}
              </button>
            </div>
          </div>

          <div class="surface-card min-w-0 rounded-2xl border p-5">
            <h3 class="mb-4 text-base font-semibold text-heading">{{ t('settings.prefsTitle') }}</h3>
            <ul class="divide-y divide-themed">
              <li class="flex items-center justify-between gap-3 py-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-heading">{{ t('settings.alerts') }}</p>
                  <p class="text-xs text-muted">{{ t('settings.alertsHint') }}</p>
                </div>
                <SwitchToggle v-model="alerts" />
              </li>
              <li class="flex items-center justify-between gap-3 py-3">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-heading">{{ t('settings.autoPrint') }}</p>
                  <p class="text-xs text-muted">{{ t('settings.autoPrintHint') }}</p>
                </div>
                <SwitchToggle v-model="autoPrint" />
              </li>
            </ul>
          </div>
        </div>

        <!-- ---------------- Unidade ---------------- -->
        <div v-else-if="index === 1" class="grid gap-6 lg:grid-cols-2">
          <div class="surface-card min-w-0 rounded-2xl border p-5">
            <h3 class="mb-4 text-base font-semibold text-heading">{{ t('settings.lotTitle') }}</h3>
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('appNav.lot') }}</span>
              <select
                :value="desk.lotId"
                :class="input"
                @change="desk.setLot(Number(($event.target as HTMLSelectElement).value))"
              >
                <option v-for="l in store.lots" :key="l.id" :value="l.id">{{ l.name }}</option>
              </select>
            </label>
            <dl v-if="lot" class="mt-5 space-y-3 text-sm">
              <div class="flex justify-between gap-3">
                <dt class="text-muted">{{ t('settings.address') }}</dt>
                <dd class="min-w-0 truncate text-right text-heading">{{ lot.address }}</dd>
              </div>
              <div class="flex justify-between gap-3">
                <dt class="text-muted">{{ t('settings.city') }}</dt>
                <dd class="text-heading">{{ lot.city }}</dd>
              </div>
              <div class="flex justify-between gap-3">
                <dt class="text-muted">{{ t('settings.hours') }}</dt>
                <dd class="text-heading">{{ lot.openTime }} — {{ lot.closeTime }}</dd>
              </div>
              <div class="flex justify-between gap-3">
                <dt class="text-muted">{{ t('contact.phone') }}</dt>
                <dd class="text-heading">{{ lot.phone }}</dd>
              </div>
            </dl>
            <div class="mt-5 border-t border-themed pt-4">
              <p class="mb-2 text-xs font-medium text-muted uppercase">{{ t('lots.occupancyNow') }}</p>
              <OccupancyBar :occupancy="occupancy" />
            </div>
          </div>

          <div class="surface-card min-w-0 rounded-2xl border p-5">
            <h3 class="mb-4 text-base font-semibold text-heading">{{ t('settings.capacityTitle') }}</h3>
            <ul class="space-y-3">
              <li v-for="vt in shownTypes" :key="vt" class="flex items-center gap-3">
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-500 dark:bg-brand-500/15"
                >
                  <IconBase :name="VEHICLE_ICON[vt]" :size="17" />
                </span>
                <span class="min-w-0 flex-1 truncate text-sm text-body">{{ t(`vehicle.${vt}`) }}</span>
                <span class="shrink-0 text-sm font-semibold text-heading">{{ byType[vt] }}</span>
              </li>
            </ul>
            <div class="mt-5 flex items-end justify-between gap-3 border-t border-themed pt-4">
              <span class="text-sm text-muted">{{ t('settings.totalSpots') }}</span>
              <span class="text-title-sm font-bold text-heading">{{ lotSpots.length }}</span>
            </div>
          </div>
        </div>

        <!-- ---------------- Setores e vagas ---------------- -->
        <div v-else-if="index === 2" class="space-y-4">
          <div v-for="row in sectorRows" :key="row.sector.id" class="surface-card rounded-2xl border p-5">
            <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="min-w-0">
                <h3 class="text-base font-semibold text-heading">
                  {{ t('map.sector', { name: row.sector.name }) }}
                </h3>
                <p class="text-xs text-muted">
                  {{ t(`map.floor.${row.floor.key}`, row.floor.params) }} ·
                  {{ t('map.spotsTotal', { count: row.sector.spotCount }, row.sector.spotCount) }}
                </p>
              </div>
              <div class="w-full sm:w-64">
                <OccupancyBar :occupancy="row.occ" size="sm" />
              </div>
            </div>
            <div class="mt-4 flex flex-wrap gap-2 border-t border-themed pt-4">
              <span
                v-for="cell in row.cells"
                :key="cell.state"
                :class="`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${SPOT_STATE_STYLE[cell.state].badge}`"
              >
                <span :class="`h-1.5 w-1.5 rounded-full ${SPOT_STATE_STYLE[cell.state].dot}`" />
                {{ t(`spotState.${cell.state}`) }}: {{ cell.value }}
              </span>
            </div>
          </div>
          <p class="text-xs text-muted">{{ t('settings.sectorsHint') }}</p>
        </div>

        <!-- ---------------- Aparência ---------------- -->
        <div v-else class="grid gap-6 lg:grid-cols-2">
          <div class="surface-card min-w-0 rounded-2xl border p-5">
            <h3 class="mb-4 text-base font-semibold text-heading">{{ t('settings.themeTitle') }}</h3>
            <div class="grid grid-cols-2 gap-3">
              <button
                v-for="option in THEMES"
                :key="option.key"
                type="button"
                :class="`flex flex-col items-center gap-2 rounded-xl border px-4 py-5 text-sm font-medium transition ${
                  ui.darkMode === option.value
                    ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                    : 'border-themed text-muted hover:border-brand-300'
                }`"
                @click="ui.setDarkMode(option.value)"
              >
                <IconBase :name="option.icon" :size="22" />
                {{ t(`settings.themes.${option.key}`) }}
              </button>
            </div>
          </div>

          <div class="surface-card min-w-0 rounded-2xl border p-5">
            <h3 class="mb-4 text-base font-semibold text-heading">{{ t('settings.languageTitle') }}</h3>
            <div class="space-y-2">
              <button
                v-for="lang in LANGUAGES"
                :key="lang.code"
                type="button"
                :class="`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  locale === lang.code
                    ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                    : 'border-themed text-body hover:border-brand-300'
                }`"
                @click="setLanguage(lang.code)"
              >
                <span aria-hidden>{{ lang.flag }}</span>
                <span class="min-w-0 flex-1 truncate text-left">{{ lang.label }}</span>
                <IconBase v-if="locale === lang.code" name="check" :size="16" />
              </button>
            </div>
          </div>

          <div class="surface-card min-w-0 rounded-2xl border p-5 lg:col-span-2">
            <h3 class="mb-1 text-base font-semibold text-heading">{{ t('settings.dataTitle') }}</h3>
            <p class="mb-4 text-sm text-muted">{{ t('settings.dataDesc') }}</p>
            <div class="flex flex-wrap gap-3">
              <button
                type="button"
                class="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:text-heading"
                @click="ui.openCookieBanner()"
              >
                <IconBase name="cookie" :size="16" />
                {{ t('settings.cookiePrefs') }}
              </button>
              <button
                type="button"
                class="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-error-600 transition hover:border-error-500"
                @click="confirmReset = true"
              >
                <IconBase name="refresh-cw" :size="16" />
                {{ t('settings.reset') }}
              </button>
            </div>
          </div>
        </div>
      </template>
    </Tabs>

    <ModalBase
      :open="confirmReset"
      :title="t('settings.resetTitle')"
      :subtitle="t('settings.resetSubtitle')"
      size="sm"
      @close="confirmReset = false"
    >
      <p class="text-sm text-body">{{ t('settings.resetConfirm') }}</p>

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
          class="rounded-lg bg-error-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-error-600"
          @click="doReset"
        >
          {{ t('settings.reset') }}
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePageTitle } from '@/composables/usePageTitle'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useParkingStore } from '@/stores/parking'
import { useDeskStore } from '@/stores/desk'
import { LANGUAGES, setLanguage } from '@/i18n'
import { countByType, lotById, occupancyOfLot, occupancyOfSector, spotsOfLot } from '@/data/query'
import { SPOT_STATE_STYLE, VEHICLE_ICON, VEHICLE_TYPES, floorKey } from '@/lib/parking'
import type { SpotState } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import IconBase from '@/components/ui/IconBase.vue'
import Tabs from '@/components/ui/Tabs.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import OccupancyBar from '@/components/pk/OccupancyBar.vue'

const SECTOR_STATES: SpotState[] = ['livre', 'ocupada', 'mensalista', 'reservada', 'bloqueada']
const THEMES = [
  { value: false, icon: 'sun', key: 'light' },
  { value: true, icon: 'moon', key: 'dark' },
]

const { t, locale } = useI18n()
usePageTitle(() => t('settings.title'))

const auth = useAuthStore()
const ui = useUiStore()
const store = useParkingStore()
const desk = useDeskStore()

const tab = ref(0)
const name = ref(auth.user?.name ?? '')
const email = ref(auth.user?.email ?? '')
const role = ref(auth.user?.role ?? '')
const alerts = ref(true)
const autoPrint = ref(false)
const confirmReset = ref(false)

const input = 'focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body'

const tabs = computed(() => [
  { label: t('settings.tabProfile'), icon: 'user' },
  { label: t('settings.tabLot'), icon: 'map-pin' },
  { label: t('settings.tabSectors'), icon: 'grid' },
  { label: t('settings.tabAppearance'), icon: 'palette' },
])

const lot = computed(() => lotById(store.lots, desk.lotId))
const lotSpots = computed(() => spotsOfLot(store.spots, desk.lotId))
const occupancy = computed(() => occupancyOfLot(store.spots, store.tickets, desk.lotId))
const byType = computed(() => countByType(store.spots, desk.lotId))
const shownTypes = computed(() => VEHICLE_TYPES.filter((vt) => byType.value[vt] > 0))

const sectorRows = computed(() =>
  (lot.value?.sectors ?? []).map((sector) => {
    const occ = occupancyOfSector(store.spots, store.tickets, sector.id)
    return {
      sector,
      occ,
      floor: floorKey(sector.floor),
      cells: SECTOR_STATES.map((state) => {
        const count = store.spots.filter(
          (s) => s.sectorId === sector.id && (state === 'ocupada' ? false : s.state === state)
        ).length
        return { state, value: state === 'ocupada' ? occ.occupied : state === 'livre' ? occ.free : count }
      }),
    }
  })
)

function saveProfile() {
  auth.updateProfile({ name: name.value, email: email.value, role: role.value })
  ui.notifySuccess(t('settings.profileSaved'))
}

function doReset() {
  store.resetDemo()
  confirmReset.value = false
  ui.notifySuccess(t('settings.resetDone'))
}
</script>
