<template>
  <NotFoundView v-if="!lot" />

  <div v-else class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
    <Breadcrumb
      :items="[
        { label: t('nav.home'), href: '/' },
        { label: t('nav.lots'), href: '/unidades' },
        { label: lot.name },
      ]"
    />

    <header class="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div class="min-w-0">
        <h1 class="text-title-sm font-bold text-heading">{{ lot.name }}</h1>
        <p class="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
          <IconBase name="map-pin" :size="16" class-name="mt-0.5 shrink-0" />
          <span class="min-w-0">{{ lot.address }} — {{ lot.city }}</span>
        </p>
      </div>
      <div class="flex shrink-0 flex-wrap items-center gap-3 text-sm text-muted">
        <span class="inline-flex items-center gap-1.5">
          <IconBase name="clock" :size="16" />
          {{ t('lots.hours', { open: lot.openTime, close: lot.closeTime }) }}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <IconBase name="phone" :size="16" />
          {{ lot.phone }}
        </span>
      </div>
    </header>

    <div class="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div class="min-w-0 space-y-10">
        <!-- Fotos -->
        <section>
          <div class="overflow-hidden rounded-2xl border border-themed">
            <img
              :src="pkImage(lot.seeds[photo] ?? lot.seeds[0], 1200, 675)"
              :alt="lot.name"
              class="aspect-[16/9] w-full object-cover"
            />
          </div>
          <div class="mt-3 grid grid-cols-4 gap-3">
            <button
              v-for="(seed, i) in lot.seeds"
              :key="seed"
              type="button"
              :aria-label="t('lotDetail.photo', { n: i + 1 })"
              :class="`overflow-hidden rounded-xl border transition ${
                photo === i ? 'border-brand-500 ring-2 ring-brand-500/30' : 'border-themed hover:border-brand-300'
              }`"
              @click="photo = i"
            >
              <img :src="pkImage(seed, 320, 200)" alt="" loading="lazy" class="aspect-[16/10] w-full object-cover" />
            </button>
          </div>
        </section>

        <!-- Tarifas -->
        <section>
          <h2 class="text-lg font-semibold text-heading">{{ t('lotDetail.ratesTitle') }}</h2>
          <p class="mt-1 mb-4 text-sm text-muted">{{ t('lotDetail.ratesSubtitle') }}</p>
          <RateTable :rates="lotRates" />
        </section>

        <!-- Mapa simplificado -->
        <section>
          <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div class="min-w-0">
              <h2 class="text-lg font-semibold text-heading">{{ t('lotDetail.mapTitle') }}</h2>
              <p class="mt-1 text-sm text-muted">{{ t('lotDetail.mapSubtitle') }}</p>
            </div>
          </div>
          <div class="mb-4">
            <SpotLegend />
          </div>
          <div class="max-h-[26rem] overflow-y-auto rounded-2xl">
            <SpotMap :lot="lot" :spots="lotSpots" :tickets="store.tickets" compact />
          </div>
        </section>
      </div>

      <!-- Coluna lateral -->
      <aside class="min-w-0 space-y-6">
        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h2 class="text-sm font-semibold text-heading">{{ t('lots.occupancyNow') }}</h2>
          <p class="mt-2 text-title-sm font-bold text-heading">
            {{ t('lots.freeNow', { count: occupancy.free }, occupancy.free) }}
          </p>
          <div class="mt-3">
            <OccupancyBar :occupancy="occupancy" />
          </div>
          <ul class="mt-4 space-y-2 border-t border-themed pt-4 text-sm">
            <li v-for="vt in shownTypes" :key="vt" class="flex min-w-0 items-center gap-2 text-muted">
              <IconBase :name="VEHICLE_ICON[vt]" :size="15" class-name="shrink-0 text-brand-500" />
              <span class="min-w-0 truncate">{{ t(`vehicle.${vt}`) }}</span>
              <span class="ml-auto shrink-0 font-medium text-heading">{{ free[vt] }}/{{ total[vt] }}</span>
            </li>
          </ul>
          <ul class="mt-4 space-y-1.5 border-t border-themed pt-4 text-xs text-muted">
            <li v-for="sector in lot.sectors" :key="sector.id" class="flex items-center justify-between gap-2">
              <span class="truncate">{{ t('map.sector', { name: sector.name }) }}</span>
              <span class="shrink-0">
                {{ t(`map.floor.${floorKey(sector.floor).key}`, floorKey(sector.floor).params) }}
              </span>
            </li>
          </ul>
        </div>

        <div class="surface-card rounded-2xl border p-5 shadow-theme-sm">
          <h2 class="text-sm font-semibold text-heading">{{ t('lotDetail.reserveTitle') }}</h2>
          <p class="mt-1 mb-4 text-xs text-muted">{{ t('lotDetail.reserveSubtitle') }}</p>

          <form class="space-y-4" novalidate @submit="onSubmit">
            <FormField name="name" :label="t('contact.name')" />
            <FormField name="plate" :label="t('yard.plate')" :maxlength="7" class="uppercase" />
            <FormField name="type" as="select" :label="t('yard.vehicleType')">
              <option v-for="vt in VEHICLE_TYPES" :key="vt" :value="vt">{{ t(`vehicle.${vt}`) }}</option>
            </FormField>
            <div class="grid grid-cols-2 gap-3">
              <FormField name="date" type="date" :label="t('lotDetail.date')" />
              <FormField name="time" type="time" :label="t('lotDetail.time')" />
            </div>
            <button
              type="submit"
              class="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="check-circle" :size="18" />
              {{ t('lotDetail.reserveCta') }}
            </button>
            <p class="text-center text-[11px] text-muted">{{ t('lotDetail.reserveNote') }}</p>
          </form>
        </div>

        <div class="rounded-2xl bg-brand-500 p-5 text-white">
          <h2 class="text-sm font-semibold">{{ t('lotDetail.monthlyTitle') }}</h2>
          <p class="mt-1.5 text-xs text-brand-50">{{ t('lotDetail.monthlyDesc') }}</p>
          <RouterLink
            to="/planos"
            class="mt-4 flex h-10 items-center justify-center rounded-lg bg-white text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
          >
            {{ t('nav.plans') }}
          </RouterLink>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/yup'
import * as Yup from 'yup'
import { usePageTitle } from '@/composables/usePageTitle'
import { useParkingStore } from '@/stores/parking'
import { useUiStore } from '@/stores/ui'
import { pkImage } from '@/data/mock'
import { countByType, freeByType, isValidPlate, lotBySlug, occupancyOfLot, spotsOfLot } from '@/data/query'
import { VEHICLE_ICON, VEHICLE_TYPES, floorKey } from '@/lib/parking'
import IconBase from '@/components/ui/IconBase.vue'
import Breadcrumb from '@/components/ui/Breadcrumb.vue'
import FormField from '@/components/ui/FormField.vue'
import OccupancyBar from '@/components/pk/OccupancyBar.vue'
import SpotMap from '@/components/pk/SpotMap.vue'
import SpotLegend from '@/components/pk/SpotLegend.vue'
import RateTable from '@/components/pk/RateTable.vue'
import NotFoundView from '@/views/app/NotFoundView.vue'
import type { Occupancy, VehicleType } from '@/data/types'

const { t } = useI18n()
const route = useRoute()
const store = useParkingStore()
const ui = useUiStore()

const photo = ref(0)

const slug = computed(() => String(route.params.slug ?? ''))
const lot = computed(() => lotBySlug(store.lots, slug.value))

usePageTitle(() => lot.value?.name ?? '')

const lotSpots = computed(() => (lot.value ? spotsOfLot(store.spots, lot.value.id) : []))
const lotRates = computed(() => (lot.value ? store.rates.filter((r) => r.lotId === lot.value!.id) : []))
const occupancy = computed<Occupancy>(() =>
  lot.value
    ? occupancyOfLot(store.spots, store.tickets, lot.value.id)
    : { total: 0, occupied: 0, free: 0, blocked: 0, percent: 0 }
)
const free = computed(() =>
  lot.value
    ? freeByType(store.spots, store.tickets, lot.value.id)
    : ({ carro: 0, moto: 0, caminhonete: 0, pcd: 0 } as Record<VehicleType, number>)
)
const total = computed(() =>
  lot.value
    ? countByType(store.spots, lot.value.id)
    : ({ carro: 0, moto: 0, caminhonete: 0, pcd: 0 } as Record<VehicleType, number>)
)
const shownTypes = computed(() => VEHICLE_TYPES.filter((vt) => total.value[vt] > 0))

const schema = computed(() =>
  toTypedSchema(
    Yup.object({
      name: Yup.string()
        .min(3, t('validation.min', { count: 3 }, 3))
        .required(t('validation.required')),
      plate: Yup.string()
        .required(t('validation.required'))
        .test('plate', t('yard.errors.invalidPlate'), (value) => isValidPlate(value ?? '')),
      type: Yup.string().required(t('validation.required')),
      date: Yup.string().required(t('validation.required')),
      time: Yup.string().required(t('validation.required')),
    })
  )
)

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
  initialValues: { name: '', plate: '', type: 'carro', date: '', time: '' },
})

const onSubmit = handleSubmit((values) => {
  ui.notifySuccess(t('lotDetail.reserveSuccess', { plate: values.plate }))
  resetForm()
})
</script>
