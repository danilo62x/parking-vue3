<template>
  <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
    <header class="mx-auto max-w-2xl text-center">
      <h1 class="text-title-sm font-bold text-heading">{{ t('plans.title') }}</h1>
      <p class="mt-2 text-sm text-muted">{{ t('plans.subtitle') }}</p>
    </header>

    <!-- Cartões de plano -->
    <div class="mt-10 grid gap-6 md:grid-cols-3">
      <div
        v-for="plan in MONTHLY_PLANS"
        :key="plan.id"
        :class="`surface-card relative flex flex-col rounded-2xl border p-6 ${
          plan.popular ? 'border-brand-500 shadow-theme-lg' : 'shadow-theme-sm'
        }`"
      >
        <span
          v-if="plan.popular"
          class="absolute -top-3 left-6 rounded-full bg-brand-500 px-3 py-1 text-[11px] font-semibold text-white"
        >
          {{ t('plans.popular') }}
        </span>
        <span
          class="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15"
        >
          <IconBase :name="plan.icon" :size="22" />
        </span>
        <h2 class="mt-4 text-lg font-semibold text-heading">{{ t(`plans.items.${plan.id}.name`) }}</h2>
        <p class="mt-1 text-sm text-muted">{{ t(`plans.items.${plan.id}.desc`) }}</p>
        <p class="mt-4 text-title-sm font-bold text-heading">
          {{ money(plan.price)
          }}<span class="ml-1 text-sm font-normal text-muted">{{ t('plans.perMonth') }}</span>
        </p>
        <ul class="mt-5 flex-1 space-y-2.5">
          <li v-for="i in plan.features" :key="i" class="flex items-start gap-2 text-sm text-body">
            <IconBase name="check-circle" :size="16" class-name="mt-0.5 shrink-0 text-success-500" />
            <span class="min-w-0">{{ t(`plans.items.${plan.id}.f${i}`) }}</span>
          </li>
        </ul>
        <a
          href="#contratar"
          :class="`mt-6 flex h-11 items-center justify-center rounded-lg text-sm font-medium transition ${
            plan.popular
              ? 'bg-brand-500 text-white hover:bg-brand-600'
              : 'border border-themed text-body hover:border-brand-500 hover:text-brand-600'
          }`"
        >
          {{ t('plans.subscribe') }}
        </a>
      </div>
    </div>

    <!-- Comparativo -->
    <section class="mt-16">
      <h2 class="text-lg font-semibold text-heading">{{ t('plans.compareTitle') }}</h2>
      <div class="surface-card mt-4 overflow-hidden rounded-2xl border">
        <div class="overflow-x-auto">
          <table class="w-full min-w-[34rem] text-left text-sm">
            <thead>
              <tr class="border-b border-themed text-xs text-muted uppercase">
                <th class="px-4 py-3 font-medium">{{ t('plans.feature') }}</th>
                <th v-for="plan in MONTHLY_PLANS" :key="plan.id" class="px-4 py-3 text-center font-medium">
                  {{ t(`plans.items.${plan.id}.name`) }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in COMPARE_ROWS" :key="row" class="border-b border-themed last:border-0">
                <td class="px-4 py-3 text-body">{{ t(`plans.compare.${row}`) }}</td>
                <td v-for="plan in MONTHLY_PLANS" :key="plan.id" class="px-4 py-3 text-center">
                  <IconBase
                    v-if="COMPARE_MATRIX[row][plan.id]"
                    name="check-circle"
                    :size="18"
                    class-name="mx-auto text-success-500"
                  />
                  <IconBase v-else name="minus" :size="18" class-name="mx-auto text-gray-300 dark:text-gray-600" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Contratação -->
    <section id="contratar" class="mt-16 grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div class="surface-card min-w-0 rounded-2xl border p-6 shadow-theme-sm">
        <h2 class="text-lg font-semibold text-heading">{{ t('plans.formTitle') }}</h2>
        <p class="mt-1 mb-6 text-sm text-muted">{{ t('plans.formSubtitle') }}</p>

        <form class="grid gap-4 sm:grid-cols-2" novalidate @submit="onSubmit">
          <FormField name="name" :label="t('contact.name')" />
          <FormField name="email" type="email" :label="t('contact.email')" />
          <FormField name="phone" :label="t('contact.phone')" />
          <FormField name="plate" :label="t('yard.plate')" :maxlength="7" class="uppercase" />
          <FormField name="type" as="select" :label="t('yard.vehicleType')">
            <option v-for="vt in VEHICLE_TYPES" :key="vt" :value="vt">{{ t(`vehicle.${vt}`) }}</option>
          </FormField>
          <FormField name="plan" as="select" :label="t('plans.choosePlan')">
            <option v-for="plan in MONTHLY_PLANS" :key="plan.id" :value="plan.id">
              {{ t(`plans.items.${plan.id}.name`) }} — {{ money(plan.price) }}
            </option>
          </FormField>
          <div class="sm:col-span-2">
            <FormField name="lotId" as="select" :label="t('plans.chooseLot')">
              <option v-for="lot in store.lots" :key="lot.id" :value="String(lot.id)">{{ lot.name }}</option>
            </FormField>
          </div>
          <div class="sm:col-span-2">
            <button
              type="submit"
              class="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 sm:w-auto sm:px-8"
            >
              <IconBase name="ticket" :size="18" />
              {{ t('plans.submit') }}
            </button>
          </div>
        </form>
      </div>

      <!-- FAQ -->
      <aside class="min-w-0">
        <h2 class="text-lg font-semibold text-heading">{{ t('plans.faqTitle') }}</h2>
        <div class="mt-4 space-y-2">
          <div v-for="key in FAQ_KEYS" :key="key" class="surface-card overflow-hidden rounded-xl border">
            <button
              type="button"
              :aria-expanded="openFaq === key"
              class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-medium text-heading"
              @click="openFaq = openFaq === key ? null : key"
            >
              <span class="min-w-0">{{ t(`plans.faq.${key}.q`) }}</span>
              <IconBase
                :name="openFaq === key ? 'chevron-up' : 'chevron-down'"
                :size="16"
                class-name="shrink-0 text-muted"
              />
            </button>
            <p v-if="openFaq === key" class="border-t border-themed px-4 py-3 text-sm text-muted">
              {{ t(`plans.faq.${key}.a`) }}
            </p>
          </div>
        </div>
      </aside>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/yup'
import * as Yup from 'yup'
import { usePageTitle } from '@/composables/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useUiStore } from '@/stores/ui'
import { FAQ_KEYS, MONTHLY_PLANS } from '@/data/mock'
import { isValidPlate } from '@/data/query'
import { formatCurrency } from '@/lib/format'
import { VEHICLE_TYPES } from '@/lib/parking'
import IconBase from '@/components/ui/IconBase.vue'
import FormField from '@/components/ui/FormField.vue'

const COMPARE_ROWS = ['spot', 'hours', 'guests', 'wash', 'cancel', 'support'] as const

/** Quais planos contemplam cada linha do comparativo. */
const COMPARE_MATRIX: Record<(typeof COMPARE_ROWS)[number], Record<string, boolean>> = {
  spot: { moto: false, carro: false, fixa: true },
  hours: { moto: true, carro: true, fixa: true },
  guests: { moto: false, carro: true, fixa: true },
  wash: { moto: false, carro: false, fixa: true },
  cancel: { moto: true, carro: true, fixa: true },
  support: { moto: false, carro: true, fixa: true },
}

const { t, locale } = useI18n()
usePageTitle(() => t('plans.title'))
const store = useParkingStore()
const ui = useUiStore()

const openFaq = ref<string | null>(FAQ_KEYS[0])
const money = (v: number) => formatCurrency(v, locale.value)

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
      plate: Yup.string()
        .required(t('validation.required'))
        .test('plate', t('yard.errors.invalidPlate'), (value) => isValidPlate(value ?? '')),
      // Sem regra própria (igual à referência), mas declarado para o schema
      // tipado conhecer o campo.
      type: Yup.string(),
      plan: Yup.string().required(t('validation.required')),
      lotId: Yup.string().required(t('validation.required')),
    })
  )
)

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
  initialValues: {
    name: '',
    email: '',
    phone: '',
    plate: '',
    type: 'carro',
    plan: 'carro',
    lotId: String(store.lots[0]?.id ?? 1),
  },
})

const onSubmit = handleSubmit((values) => {
  ui.notifySuccess(t('plans.formSuccess', { name: values.name }))
  resetForm()
})
</script>
