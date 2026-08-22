import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { SpotState, VehicleType } from '@/data/types'

/** Rascunho da entrada em digitação — sobrevive a um F5 no meio do movimento. */
export interface EntryDraft {
  plate: string
  type: VehicleType
  /** `null` = deixar o sistema sugerir a vaga. */
  spotId: number | null
  note: string
}

export const EMPTY_DRAFT: EntryDraft = { plate: '', type: 'carro', spotId: null, note: '' }

export const useDeskStore = defineStore(
  'pk-desk',
  () => {
    /** Unidade selecionada em toda a operação. */
    const lotId = ref(1)
    /** Busca por placa na lista do pátio. */
    const search = ref('')
    /** Filtro por tipo de veículo — `todos` mostra tudo. */
    const typeFilter = ref<VehicleType | 'todos'>('todos')
    /** Filtro do mapa de vagas. */
    const stateFilter = ref<SpotState | 'todos'>('todos')
    const sectorFilter = ref<number | 'todos'>('todos')
    const draft = ref<EntryDraft>({ ...EMPTY_DRAFT })

    function setLot(id: number) {
      lotId.value = id
      sectorFilter.value = 'todos'
      draft.value = { ...draft.value, spotId: null }
    }
    function setSearch(value: string) {
      search.value = value
    }
    function setTypeFilter(value: VehicleType | 'todos') {
      typeFilter.value = value
    }
    function setStateFilter(value: SpotState | 'todos') {
      stateFilter.value = value
    }
    function setSectorFilter(value: number | 'todos') {
      sectorFilter.value = value
    }
    function patchDraft(patch: Partial<EntryDraft>) {
      draft.value = { ...draft.value, ...patch }
    }
    function resetDraft() {
      draft.value = { ...EMPTY_DRAFT }
    }
    function clearFilters() {
      search.value = ''
      typeFilter.value = 'todos'
      stateFilter.value = 'todos'
      sectorFilter.value = 'todos'
    }

    return {
      lotId,
      search,
      typeFilter,
      stateFilter,
      sectorFilter,
      draft,
      setLot,
      setSearch,
      setTypeFilter,
      setStateFilter,
      setSectorFilter,
      patchDraft,
      resetDraft,
      clearFilters,
    }
  },
  {
    persist: { key: 'pk-desk', pick: ['lotId', 'draft'] },
  }
)
