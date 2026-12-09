# mini RoBee

Un robot simulato in ROS2 che si comanda a voce o per iscritto tramite un agente LLM, con backend di telemetria in tempo reale e dashboard web.

Progetto portfolio: copre ROS2/Nav2, Python asyncio, MQTT e WebSocket, Docker, Vue/Nuxt + Tailwind e agenti LangGraph.

**Demo live della dashboard:** vedi il link del deploy Vercel nella sezione *About* del repo (modalità demo, dati simulati nel browser).

## Architettura

```
 Gazebo + Nav2 (ROS2)          Docker Compose                         Vercel
┌──────────────────┐   MQTT   ┌───────────────────────────────┐  WS  ┌───────────────┐
│ robot simulato    │ ───────▶ │ Mosquitto → servizio asyncio   │ ───▶ │ dashboard Nuxt │
│ mission_executor  │ ◀─────── │ Postgres · REST · WebSocket    │ ◀─── │ + Tailwind     │
└──────────────────┘   cmd    └───────────────────────────────┘ cmd  └───────────────┘
                                         ▲
                                         │ missioni confermate
                                 ┌───────────────┐
                                 │ agente LangGraph│
                                 └───────────────┘
```

Topic MQTT per robot (`robee/{id}/telemetry`, `robee/{id}/cmd`) e `robot_id` ovunque, per poter passare a più robot.

## Struttura

| Cartella | Tappa | Stato |
|---|---|---|
| [`ros2_ws/`](ros2_ws/) | 1 – Robot simulato (ROS2 Jazzy, Gazebo Harmonic, Nav2) | da fare |
| [`backend/`](backend/) | 2 – Telemetria (MQTT, asyncio, Postgres, WebSocket) | da fare, contratto definito |
| [`dashboard/`](dashboard/) | 3 – Dashboard (Nuxt 4 + Tailwind 4) | **modalità demo pronta** |
| [`agent/`](agent/) | 4 – Agente LLM (LangGraph) | da fare |
| [`docs/`](docs/) | Analisi di fattibilità | [FEASIBILITY.md](docs/FEASIBILITY.md) |

## Dashboard

```bash
cd dashboard
npm install
npm run dev            # modalità demo
NUXT_PUBLIC_TELEMETRY_WS_URL=ws://localhost:8000/ws npm run dev   # modalità live (Tappa 2)
```

Senza `NUXT_PUBLIC_TELEMETRY_WS_URL` la dashboard simula il robot nel browser: missioni tra le zone, batteria, ricarica automatica. Con la variabile impostata riceve la telemetria dal backend con lo stesso formato di messaggi.

Il deploy su Vercel parte a ogni push su `main` (root directory: `dashboard`).

## Cosa succede quando le cose vanno male

*Sezione in arrivo con i test di guasto (rete degradata, bridge spento a metà missione, batteria scarica).*
