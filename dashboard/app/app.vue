<script setup lang="ts">
import { ZONES } from '~/composables/useTelemetry'
import type { RobotStatus, ZoneId } from '~/composables/useTelemetry'

const { mode, connected, robot, queue, history, log, autopilot, trail, requestMission, cancelMission, goCharge } = useTelemetry()

const from = ref<ZoneId>('A')
const to = ref<ZoneId>('B')
const zoneIds: ZoneId[] = ['A', 'B', 'C']

const statusLabel: Record<RobotStatus, string> = {
  idle: 'In attesa',
  moving: 'In movimento',
  loading: 'Ritiro pacco',
  charging: 'In ricarica',
  offline: 'Offline',
}
const statusColor: Record<RobotStatus, string> = {
  idle: 'bg-zinc-500',
  moving: 'bg-hive-400',
  loading: 'bg-sky-400',
  charging: 'bg-emerald-400',
  offline: 'bg-red-500',
}
const phaseLabel: Record<string, string> = {
  in_coda: 'in coda',
  verso_ritiro: 'verso il ritiro',
  verso_consegna: 'verso la consegna',
  completata: 'completata',
  annullata: 'annullata',
}

const batteryColor = computed(() =>
  robot.value.battery < 25 ? 'bg-red-500' : robot.value.battery < 50 ? 'bg-hive-500' : 'bg-emerald-500',
)
const fmtTime = (t: number) => new Date(t).toLocaleTimeString('it-IT')

