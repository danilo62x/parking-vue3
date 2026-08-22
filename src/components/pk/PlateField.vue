<template>
  <div class="space-y-1.5">
    <label :for="id" class="block text-sm font-medium text-heading">{{ label ?? t('yard.plate') }}</label>
    <div class="relative">
      <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-400">
        <IconBase name="barcode" :size="18" />
      </span>
      <input
        :id="id"
        ref="input"
        :value="normalized"
        inputmode="text"
        autocapitalize="characters"
        autocomplete="off"
        spellcheck="false"
        :maxlength="7"
        :placeholder="t('yard.platePlaceholder')"
        :class="`focus-ring h-11 w-full rounded-lg border bg-transparent pr-10 pl-10 font-mono text-base tracking-[0.2em] text-heading uppercase ${
          showError ? 'border-error-500' : 'border-themed'
        }`"
        @input="onInput"
      />
      <span v-if="normalized.length > 0" class="absolute top-1/2 right-3 -translate-y-1/2">
        <IconBase
          :name="showError ? 'alert-triangle' : valid ? 'check-circle' : 'edit'"
          :size="18"
          :class-name="showError ? 'text-error-500' : valid ? 'text-success-500' : 'text-gray-400'"
        />
      </span>
    </div>
    <p v-if="showError" class="text-xs text-error-500">{{ error ?? t('yard.errors.invalidPlate') }}</p>
    <p v-else class="text-xs text-muted">{{ t('yard.plateHint') }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import IconBase from '@/components/ui/IconBase.vue'
import { isValidPlate, normalizePlate } from '@/data/query'

/**
 * Campo de placa: normaliza para maiúsculas enquanto digita e valida os dois
 * formatos brasileiros (ABC1234 e ABC1D23).
 */
const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    /** Mensagem de erro vinda de fora (placa já no pátio, por exemplo). */
    error?: string
    autofocus?: boolean
    id?: string
  }>(),
  { id: 'plate', autofocus: false }
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const { t } = useI18n()
const input = ref<HTMLInputElement | null>(null)

const normalized = computed(() => normalizePlate(props.modelValue))
const valid = computed(() => isValidPlate(normalized.value))
const touched = computed(() => normalized.value.length >= 7)
const invalid = computed(() => touched.value && !valid.value)
const showError = computed(() => Boolean(props.error) || invalid.value)

function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  const next = normalizePlate(el.value)
  el.value = next
  emit('update:modelValue', next)
}

onMounted(() => {
  if (props.autofocus) input.value?.focus()
})
</script>
