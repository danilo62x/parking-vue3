<template>
  <div class="surface-card overflow-hidden rounded-2xl border">
    <div class="overflow-x-auto">
      <table class="w-full min-w-[46rem] text-left text-sm">
        <thead>
          <tr class="border-b border-themed text-xs text-muted uppercase">
            <th class="px-4 py-3 font-medium">{{ t('rates.vehicle') }}</th>
            <th class="px-4 py-3 font-medium">{{ t('rates.first') }}</th>
            <th class="px-4 py-3 font-medium">{{ t('rates.extra') }}</th>
            <th class="px-4 py-3 font-medium">{{ t('rates.tolerance') }}</th>
            <th class="px-4 py-3 font-medium">{{ t('rates.daily') }}</th>
            <th class="px-4 py-3 font-medium">{{ t('rates.night') }}</th>
            <th v-if="$slots.action" class="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          <tr v-for="rate in rates" :key="rate.id" class="border-b border-themed last:border-0">
            <td class="px-4 py-3">
              <span class="inline-flex items-center gap-2 font-medium text-heading">
                <IconBase :name="VEHICLE_ICON[rate.type]" :size="16" class-name="text-brand-500" />
                {{ t(`vehicle.${rate.type}`) }}
              </span>
            </td>
            <td class="px-4 py-3 text-body">
              {{
                t(
                  'rates.perPeriod',
                  { count: rate.firstPeriodMin, price: money(rate.firstPrice) },
                  rate.firstPeriodMin
                )
              }}
            </td>
            <td class="px-4 py-3 text-body">
              {{
                t(
                  'rates.perPeriod',
                  { count: rate.extraPeriodMin, price: money(rate.extraPrice) },
                  rate.extraPeriodMin
                )
              }}
            </td>
            <td class="px-4 py-3 text-body">
              {{ t('rates.minutes', { count: rate.toleranceMin }, rate.toleranceMin) }}
            </td>
            <td class="px-4 py-3 text-body">{{ money(rate.dailyMax) }}</td>
            <td class="px-4 py-3 text-body">
              {{ rate.nightExtra > 0 ? money(rate.nightExtra) : t('common.none') }}
            </td>
            <td v-if="$slots.action" class="px-4 py-3 text-right">
              <slot name="action" :rate="rate" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import { formatCurrency } from '@/lib/format'
import { VEHICLE_ICON } from '@/lib/parking'
import type { Rate } from '@/data/types'

/** Tabela de tarifas por tipo de veículo e faixa de tempo. */
defineProps<{ rates: Rate[] }>()

const { t, locale } = useI18n()
const money = (v: number) => formatCurrency(v, locale.value)
</script>
