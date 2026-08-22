<template>
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
    <header class="mx-auto max-w-2xl text-center">
      <h1 class="text-title-sm font-bold text-heading">{{ t('contact.title') }}</h1>
      <p class="mt-2 text-sm text-muted">{{ t('contact.subtitle') }}</p>
    </header>

    <div class="mt-10 grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div class="surface-card min-w-0 rounded-2xl border p-6 shadow-theme-sm sm:p-8">
        <form class="grid gap-5 sm:grid-cols-2" novalidate @submit="onSubmit">
          <FormField name="name" :label="t('contact.name')" />
          <FormField name="email" type="email" :label="t('contact.email')" />
          <FormField name="phone" :label="t('contact.phone')" />
          <FormField name="subject" as="select" :label="t('contact.subject')">
            <option v-for="s in SUBJECTS" :key="s" :value="s">{{ t(`contact.subjects.${s}`) }}</option>
          </FormField>
          <div class="sm:col-span-2">
            <FormField name="lotId" as="select" :label="t('contact.lot')">
              <option v-for="lot in store.lots" :key="lot.id" :value="String(lot.id)">{{ lot.name }}</option>
            </FormField>
          </div>
          <div class="sm:col-span-2">
            <FormField name="message" as="textarea" :rows="5" :label="t('contact.message')" />
          </div>
          <div class="sm:col-span-2">
            <FormField name="accept" as="checkbox" :label="t('contact.accept')" />
            <p v-if="acceptError" class="mt-1.5 text-xs text-error-500">{{ acceptError }}</p>
          </div>
          <div class="sm:col-span-2">
            <button
              type="submit"
              class="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 sm:w-auto sm:px-8"
            >
              <IconBase name="send" :size="18" />
              {{ t('contact.submit') }}
            </button>
          </div>
        </form>
      </div>

      <aside class="min-w-0 space-y-4">
        <div v-for="lot in store.lots" :key="lot.id" class="surface-card rounded-2xl border p-5">
          <h2 class="text-sm font-semibold text-heading">{{ lot.name }}</h2>
          <ul class="mt-3 space-y-2 text-sm text-muted">
            <li class="flex items-start gap-2">
              <IconBase name="map-pin" :size="15" class-name="mt-0.5 shrink-0" />
              <span class="min-w-0">{{ lot.address }} — {{ lot.city }}</span>
            </li>
            <li class="flex items-center gap-2">
              <IconBase name="phone" :size="15" class-name="shrink-0" />
              {{ lot.phone }}
            </li>
            <li class="flex items-center gap-2">
              <IconBase name="clock" :size="15" class-name="shrink-0" />
              {{ t('lots.hours', { open: lot.openTime, close: lot.closeTime }) }}
            </li>
          </ul>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/yup'
import * as Yup from 'yup'
import { usePageTitle } from '@/composables/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useUiStore } from '@/stores/ui'
import IconBase from '@/components/ui/IconBase.vue'
import FormField from '@/components/ui/FormField.vue'

const SUBJECTS = ['monthly', 'event', 'lost', 'billing', 'other'] as const

const { t } = useI18n()
usePageTitle(() => t('contact.title'))
const store = useParkingStore()
const ui = useUiStore()

const schema = computed(() =>
  toTypedSchema(
    Yup.object({
      name: Yup.string()
        .min(3, t('validation.min', { count: 3 }, 3))
        .required(t('validation.required')),
      email: Yup.string().email(t('validation.email')).required(t('validation.required')),
      phone: Yup.string()
        .min(8, t('validation.min', { count: 8 }, 8))
        .required(t('validation.required')),
      subject: Yup.string().required(t('validation.required')),
      lotId: Yup.string().required(t('validation.required')),
      message: Yup.string()
        .min(15, t('validation.min', { count: 15 }, 15))
        .required(t('validation.required')),
      accept: Yup.boolean().oneOf([true], t('validation.accept')),
    })
  )
)

const { handleSubmit, resetForm, errors } = useForm({
  validationSchema: schema,
  initialValues: {
    name: '',
    email: '',
    phone: '',
    subject: 'monthly',
    lotId: String(store.lots[0]?.id ?? 1),
    message: '',
    accept: false,
  },
})

/** O rótulo do checkbox não tem espaço para a mensagem: ela vai logo abaixo. */
const acceptError = computed(() => errors.value.accept)

const onSubmit = handleSubmit((values) => {
  ui.notifySuccess(t('contact.success', { name: values.name }))
  resetForm()
})
</script>
