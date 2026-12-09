<script setup lang="ts">
import { MAP, SHELVES, ZONES } from '~/composables/useTelemetry'
import type { Point, RobotState } from '~/composables/useTelemetry'

const props = defineProps<{ robot: RobotState, trail: Point[] }>()

const S = 10 // 1 m = 10 unità SVG
const zoneEntries = Object.entries(ZONES)
const trailPoints = computed(() => props.trail.map(p => `${p.x * S},${p.y * S}`).join(' '))
const heading = computed(() => ({
  x: props.robot.x * S + Math.cos(props.robot.theta) * 7,
  y: props.robot.y * S + Math.sin(props.robot.theta) * 7,
}))
const target = computed(() => {
  const m = props.robot.mission
  if (!m) return null
  const z = m.phase === 'verso_ritiro' ? ZONES[m.from] : ZONES[m.to]
  return { x: z.x * S, y: z.y * S }
})
</script>

<template>
  <svg
    :viewBox="`-4 -4 ${MAP.width * S + 8} ${MAP.height * S + 8}`"
    class="w-full h-auto rounded-xl bg-zinc-900 ring-1 ring-zinc-800"
    role="img"
    aria-label="Mappa del magazzino con la posizione del robot"
  >
    <defs>
      <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#27272a" stroke-width="0.4" />
      </pattern>
    </defs>
    <rect :width="MAP.width * S" :height="MAP.height * S" fill="url(#grid)" stroke="#3f3f46" stroke-width="0.8" rx="2" />

    <!-- corridoio -->
    <line :x1="0" :x2="MAP.width * S" :y1="MAP.aisleY * S" :y2="MAP.aisleY * S" stroke="#3f3f46" stroke-dasharray="3 3" stroke-width="0.6" />

    <!-- scaffali -->
    <g v-for="(s, i) in SHELVES" :key="i">
      <rect :x="s.x * S" :y="s.y * S" :width="s.w * S" :height="s.h * S" fill="#27272a" stroke="#52525b" stroke-width="0.6" rx="1" />
      <text :x="(s.x + s.w / 2) * S" :y="(s.y + s.h / 2) * S + 1.5" text-anchor="middle" font-size="4" fill="#71717a">scaffale</text>
    </g>

    <!-- zone -->
    <g v-for="[id, z] in zoneEntries" :key="id">
      <rect
        :x="z.x * S - 12" :y="z.y * S - 9" width="24" height="18" rx="2"
        :fill="id === 'DOCK' ? '#064e3b55' : '#78350f55'"
        :stroke="id === 'DOCK' ? '#10b981' : '#f59e0b'" stroke-width="0.7"
      />
      <text :x="z.x * S" :y="z.y * S - 11" text-anchor="middle" font-size="4.2" :fill="id === 'DOCK' ? '#6ee7b7' : '#fcd34d'">{{ z.label }}</text>
    </g>

    <!-- traccia e obiettivo -->
    <polyline :points="trailPoints" fill="none" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="1" stroke-linecap="round" />
    <circle v-if="target" :cx="target.x" :cy="target.y" r="3" fill="none" stroke="#fbbf24" stroke-width="0.8" class="animate-pulse" />

    <!-- robot -->
    <g>
      <circle :cx="robot.x * S" :cy="robot.y * S" r="4.8" fill="#fbbf24" stroke="#18181b" stroke-width="1" />
      <line :x1="robot.x * S" :y1="robot.y * S" :x2="heading.x" :y2="heading.y" stroke="#18181b" stroke-width="1.4" stroke-linecap="round" />
    </g>
  </svg>
</template>
