import { defineStore } from 'pinia'
import { ref } from 'vue'
import { CASH_MOVES, LOTS, RATES, SPOTS, SUBSCRIBERS, TICKETS } from '@/data/mock'
import {
  computeCharge,
  isValidPlate,
  monthKey,
  normalizePlate,
  rateFor,
  subscriberByPlate,
  suggestSpot,
  ticketByPlate,
  ticketOnSpot,
} from '@/data/query'
import type {
  CashKind,
  CashMove,
  ChargeResult,
  Lot,
  PayMethod,
  Rate,
  Spot,
  Subscriber,
  Ticket,
  VehicleType,
} from '@/data/types'

const nextId = (rows: { id: number }[]) => (rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 1)

export type EntryError = 'invalidPlate' | 'plateInside' | 'noSpot' | 'spotTaken' | 'spotBlocked'

export interface EntryInput {
  lotId: number
  plate: string
  type: VehicleType
  /** `null` deixa o sistema escolher a vaga livre mais próxima. */
  spotId?: number | null
  note?: string
}

export interface EntryResult {
  ok: boolean
  error?: EntryError
  ticket?: Ticket
  spot?: Spot
  subscriber?: Subscriber
}

export interface ExitResult {
  ok: boolean
  ticket?: Ticket
  charge?: ChargeResult
}

export interface NewSubscriberInput {
  lotId: number
  name: string
  document: string
  phone: string
  plate: string
  type: VehicleType
  plan: Subscriber['plan']
  spotId: number | null
  price: number
  dueDay: number
  active: boolean
}

