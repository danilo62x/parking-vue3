<template>
  <Badge :color="COLOR[status]" dot>{{ t(`subscriberStatus.${status}`) }}</Badge>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import Badge from '@/components/ui/Badge.vue'
import type { SubscriberStatus } from '@/data/query'

/** Situação da mensalidade — derivada de `paidMonths` + dia de vencimento. */
defineProps<{ status: SubscriberStatus }>()

const { t } = useI18n()

const COLOR: Record<SubscriberStatus, 'success' | 'warning' | 'error' | 'gray'> = {
  'em-dia': 'success',
  'a-vencer': 'warning',
  vencido: 'error',
  inativo: 'gray',
}
</script>
