/**
 * Telemetria del robot.
 *
 * - Modalità "demo": un piccolo simulatore nel browser muove il robot nel magazzino.
 *   Serve per la demo pubblica su Vercel, dove ROS2 e il backend non girano.
 * - Modalità "live": si collega al WebSocket del backend (Tappa 2) indicato in
 *   NUXT_PUBLIC_TELEMETRY_WS_URL e riceve gli stessi messaggi.
 *
 * Il formato dei messaggi è già pensato per N robot (campo robot_id).
 */

export type ZoneId = 'A' | 'B' | 'C' | 'DOCK'
export type RobotStatus = 'idle' | 'moving' | 'loading' | 'charging' | 'offline'

export interface Point { x: number, y: number }

export interface Mission {
  id: number
  from: ZoneId
  to: ZoneId
  source: 'operatore' | 'autopilota' | 'agente'
  phase: 'in_coda' | 'verso_ritiro' | 'verso_consegna' | 'completata' | 'annullata'
  createdAt: number
  endedAt?: number
}

export interface RobotState {
  robot_id: string
  x: number
  y: number
  theta: number
  battery: number
  status: RobotStatus
  mission: Mission | null
}

export interface LogEvent { t: number, level: 'info' | 'warn', msg: string }

// Mappa del magazzino in metri (20 x 12). Corridoio centrale a y = 6.
export const MAP = { width: 20, height: 12, aisleY: 6 }
export const ZONES: Record<ZoneId, Point & { label: string }> = {
  A: { x: 3, y: 2.5, label: 'Zona A' },
  B: { x: 17, y: 2.5, label: 'Zona B' },
  C: { x: 17, y: 9.5, label: 'Zona C' },
  DOCK: { x: 3, y: 9.5, label: 'Ricarica' },
}
export const SHELVES = [
  { x: 6, y: 1, w: 8, h: 3 },
  { x: 6, y: 8, w: 8, h: 3 },
]

const SPEED = 1.2 // m/s
const TICK_MS = 100
const DRAIN_PER_S = 0.35 // % batteria al secondo in movimento
const CHARGE_PER_S = 4
const LOW_BATTERY = 25

