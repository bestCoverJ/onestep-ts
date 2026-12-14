<script setup lang="ts">
import { useClock } from './clock'
defineProps<{ detailed?: boolean }>()
const { parts, seconds, analog } = useClock()
</script>

<template>
  <div class="timepiece" :class="{ detailed }" role="img" :aria-label="parts.date + ' ' + parts.period + parts.time"
    :data-summary="parts.period + parts.time + ' · ' + parts.date">
    <svg v-if="analog" viewBox="-101 -101 202 202" aria-hidden="true">
      <circle r="100" fill="var(--dial)" stroke="currentColor" stroke-opacity=".14" stroke-width="1.4"/>
      <g stroke="currentColor" stroke-linecap="round">
        <path v-for="i in 60" :key="i" :d="i%5 ? 'M0 -92V-88' : 'M0 -92V-82'"
          :opacity="i%5 ? .55 : 1" :stroke-width="i%5 ? 1.3 : 3" :transform="'rotate('+6*i+')'"/>
      </g>
      <g fill="currentColor" text-anchor="middle" class="dial-numerals">
        <text y="-56">12</text><text x="64" y="8">3</text><text y="72">6</text><text x="-64" y="8">9</text>
      </g>
      <g stroke-linecap="round" stroke="currentColor">
        <path v-for="(angle,i) in parts.angles.slice(0, seconds ? 3 : 2)" :key="i" :transform="'rotate('+angle+')'"
          :d="['M0 6V-47','M0 6V-75','M0 20V-89'][i]" :stroke-width="[8,5.2,1.9][i]" :stroke="i === 2 ? '#f26732' : 'currentColor'"/>
      </g>
      <circle r="6" fill="#f26732"/><circle r="2.5" fill="var(--dial)"/>
    </svg>
    <div v-else class="digital-time">
      <strong>{{ parts.time }}</strong>
      <span v-if="seconds || parts.period">{{ parts.period }} {{ seconds ? parts.seconds + ' 秒' : '' }}</span>
      <span class="short-date">{{ parts.date }} 周{{ parts.day }}</span>
    </div>
    <div class="clock-calendar"><b>星期{{ parts.day }}</b><strong>{{ parts.date }}</strong>
      <span v-if="detailed">{{ parts.year }} 年</span><span>{{ parts.zone }}</span></div>
  </div>
</template>

<style>
.timepiece { --dial:#fffefa; --digits:#152435; --warm:#a5441d; display:flex; align-items:center; justify-content:center;
  color:var(--digits); background:#f1efea; height:100%; width:100%; min-height:0; gap:5%; font-variant-numeric:tabular-nums; }
[data-theme="dark"] .timepiece { --dial:#172433; --digits:#f8f7ec; --warm:#ff966b; background:#0d1522; }
.timepiece .dial-numerals { font-size: 23px; font-weight: 650; font-family: var(--onestep-font); }
.timepiece svg { height:90%; max-width:90%; aspect-ratio:1 }
.digital-time { display:grid; justify-items:center; gap:.3em; font-size:8cqi; line-height:1.2 }
.digital-time strong {font:650 28cqi/1.1 var(--onestep-font); letter-spacing:-.03em}
.clock-calendar {display:none; gap:.6em}
.clock-calendar b {color:var(--warm);font-size:1.1em}
.clock-calendar strong {font-size:1.85em;white-space:nowrap}
:is([data-size="wide"],.clock-stage) .timepiece .clock-calendar {display:grid;font-size:clamp(12px,3.8cqi,18px)}
:is([data-size="wide"],.clock-stage) .timepiece svg {max-width:44%;max-height:224px}
:is([data-size="wide"],.clock-stage) .digital-time {font-size:clamp(13px,4cqi,20px)}
:is([data-size="wide"],.clock-stage) .digital-time strong {font-size:min(13cqi,68px)}
:is([data-size="wide"],.clock-stage) .short-date {display:none}
.clock-stage {container-type:inline-size;height:100%;min-height:210px}
.clock-stage .timepiece {background:none}
@container (width < 480px) {
  .clock-stage .timepiece {flex-direction:column; gap:18px; min-height:370px}
  .clock-stage .timepiece svg {height:52%;max-width:80%}
  .clock-stage .clock-calendar {text-align:center}
}
</style>
