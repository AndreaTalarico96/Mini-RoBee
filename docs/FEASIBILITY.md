# Analisi di fattibilità – mini RoBee

Dicembre 2026. Vincoli: solo software, 3-4 ore a settimana, ogni tappa mostrabile da sola.

## Verdetto

**Fattibile**, a patto di tre scelte:

1. **ROS2 e Gazebo girano solo in locale (Docker)**, non nel cloud. Vercel ospita la dashboard e una demo pubblica con dati simulati o registrati.
2. **Partire da pacchetti pronti** (TurtleBot3/TurtleBot4 + mondo semplice + Nav2 di serie), senza scrivere un robot da zero.
3. **Tagliare ogni tappa al minimo mostrabile** prima di aggiungere estensioni.

Stima complessiva per le 4 tappe: **90-130 ore**, cioè **7-10 mesi** al ritmo di 3-4 h/settimana, pause per esami e colloqui comprese.

## Fattibilità per tappa

| Tappa | Difficoltà per il profilo attuale | Ore stimate | Rischio principale | Mitigazione |
|---|---|---|---|---|
| 1. Robot simulato (ROS2 + Gazebo + Nav2) | Alta: tutto nuovo (ROS2, TF, Nav2, Gazebo) | 30-40 | Setup dell'ambiente (GPU, WSL2, versioni) e tuning di Nav2 | Container Docker già pronto; mappa statica del magazzino invece dello SLAM; parametri Nav2 di default |
| 2. Backend di telemetria (MQTT, asyncio, Postgres, WebSocket, Compose) | Media: Python noto, asyncio e pub/sub nuovi | 25-35 | Bridge ROS2→MQTT e gestione dei riavvii | Bridge come nodo rclpy minimale; Mosquitto in Compose; schema dati con `robot_id` da subito |
| 3. Dashboard (Nuxt + Tailwind) | Bassa: Nuxt già usato | 15-20 | Nessuno serio | Modalità demo con dati simulati già pronta (questo repo) |
| 4. Agente LLM (LangGraph) | Bassa-media: LangGraph già usato | 15-25 | Traduzione affidabile frase → missione | Output strutturato (zona di partenza, zona di arrivo, oggetto); conferma dell'operatore obbligatoria |

## Ambiente consigliato

- **ROS2 Jazzy (LTS, Ubuntu 24.04) + Gazebo Harmonic**, in Docker. È la combinazione con più tutorial, esempi TurtleBot e risposte online.
- Alternativa: **ROS2 Lyrical Luth** (LTS uscita a maggio 2026, supportata fino al 2031, Ubuntu 26.04, Gazebo Jetty). Nav2 per Lyrical è disponibile da agosto 2026, ma l'ecosistema di esempi è ancora più povero. Ha senso migrare a fine progetto, come punto da raccontare al colloquio.
- Sviluppo su Windows: WSL2 con WSLg (la grafica di Gazebo funziona) oppure Docker Desktop. Servono almeno 16 GB di RAM; Gazebo con un solo robot gira anche senza GPU dedicata, più lento.

## Cosa va su Vercel e cosa no

| Componente | Dove | Perché |
|---|---|---|
| Dashboard Nuxt | **Vercel** | Sito statico/SSR, deploy automatico a ogni push |
| Demo pubblica | **Vercel** (modalità demo) | Chi apre il link dal CV vede il robot muoversi senza che nulla giri a casa |
| Gazebo, Nav2, nodi ROS2 | Locale (Docker) | Processi pesanti e sempre accesi: impossibili su funzioni serverless |
| Broker MQTT, servizio asyncio, WebSocket, Postgres | Locale (Docker Compose); in futuro una VPS piccola | Vercel non tiene aperte connessioni WebSocket di lunga durata né processi in background |
| Agente LangGraph | Locale nel backend; eventualmente una route API su Vercel solo per la demo testuale | Serve accesso al backend e al robot |

Conseguenza pratica: la dashboard ha due modalità, **demo** (dati generati nel browser, poi replay di missioni registrate) e **live** (si collega al WebSocket del backend locale tramite `NUXT_PUBLIC_TELEMETRY_WS_URL`).

## Costi

- Vercel Hobby, GitHub, ROS2, Gazebo, Mosquitto, Postgres: **0 €**.
- LLM cloud per l'agente: pochi euro al mese con un modello piccolo e poche chiamate di test. Con l'estensione 3 (Ollama locale) il costo va a zero.
- Opzionale: VPS per un backend live pubblico, circa 5 €/mese. Non necessaria per i colloqui: basta la demo + un video.

## Rischi principali

1. **Tempo**: 3-4 h/settimana sono poche per la Tappa 1, dove l'apprendimento è più ripido. Rischio di stallo prima di avere qualcosa da mostrare. → La dashboard demo (Tappa 3 anticipata in forma minima) dà subito un link da mettere nel CV.
2. **Setup di Gazebo**: problemi di driver grafici e versioni sono la causa più comune di settimane perse. → Usare un'immagine Docker nota e fissare le versioni.
3. **Ambito che cresce**: sette estensioni in lista. → Nessuna estensione prima della fine della Tappa 4, salvo i test di guasto (costo basso).
4. **Allineamento con Oversonic**: lo stack interno reale (ROS1 o ROS2, NATS o MQTT) non è noto. → Le competenze restano spendibili presso altre aziende di automazione; chiederlo al primo colloquio.

## Ordine di lavoro consigliato

1. Dashboard in modalità demo su Vercel (fatto: link pubblico subito).
2. Tappa 1 in Docker, con un video di 30 secondi del robot che va da A a B.
3. Tappa 2: bridge + backend, la dashboard passa da demo a live.
4. Tappa 4: agente con conferma dell'operatore.
5. Estensioni 1 e 2 (test di guasto, valutazione dell'agente).
