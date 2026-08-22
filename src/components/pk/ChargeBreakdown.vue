<template>
  <div class="space-y-3">
    <div v-if="!bare" class="flex items-center justify-between gap-3">
      <h4 class="text-sm font-semibold text-heading">{{ t('charge.title') }}</h4>
      <span class="text-xs text-muted">{{ t('charge.stay', { value: formatStay(charge.minutes) }) }}</span>
    </div>

    <div
      v-if="charge.subscriber"
      class="flex items-start gap-2 rounded-lg bg-blue-light-50 px-3 py-2.5 text-xs text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500"
    >
      <IconBase name="ticket" :size="16" class-name="mt-0.5 shrink-0" />
      <span>{{ t('charge.subscriberNote') }}</span>
    </div>

    <div
      v-if="charge.withinTolerance && rate"
      class="flex items-start gap-2 rounded-lg bg-success-50 px-3 py-2.5 text-xs text-success-700 dark:bg-success-500/15 dark:text-success-500"
    >
      <IconBase name="check-circle" :size="16" class-name="mt-0.5 shrink-0" />
      <span>{{ t('charge.toleranceNote', { count: rate.toleranceMin }, rate.toleranceMin) }}</span>
    </div>

    <ul class="divide-y divide-themed rounded-xl border border-themed">
      <li
        v-for="(line, i) in charge.lines"
        :key="`${line.key}-${i}`"
        class="flex items-start justify-between gap-3 px-3.5 py-2.5"
      >
        <span class="min-w-0 text-xs text-body">{{ lineText(line) }}</span>
        <span
          :class="`shrink-0 font-mono text-sm font-medium ${line.amount < 0 ? 'text-success-600' : 'text-heading'}`"
        >
          {{ money(line.amount) }}
        </span>
      </li>
      <li v-if="charge.lines.length === 0" class="px-3.5 py-2.5 text-xs text-muted">{{ t('charge.noLines') }}</li>
    </ul>

    <div class="flex items-end justify-between gap-3 rounded-xl bg-gray-50 px-3.5 py-3 dark:bg-gray-800/60">
      <div class="min-w-0">
        <p class="text-xs text-muted">{{ t('charge.total') }}</p>
        <p v-if="charge.cappedByDaily" class="mt-0.5 text-[11px] text-success-600">{{ t('charge.cappedNote') }}</p>
      </div>
      <p class="shrink-0 text-title-sm font-bold text-heading">{{ money(charge.total) }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import { formatCurrency } from '@/lib/format'
import { formatStay } from '@/data/query'
import type { ChargeLine, ChargeResult, Rate } from '@/data/types'

/**
 * A memória do cálculo da saída — uma linha por parcela da tarifa, não só o
 * total. Primeira faixa, faixas adicionais, teto da diária e adicional
 * noturno aparecem separados.
 */
withDefaults(
  defineProps<{
    charge: ChargeResult
    rate?: Rate
    /** Esconde o cabeçalho quando o cartão já tem título. */
    bare?: boolean
  }>(),
  { bare: false }
)

const { t, locale } = useI18n()

const money = (v: number) => formatCurrency(v, locale.value)

/** As linhas com `count` usam a forma de plural de três argumentos. */
function lineText(line: ChargeLine) {
  const params: Record<string, string | number> = { ...(line.params ?? {}) }
  if (params.price != null) params.price = money(Number(params.price))
  const count = line.params?.count
  return typeof count === 'number'
    ? t(`charge.lines.${line.key}`, params, count)
    : t(`charge.lines.${line.key}`, params)
}
</script>
