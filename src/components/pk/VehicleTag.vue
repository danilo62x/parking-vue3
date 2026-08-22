<template>
  <span class="inline-flex items-center gap-1.5 text-sm text-body" :title="t(`vehicle.${type}`)">
    <IconBase :name="VEHICLE_ICON[type]" :size="size" class-name="shrink-0 text-brand-500" />
    <span v-if="!iconOnly" class="truncate">{{ t(`vehicle.${type}`) }}</span>
  </span>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import { VEHICLE_ICON } from '@/lib/parking'
import type { VehicleType } from '@/data/types'

withDefaults(
  defineProps<{
    type: VehicleType
    /** Só o ícone, sem o rótulo (usado em listas apertadas). */
    iconOnly?: boolean
    size?: number
  }>(),
  { iconOnly: false, size: 15 }
)

const { t } = useI18n()
</script>