export function useTelemetry() {
  const config = useRuntimeConfig()
  const wsUrl = config.public.telemetryWsUrl as string
  const mode = ref<'demo' | 'live'>(wsUrl ? 'live' : 'demo')
  const connected = ref(false)

  const robot = ref<RobotState>({
    robot_id: 'robee-1',
    x: ZONES.DOCK.x,
    y: ZONES.DOCK.y,
    theta: 0,
    battery: 82,
    status: 'idle',
    mission: null,
  })
  const queue = ref<Mission[]>([])
  const history = ref<Mission[]>([])
  const log = ref<LogEvent[]>([])
  const autopilot = ref(true)
  const trail = ref<Point[]>([])

  let nextId = 1
  let path: Point[] = []
  let timer: ReturnType<typeof setInterval> | null = null
  let idleSince = Date.now()
  let ws: WebSocket | null = null
  let unmounted = false

  function addLog(msg: string, level: LogEvent['level'] = 'info') {
    log.value = [{ t: Date.now(), level, msg }, ...log.value].slice(0, 60)
  }

  // Percorso "a L" lungo il corridoio centrale, per non attraversare gli scaffali.
  function planPath(from: Point, to: Point): Point[] {
    return [
      { x: from.x, y: MAP.aisleY },
      { x: to.x, y: MAP.aisleY },
      { x: to.x, y: to.y },
    ]
  }

  function send(cmd: Record<string, unknown>) {
    if (mode.value === 'live' && ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'cmd', robot_id: robot.value.robot_id, ...cmd }))
      return true
    }
    return false
  }

  function requestMission(from: ZoneId, to: ZoneId, source: Mission['source'] = 'operatore') {
    if (from === to) return
    if (send({ action: 'deliver', from, to })) {
      addLog(`Comando inviato al backend: ${from} → ${to}`)
      return
    }
    const m: Mission = { id: nextId++, from, to, source, phase: 'in_coda', createdAt: Date.now() }
    queue.value.push(m)
    addLog(`Missione #${m.id} in coda: ${ZONES[from].label} → ${ZONES[to].label} (${source})`)
  }

  function cancelMission() {
    if (send({ action: 'cancel' })) return
    const m = robot.value.mission
    if (!m) return
    m.phase = 'annullata'
    m.endedAt = Date.now()
    history.value = [m, ...history.value].slice(0, 20)
    robot.value.mission = null
    robot.value.status = 'idle'
    path = []
    addLog(`Missione #${m.id} annullata dall'operatore`, 'warn')
  }

  function goCharge() {
    if (send({ action: 'charge' })) return
    if (robot.value.mission) return
    path = planPath(robot.value, ZONES.DOCK)
    robot.value.status = 'moving'
    addLog('Rientro alla stazione di ricarica')
  }

  function startNext() {
    const m = queue.value.shift()
    if (!m) return
    m.phase = 'verso_ritiro'
    robot.value.mission = m
    robot.value.status = 'moving'
    path = planPath(robot.value, ZONES[m.from])
    addLog(`Missione #${m.id} avviata: vado a ${ZONES[m.from].label}`)
  }

  function step() {
    const r = robot.value
    const dt = TICK_MS / 1000

    if (r.status === 'charging') {
      r.battery = Math.min(100, r.battery + CHARGE_PER_S * dt)
      if (r.battery >= 95) {
        r.status = 'idle'
        idleSince = Date.now()
        addLog('Ricarica completata')
      }
      return
    }

    if (r.status === 'loading') return

    if (r.status === 'moving' && path.length) {
      const target = path[0]!
      const dx = target.x - r.x
      const dy = target.y - r.y
      const dist = Math.hypot(dx, dy)
      const stepLen = SPEED * dt
      if (dist > 0.01) r.theta = Math.atan2(dy, dx)
      if (dist <= stepLen) {
        r.x = target.x
        r.y = target.y
        path.shift()
      }
      else {
        r.x += (dx / dist) * stepLen
        r.y += (dy / dist) * stepLen
      }
      r.battery = Math.max(0, r.battery - DRAIN_PER_S * dt)
      trail.value = [...trail.value, { x: r.x, y: r.y }].slice(-80)
      if (!path.length) arrived()
      return
    }

    // idle
    if (queue.value.length) {
      if (r.battery < LOW_BATTERY) {
        goCharge()
        return
      }
      startNext()
      return
    }
    if (r.battery < LOW_BATTERY && Math.hypot(r.x - ZONES.DOCK.x, r.y - ZONES.DOCK.y) > 0.1) {
      addLog(`Batteria bassa (${r.battery.toFixed(0)}%)`, 'warn')
      goCharge()
      return
    }
    if (autopilot.value && Date.now() - idleSince > 2500) {
      const ids: ZoneId[] = ['A', 'B', 'C']
      const from = ids[Math.floor(Math.random() * 3)]!
      const to = ids.filter(z => z !== from)[Math.floor(Math.random() * 2)]!
      requestMission(from, to, 'autopilota')
      idleSince = Date.now()
    }
  }

  function arrived() {
    const r = robot.value
    const m = r.mission
    if (!m) {
      // Arrivato alla ricarica
      r.status = 'charging'
      addLog('In ricarica')
      return
    }
    if (m.phase === 'verso_ritiro') {
      r.status = 'loading'
      addLog(`Ritiro del pacco in ${ZONES[m.from].label}`)
      setTimeout(() => {
        if (r.mission !== m) return
        m.phase = 'verso_consegna'
        path = planPath(r, ZONES[m.to])
        r.status = 'moving'
      }, 1200)
      return
    }
    if (m.phase === 'verso_consegna') {
      m.phase = 'completata'
      m.endedAt = Date.now()
      history.value = [m, ...history.value].slice(0, 20)
      r.mission = null
      r.status = 'idle'
      idleSince = Date.now()
      const secs = ((m.endedAt - m.createdAt) / 1000).toFixed(0)
      addLog(`Missione #${m.id} completata in ${secs} s`)
    }
  }

  function connectLive() {
    ws = new WebSocket(wsUrl)
    ws.onopen = () => {
      connected.value = true
      addLog(`Connesso al backend: ${wsUrl}`)
    }
    ws.onclose = () => {
      if (unmounted) return
      connected.value = false
      robot.value.status = 'offline'
      addLog('Connessione al backend persa, nuovo tentativo tra 3 s', 'warn')
      setTimeout(connectLive, 3000)
    }
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data)
        if (msg.type === 'telemetry') {
          Object.assign(robot.value, msg.robot)
          trail.value = [...trail.value, { x: msg.robot.x, y: msg.robot.y }].slice(-80)
        }
        else if (msg.type === 'event') addLog(msg.msg, msg.level ?? 'info')
        else if (msg.type === 'history') history.value = msg.missions
      }
      catch { /* messaggio non valido: ignorato */ }
    }
  }

  onMounted(() => {
    if (mode.value === 'live') {
      connectLive()
    }
    else {
      connected.value = true
      addLog('Modalità demo: dati simulati nel browser')
      timer = setInterval(step, TICK_MS)
    }
  })

  onBeforeUnmount(() => {
    unmounted = true
    if (timer) clearInterval(timer)
    ws?.close()
  })

  return { mode, connected, robot, queue, history, log, autopilot, trail, requestMission, cancelMission, goCharge }
}
