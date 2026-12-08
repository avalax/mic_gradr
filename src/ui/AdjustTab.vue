<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatDecimal } from '../lang/format';
import { SPEECH_TARGET } from '../level/verdict';
import { useMicrophoneStore } from '../microphone/microphone-store';

import LevelMeter from './LevelMeter.vue';
import { adjustStatus } from './tab-status';
import type { StatusLevel } from './tab-status';

const { t } = useI18n();
const microphone = useMicrophoneStore();
const { status, errorCode, errorMessage, readings, verdict, deviceLabel } = storeToRefs(microphone);

// The band above the stage names the state of the measurement; it is always there, so that the
// stage never moves when the measurement starts.
const band = computed(() => {
  if (status.value === 'live') {
    const device = deviceLabel.value === '' ? t('microphone.band.unnamed') : deviceLabel.value;
    return t('microphone.band.live', { device });
  }
  if (status.value === 'starting') {
    return t('microphone.band.starting');
  }
  if (errorCode.value === 'permissionDenied') {
    return t('microphone.band.noAccess');
  }
  if (errorCode.value === 'notFound' || errorCode.value === 'disconnected') {
    return t('microphone.band.noMicrophone');
  }
  return t('microphone.band.idle');
});

// The square before the verdict repeats its quality in color, as the mini scale of the tab does.
const DOT: Readonly<Record<StatusLevel, string>> = {
  off: 'bg-zinc-400',
  bad: 'bg-[#b2402f]',
  warn: 'bg-[#c9962a]',
  ok: 'bg-[#4f8f5b]',
};

// The peak the verdict is about; without speech the highest peak there is.
const peak = computed(() => formatDecimal(readings.value.speechPeak ?? readings.value.windowPeak));
</script>

<template>
  <!-- The work area on the left, the text column on the right; on a narrow window the text comes
       first. -->
  <section class="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(16rem,24rem)] lg:items-start lg:gap-6">
    <aside class="space-y-3 pb-4 lg:col-start-2 lg:row-start-1 lg:pb-0">
      <p class="text-sm text-zinc-700">{{ t('adjust.intro.purpose') }}</p>
      <p class="text-sm text-zinc-700">{{ t('adjust.intro.howTo') }}</p>
      <p class="text-xs text-zinc-500">{{ t('adjust.privacy') }}</p>
    </aside>

    <div class="w-full min-w-0 max-w-[calc((100vh-15rem)*16/9)] lg:col-start-1 lg:row-start-1">
      <div
        class="rounded-t border-b-(length:--band-line) border-zinc-700 bg-zinc-200 px-1 py-1.5 text-center text-[11px] font-semibold leading-tight text-zinc-800"
        data-testid="stage-band"
      >
        {{ band }}
      </div>
      <div
        v-if="verdict !== null"
        class="flex aspect-video flex-col justify-center gap-5 rounded-b border border-t-0 border-zinc-300 bg-zinc-50 px-8 py-6"
        data-testid="stage-live"
      >
        <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <b class="flex items-center gap-2.5 text-2xl font-semibold" data-testid="verdict">
            <span class="size-3.5 rounded-sm" :class="DOT[adjustStatus(verdict).level]"></span>
            {{ t(`level.verdicts.${verdict}`) }}
          </b>
          <span class="ml-auto font-mono text-2xl tabular-nums" data-testid="peak-value">
            {{ peak }} <small class="text-xs text-zinc-500">{{ t('level.peakUnit') }}</small>
          </span>
        </div>
        <LevelMeter
          :current="readings.current"
          :peak="readings.speechPeak"
          :target="SPEECH_TARGET"
          :verdict="verdict"
        />
      </div>
      <!-- Before the measurement and after an error: dashed, with the state or the error. -->
      <div
        v-else
        class="flex aspect-video flex-col items-center justify-center gap-3 rounded-b border-2 border-t-0 border-dashed border-zinc-300 bg-zinc-100 p-6 text-center text-sm font-semibold text-zinc-800"
        data-testid="stage-placeholder"
      >
        <p
          v-if="errorMessage !== null"
          class="max-w-md rounded-md bg-red-700 px-3 py-2 text-sm font-normal text-white shadow-lg"
          role="alert"
          data-testid="stage-error"
        >
          {{ errorMessage }}
        </p>
        <p v-else>{{ t('microphone.placeholder') }}</p>
      </div>
    </div>
  </section>
</template>