export const useParkingStore = defineStore(
  'pk-data',
  () => {
    const lots = ref<Lot[]>(LOTS)
    const spots = ref<Spot[]>(SPOTS)
    const tickets = ref<Ticket[]>(TICKETS)
    const subscribers = ref<Subscriber[]>(SUBSCRIBERS)
    const rates = ref<Rate[]>(RATES)
    const cash = ref<CashMove[]>(CASH_MOVES)

    // -------------------------------------------------------------------
    // Entrada de veículo
    // -------------------------------------------------------------------
    function enterVehicle({ lotId, plate, type, spotId = null, note = '' }: EntryInput): EntryResult {
      const normalized = normalizePlate(plate)
      if (!isValidPlate(normalized)) return { ok: false, error: 'invalidPlate' }

      if (ticketByPlate(tickets.value, normalized)) return { ok: false, error: 'plateInside' }

      let spot: Spot | undefined
      if (spotId) {
        spot = spots.value.find((s) => s.id === spotId)
        if (!spot) return { ok: false, error: 'noSpot' }
        if (spot.state === 'bloqueada') return { ok: false, error: 'spotBlocked' }
        if (ticketOnSpot(tickets.value, spot.id)) return { ok: false, error: 'spotTaken' }
      } else {
        const lot = lots.value.find((l) => l.id === lotId)
        spot = suggestSpot(spots.value, tickets.value, lotId, type, lot) ?? undefined
        if (!spot) return { ok: false, error: 'noSpot' }
      }

      const subscriber = subscriberByPlate(subscribers.value, normalized)
      const ticket: Ticket = {
        id: nextId(tickets.value),
        lotId,
        spotId: spot.id,
        plate: normalized,
        type,
        entryAt: new Date().toISOString(),
        exitAt: null,
        amount: null,
        method: null,
        subscriberId: subscriber ? subscriber.id : null,
        note,
      }
      tickets.value = [ticket, ...tickets.value]
      return { ok: true, ticket, spot, subscriber }
    }

    // -------------------------------------------------------------------
    // Saída de veículo — o valor sai da tarifa, mensalista sai zerado
    // -------------------------------------------------------------------
    function exitVehicle(ticketId: number, method: PayMethod): ExitResult {
      const ticket = tickets.value.find((t) => t.id === ticketId)
      if (!ticket || ticket.exitAt) return { ok: false }

      const exitAt = new Date().toISOString()
      const isSubscriber = ticket.subscriberId !== null
      const charge = computeCharge({
        rate: rateFor(rates.value, ticket.lotId, ticket.type),
        entryAt: ticket.entryAt,
        exitAt,
        isSubscriber,
      })

      const finalMethod: PayMethod = isSubscriber ? 'mensalista' : method
      const closed: Ticket = { ...ticket, exitAt, amount: charge.total, method: finalMethod }

      // Mensalista não gera dinheiro novo no caixa; isento por tolerância
      // também não. Só o que foi efetivamente cobrado vira movimento.
      const moves = [...cash.value]
      if (!isSubscriber && charge.total > 0) {
        moves.unshift({
          id: nextId(cash.value),
          lotId: ticket.lotId,
          at: exitAt,
          kind: 'entrada',
          amount: charge.total,
          method: finalMethod,
          ticketId: ticket.id,
          note: '',
        })
      }

      tickets.value = tickets.value.map((t) => (t.id === ticketId ? closed : t))
      cash.value = moves
      return { ok: true, ticket: closed, charge }
    }

    /** Prévia do valor sem encerrar o ticket — alimenta a memória de cálculo. */
    function quote(ticketId: number, at: string | null = null): ChargeResult | null {
      const ticket = tickets.value.find((t) => t.id === ticketId)
      if (!ticket) return null
      return computeCharge({
        rate: rateFor(rates.value, ticket.lotId, ticket.type),
        entryAt: ticket.entryAt,
        exitAt: at ?? ticket.exitAt ?? null,
        isSubscriber: ticket.subscriberId !== null,
      })
    }

    function moveTicket(ticketId: number, spotId: number): boolean {
      const ticket = tickets.value.find((t) => t.id === ticketId)
      const spot = spots.value.find((s) => s.id === spotId)
      if (!ticket || ticket.exitAt || !spot) return false
      if (spot.state === 'bloqueada' || ticketOnSpot(tickets.value, spotId)) return false
      tickets.value = tickets.value.map((t) => (t.id === ticketId ? { ...t, spotId } : t))
      return true
    }

    // -------------------------------------------------------------------
    // Vagas
    // -------------------------------------------------------------------
    function setSpotState(spotId: number, state: Spot['state']) {
      spots.value = spots.value.map((s) => (s.id === spotId ? { ...s, state } : s))
    }

    function toggleBlock(spotId: number) {
      const spot = spots.value.find((s) => s.id === spotId)
      if (!spot) return
      const next: Spot['state'] =
        spot.state === 'bloqueada' ? (spot.subscriberId ? 'mensalista' : 'livre') : 'bloqueada'
      setSpotState(spotId, next)
    }

    // -------------------------------------------------------------------
    // Mensalistas
    // -------------------------------------------------------------------
    function addSubscriber(input: NewSubscriberInput): Subscriber {
      const row: Subscriber = {
        id: nextId(subscribers.value),
        lotId: input.lotId,
        name: input.name,
        document: input.document,
        phone: input.phone,
        plate: normalizePlate(input.plate),
        type: input.type,
        plan: input.plan,
        spotId: input.spotId,
        price: input.price,
        dueDay: input.dueDay,
        since: new Date().toISOString(),
        active: input.active,
        paidMonths: [],
      }
      if (input.spotId) {
        spots.value = spots.value.map((s) =>
          s.id === input.spotId ? { ...s, state: 'mensalista' as const, subscriberId: row.id } : s
        )
      }
      subscribers.value = [row, ...subscribers.value]
      return row
    }

    function updateSubscriber(id: number, patch: Partial<Subscriber>) {
      const before = subscribers.value.find((s) => s.id === id)
      subscribers.value = subscribers.value.map((s) =>
        s.id === id ? { ...s, ...patch, plate: patch.plate ? normalizePlate(patch.plate) : s.plate } : s
      )
      if (before && patch.spotId !== undefined && patch.spotId !== before.spotId) {
        spots.value = spots.value.map((s) => {
          if (s.id === before.spotId) return { ...s, state: 'livre' as const, subscriberId: null }
          if (s.id === patch.spotId) return { ...s, state: 'mensalista' as const, subscriberId: id }
          return s
        })
      }
    }

    function removeSubscriber(id: number) {
      subscribers.value = subscribers.value.filter((s) => s.id !== id)
      spots.value = spots.value.map((s) =>
        s.subscriberId === id ? { ...s, state: 'livre' as const, subscriberId: null } : s
      )
    }

    /** Cobrança do mês: marca a competência e lança a entrada no caixa. */
    function chargeSubscriber(id: number, method: PayMethod): boolean {
      const sub = subscribers.value.find((s) => s.id === id)
      if (!sub) return false
      const key = monthKey()
      if (sub.paidMonths.includes(key)) return false
      const move: CashMove = {
        id: nextId(cash.value),
        lotId: sub.lotId,
        at: new Date().toISOString(),
        kind: 'entrada',
        amount: sub.price,
        method,
        ticketId: null,
        note: '#subscriptionFee',
      }
      subscribers.value = subscribers.value.map((s) =>
        s.id === id ? { ...s, paidMonths: [...s.paidMonths, key] } : s
      )
      cash.value = [move, ...cash.value]
      return true
    }

    // -------------------------------------------------------------------
    // Tarifas
    // -------------------------------------------------------------------
    function updateRate(id: number, patch: Partial<Rate>) {
      rates.value = rates.value.map((r) => (r.id === id ? { ...r, ...patch } : r))
    }

    // -------------------------------------------------------------------
    // Caixa
    // -------------------------------------------------------------------
    function addCashMove(input: {
      lotId: number
      kind: CashKind
      amount: number
      method: PayMethod
      note: string
    }): CashMove {
      // Sangria sempre sai negativa para o fechamento fechar somando tudo.
      const signed = input.kind === 'sangria' ? -Math.abs(input.amount) : input.amount
      const move: CashMove = {
        id: nextId(cash.value),
        lotId: input.lotId,
        at: new Date().toISOString(),
        kind: input.kind,
        amount: signed,
        method: input.method,
        ticketId: null,
        note: input.note,
      }
      cash.value = [move, ...cash.value]
      return move
    }

    function resetDemo() {
      lots.value = LOTS
      spots.value = SPOTS
      tickets.value = TICKETS
      subscribers.value = SUBSCRIBERS
      rates.value = RATES
      cash.value = CASH_MOVES
    }

    return {
      lots,
      spots,
      tickets,
      subscribers,
      rates,
      cash,
      enterVehicle,
      exitVehicle,
      quote,
      moveTicket,
      setSpotState,
      toggleBlock,
      addSubscriber,
      updateSubscriber,
      removeSubscriber,
      chargeSubscriber,
      updateRate,
      addCashMove,
      resetDemo,
    }
  },
  {
    persist: { key: 'pk-data' },
  }
)
