<template>
  <div>
    <PageHeader :title="t('subscribers.title')" :subtitle="t('subscribers.subtitle', { lot: lot?.name ?? '' })">
      <template #action>
        <button
          type="button"
          class="flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          @click="openCreate"
        >
          <IconBase name="plus" :size="18" />
          {{ t('subscribers.new') }}
        </button>
      </template>
    </PageHeader>

    <div class="mb-6 grid gap-4 sm:grid-cols-3">
      <KpiCard :title="t('subscribers.kpi.active')" :value="activeCount" icon="users" />
      <KpiCard
        :title="t('subscribers.kpi.pending')"
        :value="pending.length"
        :hint="t('subscribers.kpi.pendingHint')"
        icon="alert-triangle"
        :accent="pending.length > 0 ? 'warning' : 'success'"
      />
      <KpiCard
        :title="t('subscribers.kpi.monthly')"
        :value="money(monthlyTotal)"
        :hint="t('subscribers.kpi.monthlyHint')"
        icon="banknote"
        accent="info"
      />
    </div>

    <FilterBar
      :search="term"
      :search-placeholder="t('subscribers.searchPlaceholder')"
      @update:search="onSearch"
    >
      <FilterSelect
        :value="planFilter"
        :label="t('subscribers.plan')"
        @update:value="onPlanFilter"
      >
        <option value="todos">{{ t('common.all') }}</option>
        <option v-for="p in PLANS" :key="p" :value="p">{{ t(`plans.planNames.${p}`) }}</option>
      </FilterSelect>
      <FilterSelect
        :value="statusFilter"
        :label="t('subscribers.status')"
        @update:value="onStatusFilter"
      >
        <option value="todos">{{ t('common.all') }}</option>
        <option v-for="s in STATUSES" :key="s" :value="s">{{ t(`subscriberStatus.${s}`) }}</option>
      </FilterSelect>
    </FilterBar>

    <div v-if="filtered.length === 0" class="surface-card rounded-2xl border">
      <EmptyState icon="users" :title="t('subscribers.emptyTitle')" :description="t('subscribers.emptyDesc')">
        <template #action>
          <button
            type="button"
            class="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
            @click="clearFilters"
          >
            {{ t('common.clearFilters') }}
          </button>
        </template>
      </EmptyState>
    </div>

    <template v-else>
      <div class="surface-card overflow-hidden rounded-2xl border">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[52rem] text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-xs text-muted uppercase">
                <th class="px-4 py-3 font-medium">{{ t('subscribers.name') }}</th>
                <th class="px-4 py-3 font-medium">{{ t('subscribers.vehicle') }}</th>
                <th class="px-4 py-3 font-medium">{{ t('subscribers.plan') }}</th>
                <th class="px-4 py-3 font-medium">{{ t('subscribers.due') }}</th>
                <th class="px-4 py-3 font-medium">{{ t('subscribers.price') }}</th>
                <th class="px-4 py-3 font-medium">{{ t('subscribers.status') }}</th>
                <th class="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.sub.id" class="border-b border-themed last:border-0">
                <td class="px-4 py-3">
                  <p class="font-medium text-heading">{{ row.sub.name }}</p>
                  <p class="truncate text-xs text-muted">{{ row.sub.phone }}</p>
                </td>
                <td class="px-4 py-3">
                  <PlateTag :plate="row.sub.plate" size="sm" />
                  <div class="mt-1"><VehicleTag :type="row.sub.type" /></div>
                </td>
                <td class="px-4 py-3 text-body">
                  {{ t(`plans.planNames.${row.sub.plan}`) }}
                  <span v-if="row.spot" class="block text-xs text-muted">
                    {{ t('map.spotTitle', { code: row.spot.code }) }}
                  </span>
                </td>
                <td class="px-4 py-3 text-body">
                  {{ t('subscribers.dueDay', { day: row.sub.dueDay }) }}
                  <span class="block text-xs text-muted">
                    {{ t('subscribers.since', { date: formatDate(row.sub.since, locale) }) }}
                  </span>
                </td>
                <td class="px-4 py-3 font-medium text-heading">{{ money(row.sub.price) }}</td>
                <td class="px-4 py-3"><StatusPill :status="row.status" /></td>
                <td class="px-4 py-3">
                  <div class="flex items-center justify-end gap-1.5">
                    <button
                      v-if="row.status !== 'em-dia' && row.status !== 'inativo'"
                      type="button"
                      class="flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-medium text-white transition hover:bg-brand-600"
                      @click="openCharge(row.sub)"
                    >
                      <IconBase name="banknote" :size="15" />
                      {{ t('subscribers.charge') }}
                    </button>
                    <button
                      type="button"
                      :title="t('common.edit')"
                      :aria-label="t('common.edit')"
                      class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-brand-600"
                      @click="openEdit(row.sub)"
                    >
                      <IconBase name="edit" :size="15" />
                    </button>
                    <button
                      type="button"
                      :title="t('common.delete')"
                      :aria-label="t('common.delete')"
                      class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
                      @click="removing = row.sub"
                    >
                      <IconBase name="trash" :size="15" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="mt-5">
        <Pagination :page="currentPage" :total-pages="totalPages" @change="page = $event" />
      </div>
    </template>

    <!-- ---------------- Formulário ---------------- -->
    <ModalBase
      :open="Boolean(form)"
      :title="form?.id ? t('subscribers.editTitle') : t('subscribers.newTitle')"
      :subtitle="t('subscribers.formSubtitle')"
      size="lg"
      @close="form = null"
    >
      <div v-if="form" class="grid gap-4 sm:grid-cols-2">
        <label class="block sm:col-span-2">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('subscribers.name') }}</span>
          <input
            v-model="form.name"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
          />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('subscribers.document') }}</span>
          <input
            v-model="form.document"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
          />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('contact.phone') }}</span>
          <input
            v-model="form.phone"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
          />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('yard.plate') }}</span>
          <input
            :value="form.plate"
            :maxlength="7"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 font-mono text-sm tracking-widest text-body uppercase"
            @input="form.plate = normalizePlate(($event.target as HTMLInputElement).value)"
          />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('yard.vehicleType') }}</span>
          <select
            v-model="form.type"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
          >
            <option v-for="vt in VEHICLE_TYPES" :key="vt" :value="vt">{{ t(`vehicle.${vt}`) }}</option>
          </select>
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('subscribers.plan') }}</span>
          <select
            :value="form.plan"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
            @change="onPlanChange"
          >
            <option v-for="p in PLANS" :key="p" :value="p">{{ t(`plans.planNames.${p}`) }}</option>
          </select>
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('subscribers.price') }}</span>
          <input
            :value="form.price"
            type="number"
            :min="0"
            :step="10"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
            @input="form.price = Number(($event.target as HTMLInputElement).value)"
          />
        </label>
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('subscribers.dueLabel') }}</span>
          <input
            :value="form.dueDay"
            type="number"
            :min="1"
            :max="28"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
            @input="form.dueDay = Number(($event.target as HTMLInputElement).value)"
          />
        </label>
        <label v-if="form.plan === 'vaga-fixa'" class="block sm:col-span-2">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('subscribers.fixedSpot') }}</span>
          <select
            :value="form.spotId ?? ''"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
            @change="onSpotChange"
          >
            <option value="">{{ t('subscribers.noFixedSpot') }}</option>
            <option v-for="s in availableSpots" :key="s.id" :value="s.id">
              {{ s.code }} — {{ t(`vehicle.${s.type}`) }}
            </option>
          </select>
        </label>
        <div class="flex items-center justify-between gap-3 rounded-lg border border-themed px-3 py-2.5 sm:col-span-2">
          <span class="min-w-0 text-sm text-body">{{ t('subscribers.activeLabel') }}</span>
          <SwitchToggle v-model="form.active" />
        </div>
        <p
          v-if="formError"
          class="rounded-lg bg-error-50 px-3 py-2 text-sm text-error-600 sm:col-span-2 dark:bg-error-500/15 dark:text-error-500"
        >
          {{ formError }}
        </p>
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
          @click="saveForm"
        >
          {{ t('common.save') }}
        </button>
      </template>
    </ModalBase>

    <!-- ---------------- Cobrança ---------------- -->
    <ModalBase
      :open="Boolean(charging)"
      :title="t('subscribers.chargeTitle')"
      :subtitle="charging ? t('subscribers.chargeSubtitle', { name: charging.name }) : ''"
      @close="charging = null"
    >
      <div v-if="charging" class="space-y-4">
        <div class="flex items-end justify-between gap-3 rounded-xl bg-gray-50 px-4 py-3 dark:bg-gray-800/60">
          <span class="text-sm text-muted">{{ t('subscribers.amountDue') }}</span>
          <span class="text-title-sm font-bold text-heading">{{ money(charging.price) }}</span>
        </div>
        <div>
          <span class="mb-2 block text-sm font-medium text-heading">{{ t('yard.method') }}</span>
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="m in CASH_METHODS"
              :key="m"
              type="button"
              :class="`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                chargeMethod === m
                  ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                  : 'border-themed text-muted hover:border-brand-300'
              }`"
              @click="chargeMethod = m"
            >
              <IconBase :name="METHOD_ICON[m]" :size="15" />
              <span class="truncate">{{ t(`payMethod.${m}`) }}</span>
            </button>
          </div>
        </div>
        <p class="text-xs text-muted">{{ t('subscribers.chargeNote') }}</p>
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
          @click="confirmCharge"
        >
          {{ t('subscribers.confirmCharge') }}
        </button>
      </template>
    </ModalBase>

    <!-- ---------------- Exclusão ---------------- -->
    <ModalBase
      :open="Boolean(removing)"
      :title="t('subscribers.removeTitle')"
      :subtitle="removing ? t('subscribers.removeSubtitle', { name: removing.name }) : ''"
      size="sm"
      @close="removing = null"
    >
      <p class="text-sm text-body">{{ t('subscribers.removeConfirm') }}</p>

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
          @click="confirmRemove"
        >
          {{ t('common.delete') }}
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
import {
  CASH_METHODS,
  effectiveState,
  isValidPlate,
  lotById,
  normalizePlate,
  pendingSubscribers,
  spotsOfLot,
  subscriberStatus,
  type SubscriberStatus,
} from '@/data/query'
import { formatCurrency, formatDate } from '@/lib/format'
import { METHOD_ICON, VEHICLE_TYPES } from '@/lib/parking'
import type { PayMethod, Subscriber, SubscriberPlan, VehicleType } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import IconBase from '@/components/ui/IconBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import Pagination from '@/components/ui/Pagination.vue'
import FilterBar from '@/components/ui/FilterBar.vue'
import FilterSelect from '@/components/ui/FilterSelect.vue'
import SwitchToggle from '@/components/ui/SwitchToggle.vue'
import KpiCard from '@/components/pk/KpiCard.vue'
import PlateTag from '@/components/pk/PlateTag.vue'
import StatusPill from '@/components/pk/StatusPill.vue'
import VehicleTag from '@/components/pk/VehicleTag.vue'

const PLANS: SubscriberPlan[] = ['mensal', 'trimestral', 'vaga-fixa']
const STATUSES: SubscriberStatus[] = ['em-dia', 'a-vencer', 'vencido', 'inativo']
const PER_PAGE = 8

interface FormState {
  id: number | null
  name: string
  document: string
  phone: string
  plate: string
  type: VehicleType
  plan: SubscriberPlan
  spotId: number | null
  price: number
  dueDay: number
  active: boolean
}

const EMPTY_FORM: FormState = {
  id: null,
  name: '',
  document: '',
  phone: '',
  plate: '',
  type: 'carro',
  plan: 'mensal',
  spotId: null,
  price: 340,
  dueDay: 10,
  active: true,
}

const { t, locale } = useI18n()
usePageTitle(() => t('subscribers.title'))

const store = useParkingStore()
const desk = useDeskStore()
const ui = useUiStore()

const term = ref('')
const planFilter = ref<string>('todos')
const statusFilter = ref<string>('todos')
const page = ref(1)

const form = ref<FormState | null>(null)
const formError = ref('')
const charging = ref<Subscriber | null>(null)
const chargeMethod = ref<PayMethod>('pix')
const removing = ref<Subscriber | null>(null)

const lot = computed(() => lotById(store.lots, desk.lotId))
const money = (v: number) => formatCurrency(v, locale.value)

const ofLot = computed(() => store.subscribers.filter((s) => s.lotId === desk.lotId))
const pending = computed(() => pendingSubscribers(ofLot.value))
const activeCount = computed(() => ofLot.value.filter((s) => s.active).length)
const monthlyTotal = computed(() =>
  ofLot.value.filter((s) => s.active).reduce((sum, s) => sum + s.price, 0)
)

const filtered = computed(() => {
  const q = term.value.trim().toLowerCase()
  const plate = normalizePlate(term.value)
  return ofLot.value.filter((sub) => {
    const matchesTerm =
      !q ||
      sub.name.toLowerCase().includes(q) ||
      sub.document.includes(q) ||
      (plate.length > 0 && normalizePlate(sub.plate).includes(plate))
    const matchesPlan = planFilter.value === 'todos' || sub.plan === planFilter.value
    const matchesStatus = statusFilter.value === 'todos' || subscriberStatus(sub) === statusFilter.value
    return matchesTerm && matchesPlan && matchesStatus
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / PER_PAGE)))
const currentPage = computed(() => Math.min(page.value, totalPages.value))
const rows = computed(() =>
  filtered.value.slice((currentPage.value - 1) * PER_PAGE, currentPage.value * PER_PAGE).map((sub) => ({
    sub,
    status: subscriberStatus(sub),
    spot: sub.spotId ? store.spots.find((s) => s.id === sub.spotId) : undefined,
  }))
)

const availableSpots = computed(() =>
  spotsOfLot(store.spots, desk.lotId).filter(
    (s) => effectiveState(s, store.tickets) === 'livre' || s.subscriberId === form.value?.id
  )
)

function onSearch(value: string) {
  term.value = value
  page.value = 1
}

function onPlanFilter(value: string) {
  planFilter.value = value
  page.value = 1
}

function onStatusFilter(value: string) {
  statusFilter.value = value
  page.value = 1
}

function clearFilters() {
  term.value = ''
  planFilter.value = 'todos'
  statusFilter.value = 'todos'
}

function openCreate() {
  form.value = { ...EMPTY_FORM }
  formError.value = ''
}

function openEdit(sub: Subscriber) {
  form.value = {
    id: sub.id,
    name: sub.name,
    document: sub.document,
    phone: sub.phone,
    plate: sub.plate,
    type: sub.type,
    plan: sub.plan,
    spotId: sub.spotId,
    price: sub.price,
    dueDay: sub.dueDay,
    active: sub.active,
  }
  formError.value = ''
}

function onPlanChange(e: Event) {
  if (!form.value) return
  const plan = (e.target as HTMLSelectElement).value as SubscriberPlan
  form.value.plan = plan
  if (plan !== 'vaga-fixa') form.value.spotId = null
}

function onSpotChange(e: Event) {
  if (!form.value) return
  const value = (e.target as HTMLSelectElement).value
  form.value.spotId = value ? Number(value) : null
}

function saveForm() {
  const current = form.value
  if (!current) return
  if (current.name.trim().length < 3) {
    formError.value = t('validation.min', { count: 3 }, 3)
    return
  }
  if (!isValidPlate(current.plate)) {
    formError.value = t('yard.errors.invalidPlate')
    return
  }
  if (current.id === null) {
    store.addSubscriber({ ...current, lotId: desk.lotId, plate: normalizePlate(current.plate) })
    ui.notifySuccess(t('subscribers.created', { name: current.name }))
  } else {
    const { id, ...patch } = current
    store.updateSubscriber(id, { ...patch, plate: normalizePlate(current.plate) })
    ui.notifySuccess(t('subscribers.updated', { name: current.name }))
  }
  form.value = null
}

function openCharge(sub: Subscriber) {
  charging.value = sub
  chargeMethod.value = 'pix'
}

function confirmCharge() {
  if (!charging.value) return
  const ok = store.chargeSubscriber(charging.value.id, chargeMethod.value)
  if (!ok) {
    ui.notifyError(t('subscribers.chargeError'))
  } else {
    ui.notifySuccess(t('subscribers.charged', { name: charging.value.name, value: money(charging.value.price) }))
  }
  charging.value = null
}

function confirmRemove() {
  if (removing.value) {
    store.removeSubscriber(removing.value.id)
    ui.notifySuccess(t('subscribers.removed', { name: removing.value.name }))
  }
  removing.value = null
}
</script>