function send() {
  requestMission(from.value, to.value)
}
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
    <header class="border-b border-zinc-800">
      <div class="mx-auto max-w-6xl px-4 py-4 flex flex-wrap items-center gap-3">
        <div class="size-8 rounded-lg bg-hive-400 grid place-items-center text-zinc-950 font-bold">R</div>
        <div class="mr-auto">
          <h1 class="text-lg font-semibold leading-tight">mini RoBee</h1>
          <p class="text-xs text-zinc-400">Telemetria e comandi · {{ robot.robot_id }}</p>
        </div>
        <span
          class="text-xs px-2.5 py-1 rounded-full ring-1"
          :class="mode === 'demo' ? 'ring-hive-500/50 text-hive-400' : 'ring-emerald-500/50 text-emerald-400'"
        >
          {{ mode === 'demo' ? 'Modalità demo · dati simulati' : 'Live · backend' }}
        </span>
        <span class="flex items-center gap-1.5 text-xs text-zinc-400">
          <span class="size-2 rounded-full" :class="connected ? 'bg-emerald-400' : 'bg-red-500'" />
          {{ connected ? 'connesso' : 'disconnesso' }}
        </span>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-6 grid gap-6 lg:grid-cols-3">
      <!-- Mappa -->
      <section class="lg:col-span-2 space-y-3">
        <WarehouseMap :robot="robot" :trail="trail" />
        <p class="text-xs text-zinc-500">
          Magazzino 20 × 12 m. Il robot si muove lungo il corridoio centrale tra le zone A, B, C e la stazione di ricarica.
        </p>
      </section>

      <!-- Stato e comandi -->
      <aside class="space-y-4">
        <div class="rounded-xl bg-zinc-900 ring-1 ring-zinc-800 p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-medium text-zinc-300">Stato</h2>
            <span class="flex items-center gap-1.5 text-sm">
              <span class="size-2 rounded-full" :class="statusColor[robot.status]" />
              {{ statusLabel[robot.status] }}
            </span>
          </div>
          <div>
            <div class="flex justify-between text-xs text-zinc-400 mb-1">
              <span>Batteria</span><span class="font-mono">{{ robot.battery.toFixed(0) }}%</span>
            </div>
            <div class="h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div class="h-full transition-all" :class="batteryColor" :style="{ width: `${robot.battery}%` }" />
            </div>
          </div>
          <dl class="grid grid-cols-3 gap-2 text-xs">
            <div><dt class="text-zinc-500">x</dt><dd class="font-mono">{{ robot.x.toFixed(2) }} m</dd></div>
            <div><dt class="text-zinc-500">y</dt><dd class="font-mono">{{ robot.y.toFixed(2) }} m</dd></div>
            <div><dt class="text-zinc-500">θ</dt><dd class="font-mono">{{ (robot.theta * 180 / Math.PI).toFixed(0) }}°</dd></div>
          </dl>
          <div class="text-sm border-t border-zinc-800 pt-3">
            <template v-if="robot.mission">
              <p class="text-zinc-300">
                Missione #{{ robot.mission.id }}:
                <strong>{{ ZONES[robot.mission.from].label }} → {{ ZONES[robot.mission.to].label }}</strong>
              </p>
              <p class="text-xs text-zinc-500">{{ phaseLabel[robot.mission.phase] }} · {{ robot.mission.source }}</p>
            </template>
            <p v-else class="text-zinc-500">Nessuna missione attiva</p>
            <p v-if="queue.length" class="text-xs text-zinc-500 mt-1">{{ queue.length }} in coda</p>
          </div>
        </div>

        <div class="rounded-xl bg-zinc-900 ring-1 ring-zinc-800 p-4 space-y-3">
          <h2 class="text-sm font-medium text-zinc-300">Nuova missione</h2>
          <div class="flex items-center gap-2 text-sm">
            <label class="sr-only" for="from">Da</label>
            <select id="from" v-model="from" class="flex-1 rounded-lg bg-zinc-800 px-2 py-1.5 ring-1 ring-zinc-700">
              <option v-for="z in zoneIds" :key="z" :value="z">Da {{ z }}</option>
            </select>
            <span class="text-zinc-500">→</span>
            <label class="sr-only" for="to">A</label>
            <select id="to" v-model="to" class="flex-1 rounded-lg bg-zinc-800 px-2 py-1.5 ring-1 ring-zinc-700">
              <option v-for="z in zoneIds" :key="z" :value="z">Verso {{ z }}</option>
            </select>
          </div>
          <button
            class="w-full rounded-lg bg-hive-400 text-zinc-950 font-medium py-2 text-sm hover:bg-hive-500 disabled:opacity-40"
            :disabled="from === to"
            @click="send"
          >
            Porta il pacco
          </button>
          <div class="grid grid-cols-2 gap-2">
            <button class="rounded-lg ring-1 ring-zinc-700 py-1.5 text-sm hover:bg-zinc-800 disabled:opacity-40" :disabled="!robot.mission" @click="cancelMission">
              Annulla
            </button>
            <button class="rounded-lg ring-1 ring-zinc-700 py-1.5 text-sm hover:bg-zinc-800 disabled:opacity-40" :disabled="!!robot.mission" @click="goCharge">
              Ricarica
            </button>
          </div>
          <label v-if="mode === 'demo'" class="flex items-center gap-2 text-xs text-zinc-400">
            <input v-model="autopilot" type="checkbox" class="accent-amber-400">
            Autopilota: missioni casuali quando il robot è libero
          </label>
        </div>

        <div class="rounded-xl bg-zinc-900/50 border border-dashed border-zinc-800 p-4 space-y-2">
          <h2 class="text-sm font-medium text-zinc-400">Agente LLM <span class="text-xs text-zinc-600">· Tappa 4</span></h2>
          <input
            disabled
            placeholder="«Porta il pacco dalla zona A alla B»"
            class="w-full rounded-lg bg-zinc-800/50 px-3 py-2 text-sm ring-1 ring-zinc-800 placeholder:text-zinc-600"
          >
          <p class="text-xs text-zinc-600">Comandi in linguaggio naturale con conferma dell'operatore. In arrivo.</p>
        </div>
      </aside>

      <!-- Storico -->
      <section class="lg:col-span-2 rounded-xl bg-zinc-900 ring-1 ring-zinc-800 p-4">
        <h2 class="text-sm font-medium text-zinc-300 mb-3">Storico missioni</h2>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="text-xs text-zinc-500 text-left">
              <tr><th class="py-1 pr-3">#</th><th class="pr-3">Percorso</th><th class="pr-3">Origine</th><th class="pr-3">Esito</th><th class="text-right">Durata</th></tr>
            </thead>
            <tbody>
              <tr v-for="m in history" :key="m.id" class="border-t border-zinc-800">
                <td class="py-1.5 pr-3 font-mono text-zinc-500">{{ m.id }}</td>
                <td class="pr-3">{{ m.from }} → {{ m.to }}</td>
                <td class="pr-3 text-zinc-400">{{ m.source }}</td>
                <td class="pr-3" :class="m.phase === 'completata' ? 'text-emerald-400' : 'text-red-400'">{{ phaseLabel[m.phase] }}</td>
                <td class="text-right font-mono text-zinc-400">{{ m.endedAt ? ((m.endedAt - m.createdAt) / 1000).toFixed(0) + ' s' : '–' }}</td>
              </tr>
              <tr v-if="!history.length"><td colspan="5" class="py-3 text-zinc-500">Ancora nessuna missione conclusa.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="rounded-xl bg-zinc-900 ring-1 ring-zinc-800 p-4">
        <h2 class="text-sm font-medium text-zinc-300 mb-3">Eventi</h2>
        <ul class="space-y-1 text-xs font-mono max-h-64 overflow-y-auto">
          <li v-for="(e, i) in log" :key="i" :class="e.level === 'warn' ? 'text-hive-400' : 'text-zinc-400'">
            <span class="text-zinc-600">{{ fmtTime(e.t) }}</span> {{ e.msg }}
          </li>
        </ul>
      </section>
    </main>

    <footer class="mx-auto max-w-6xl px-4 pb-8 text-xs text-zinc-600">
      Side project portfolio: ROS2 + Nav2, telemetria MQTT/asyncio/WebSocket, dashboard Nuxt + Tailwind, agente LangGraph.
      <a class="underline hover:text-zinc-400" href="https://github.com/AndreaTalarico96/Mini-RoBee">Codice su GitHub</a>
    </footer>
  </div>
</template>
