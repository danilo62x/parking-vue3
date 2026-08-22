<template>
  <div>
    <PageHeader :title="t('cash.title')" :subtitle="t('cash.subtitle', { lot: lot?.name ?? '' })">
      <template #action>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-error-500 hover:text-error-500"
            @click="openMove('sangria')"
          >
            <IconBase name="arrow-down" :size="16" />
            {{ t('cash.withdrawal') }}
          </button>
          <button
            type="button"
            class="flex h-11 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:border-brand-500 hover:text-brand-600"
            @click="openMove('ajuste')"
          >
            <IconBase name="sliders" :size="16" />
            {{ t('cash.adjust') }}
          </button>
        </div>
      </template>
    </PageHeader>

    <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        :title="t('cash.kpi.received')"
        :value="money(summary.received)"
        :hint="t('cash.kpi.receivedHint', { count: summary.ticketsPaid }, summary.ticketsPaid)"
        icon="banknote"
        accent="success"
      />
      <KpiCard
        :title="t('cash.kpi.withdrawals')"
        :value="money(Math.abs(summary.withdrawals))"
        :hint="t('cash.kpi.withdrawalsHint')"
        icon="arrow-down"
        accent="error"
      />
      <KpiCard
        :title="t('cash.kpi.balance')"
        :value="money(summary.balance)"
        :hint="t('cash.kpi.balanceHint')"
        icon="cash-register"
        accent="brand"
      />
      <KpiCard
        :title="t('cash.kpi.subscriberExits')"
        :value="summary.subscriberExits"
        :hint="t('cash.kpi.subscriberExitsHint')"
        icon="ticket"
        accent="info"
      />
    </div>

    <div class="grid gap-6 xl:grid-cols-[1fr_22rem]">
      <div class="min-w-0">
        <Tabs v-model="tab" :tabs="tabs">
          <template #default="{ index }">
            <!-- Movimentos de hoje -->
            <div v-if="index === 0" class="surface-card overflow-hidden rounded-2xl border">
              <EmptyState
                v-if="todayMoves.length === 0"
                icon="cash-register"
                :title="t('cash.emptyTitle')"
                :description="t('cash.emptyDesc')"
              />
              <div v-else class="overflow-x-auto">
                <table class="w-full min-w-[34rem] text-left text-sm">
                  <thead>
                    <tr class="border-b border-themed text-xs text-muted uppercase">
                      <th class="px-4 py-3 font-medium">{{ t('cash.time') }}</th>
                      <th class="px-4 py-3 font-medium">{{ t('cash.kind') }}</th>
                      <th class="px-4 py-3 font-medium">{{ t('cash.method') }}</th>
                      <th class="px-4 py-3 font-medium">{{ t('cash.origin') }}</th>
                      <th class="px-4 py-3 text-right font-medium">{{ t('cash.amount') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in moveRows" :key="row.move.id" class="border-b border-themed last:border-0">
                      <td class="px-4 py-3 text-body">{{ formatTime(row.move.at, locale) }}</td>
                      <td class="px-4 py-3">
                        <span
                          :class="`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${kindClass(row.move.kind)}`"
                        >
                          {{ t(`cash.kinds.${row.move.kind}`) }}
                        </span>
                      </td>
                      <td class="px-4 py-3">
                        <span class="inline-flex items-center gap-1.5 text-body">
                          <IconBase :name="METHOD_ICON[row.move.method]" :size="15" class-name="text-muted" />
                          {{ t(`payMethod.${row.move.method}`) }}
                        </span>
                      </td>
                      <td class="px-4 py-3">
                        <PlateTag v-if="row.ticket" :plate="row.ticket.plate" size="sm" />
                        <span v-else class="text-xs text-muted">
                          <NoteText :note="row.move.note" scope="cash" />
                        </span>
                      </td>
                      <td
                        :class="`px-4 py-3 text-right font-mono font-medium ${
                          row.move.amount < 0 ? 'text-error-500' : 'text-heading'
                        }`"
                      >
                        {{ money(row.move.amount) }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Últimos sete dias -->
            <div v-else class="surface-card overflow-hidden rounded-2xl border">
              <div class="overflow-x-auto">
                <table class="w-full min-w-[24rem] text-left text-sm">
                  <thead>
                    <tr class="border-b border-themed text-xs text-muted uppercase">
                      <th class="px-4 py-3 font-medium">{{ t('cash.day') }}</th>
                      <th class="px-4 py-3 text-right font-medium">{{ t('cash.dayRevenue') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(point, i) in history" :key="point.label" class="border-b border-themed last:border-0">
                      <td class="px-4 py-3 text-body">
                        {{ point.label }}
                        <span
                          v-if="i === 0"
                          class="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400"
                        >
                          {{ t('cash.today') }}
                        </span>
                      </td>
                      <td class="px-4 py-3 text-right font-mono text-heading">{{ money(point.value) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </template>
        </Tabs>
      </div>

      <!-- ---------------- Fechamento ---------------- -->
      <aside class="surface-card min-w-0 self-start rounded-2xl border p-5 shadow-theme-sm">
        <h2 class="text-base font-semibold text-heading">{{ t('cash.closingTitle') }}</h2>
        <p class="mt-1 mb-4 text-xs text-muted">{{ t('cash.closingSubtitle') }}</p>

        <ul class="divide-y divide-themed rounded-xl border border-themed">
          <li
            v-for="row in summary.rows"
            :key="row.method"
            class="flex items-center justify-between gap-3 px-3.5 py-2.5"
          >
            <span class="inline-flex min-w-0 items-center gap-2 text-sm text-body">
              <IconBase :name="METHOD_ICON[row.method]" :size="15" class-name="shrink-0 text-muted" />
              <span class="truncate">{{ t(`payMethod.${row.method}`) }}</span>
              <span class="shrink-0 text-xs text-muted">({{ row.count }})</span>
            </span>
            <span class="shrink-0 font-mono text-sm text-heading">{{ money(row.amount) }}</span>
          </li>
        </ul>

        <dl class="mt-4 space-y-2 text-sm">
          <div class="flex justify-between gap-3">
            <dt class="text-muted">{{ t('cash.kpi.received') }}</dt>
            <dd class="font-mono text-heading">{{ money(summary.received) }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-muted">{{ t('cash.kinds.sangria') }}</dt>
            <dd class="font-mono text-error-500">{{ money(summary.withdrawals) }}</dd>
          </div>
          <div class="flex justify-between gap-3">
            <dt class="text-muted">{{ t('cash.kinds.ajuste') }}</dt>
            <dd class="font-mono text-heading">{{ money(summary.adjustments) }}</dd>
          </div>
        </dl>

        <div class="mt-4 flex items-end justify-between gap-3 rounded-xl bg-gray-50 px-3.5 py-3 dark:bg-gray-800/60">
          <span class="min-w-0 text-sm text-muted">{{ t('cash.kpi.balance') }}</span>
          <span class="shrink-0 text-title-sm font-bold text-heading">{{ money(summary.balance) }}</span>
        </div>

        <p class="mt-3 text-[11px] text-muted">{{ t('cash.closingFormula') }}</p>

        <p class="mt-3 text-xs text-muted">
          {{ t('cash.subscriberNote', { count: summary.subscriberExits }, summary.subscriberExits) }}
        </p>

        <button
          type="button"
          :disabled="closed"
          class="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-50"
          @click="closeCash"
        >
          <IconBase :name="closed ? 'check-circle' : 'printer'" :size="18" />
          {{ closed ? t('cash.closedLabel') : t('cash.closeCta') }}
        </button>

        <p class="mt-3 text-center text-[11px] text-muted">
          {{ t('cash.dayRevenueLabel', { value: money(dayRevenue) }) }}
        </p>
      </aside>
    </div>

    <!-- ---------------- Sangria / ajuste ---------------- -->
    <ModalBase
      :open="moveKind !== null"
      :title="moveKind === 'sangria' ? t('cash.withdrawalTitle') : t('cash.adjustTitle')"
      :subtitle="moveKind === 'sangria' ? t('cash.withdrawalSubtitle') : t('cash.adjustSubtitle')"
      @close="moveKind = null"
    >
      <div class="space-y-4">
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('cash.amount') }}</span>
          <input
            v-model="amount"
            inputmode="decimal"
            placeholder="0,00"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 font-mono text-sm text-body"
          />
          <span class="mt-1 block text-xs text-muted">
            {{ moveKind === 'sangria' ? t('cash.withdrawalHint') : t('cash.adjustHint') }}
          </span>
        </label>

        <div>
          <span class="mb-2 block text-sm font-medium text-heading">{{ t('cash.method') }}</span>
          <div class="grid grid-cols-2 gap-2">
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

        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-heading">{{ t('cash.note') }}</span>
          <input
            v-model="note"
            :placeholder="t('cash.notePlaceholder')"
            class="focus-ring h-11 w-full rounded-lg border border-themed bg-transparent px-3 text-sm text-body"
          />
        </label>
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
          @click="submitMove"
        >
          {{ t('common.confirm') }}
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
  cashSummary,
  closedTickets,
  lotById,
  movesOfDay,
  revenueOfDay,
  revenueSeries,
  ticketById,
} from '@/data/query'
import { formatCurrency, formatTime } from '@/lib/format'
import { METHOD_ICON } from '@/lib/parking'
import type { CashKind, PayMethod } from '@/data/types'
import PageHeader from '@/components/app/PageHeader.vue'
import IconBase from '@/components/ui/IconBase.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ModalBase from '@/components/ui/ModalBase.vue'
import Tabs from '@/components/ui/Tabs.vue'
import KpiCard from '@/components/pk/KpiCard.vue'
import PlateTag from '@/components/pk/PlateTag.vue'
import NoteText from '@/components/pk/NoteText.vue'

const { t, locale } = useI18n()
usePageTitle(() => t('cash.title'))

const store = useParkingStore()
const desk = useDeskStore()
const ui = useUiStore()

const tab = ref(0)
const moveKind = ref<CashKind | null>(null)
const amount = ref('')
const method = ref<PayMethod>('dinheiro')
const note = ref('')
const closed = ref(false)

const lot = computed(() => lotById(store.lots, desk.lotId))
const money = (v: number) => formatCurrency(v, locale.value)

const tabs = computed(() => [
  { label: t('cash.tabToday'), icon: 'list' },
  { label: t('cash.tabHistory'), icon: 'clock' },
])

const todayMoves = computed(() => movesOfDay(store.cash, desk.lotId))
const moveRows = computed(() =>
  todayMoves.value.map((move) => ({
    move,
    ticket: move.ticketId ? ticketById(store.tickets, move.ticketId) : undefined,
  }))
)
const summary = computed(() => cashSummary(todayMoves.value, closedTickets(store.tickets, desk.lotId)))
const history = computed(() => revenueSeries(store.tickets, desk.lotId, 7).slice().reverse())
const dayRevenue = computed(() => revenueOfDay(store.tickets, desk.lotId))

function kindClass(kind: CashKind) {
  if (kind === 'entrada') return 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
  if (kind === 'sangria') return 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
  return 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500'
}

function openMove(kind: CashKind) {
  moveKind.value = kind
  method.value = 'dinheiro'
}

function submitMove() {
  const value = Number(amount.value.replace(',', '.'))
  if (!Number.isFinite(value) || value === 0) {
    ui.notifyError(t('cash.invalidAmount'))
    return
  }
  store.addCashMove({
    lotId: desk.lotId,
    kind: moveKind.value ?? 'sangria',
    amount: value,
    method: method.value,
    note: note.value,
  })
  ui.notifySuccess(
    moveKind.value === 'sangria'
      ? t('cash.withdrawalDone', { value: money(Math.abs(value)) })
      : t('cash.adjustDone')
  )
  moveKind.value = null
  amount.value = ''
  note.value = ''
}

function closeCash() {
  closed.value = true
  ui.notifySuccess(t('cash.closedToast', { value: money(summary.value.balance) }))
}
</script>
