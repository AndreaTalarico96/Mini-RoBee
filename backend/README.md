# Tappa 2 – Backend di telemetria

Python asyncio, MQTT (Mosquitto), Postgres, WebSocket e REST, tutto in Docker Compose.

Contratto già usato dalla dashboard (`dashboard/app/composables/useTelemetry.ts`):

**Topic MQTT**
- `robee/{robot_id}/telemetry` – posizione, batteria, stato
- `robee/{robot_id}/cmd` – comandi verso il robot

**WebSocket backend → dashboard**
```json
{ "type": "telemetry", "robot": { "robot_id": "robee-1", "x": 3.0, "y": 9.5, "theta": 0, "battery": 82, "status": "idle", "mission": null } }
{ "type": "event", "level": "info", "msg": "Missione #3 completata" }
{ "type": "history", "missions": [] }
```

**WebSocket dashboard → backend**
```json
{ "type": "cmd", "robot_id": "robee-1", "action": "deliver", "from": "A", "to": "B" }
{ "type": "cmd", "robot_id": "robee-1", "action": "cancel" }
{ "type": "cmd", "robot_id": "robee-1", "action": "charge" }
```

Da fare:
- [ ] Bridge ROS2 → MQTT (nodo rclpy)
- [ ] Servizio asyncio: MQTT → Postgres + fan-out WebSocket
- [ ] API REST per lo storico missioni
- [ ] `docker-compose.yml` con Mosquitto, Postgres, backend
- [ ] CI con GitHub Actions
