<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useMicrophoneStore } from '../microphone/microphone-store';

// The stage of the tabs that show the level: the band names the state of the measurement and is
// always there, so that the stage never moves when the measurement starts. Below it the running
// measurement (the slot), or before it and after an error a dashed placeholder with the state or
// the error. It is as wide as the height of the window allows at 16:9, never wider than its track,
// and the same on every tab; the tab gives its work area that width and the text column the rest.
// While measuring, a hint over the bottom edge says how to speak; the content leaves room for it.
// Before the measurement the placeholder names what the tab needs the microphone for.
// A tab may name the measurement in the band its own way (`liveBand`), and may go without a hint.
const props = defineProps<{ hint?: string | undefined; placeholder: string; liveBand?: string }>();

const { t } = useI18n();
const { status, errorCode, errorMessage, verdict, deviceLabel } = storeToRefs(useMicrophoneStore());

const band = computed(() => {
  if (status.value === 'live') {
    const device = deviceLabel.value === '' ? t('microphone.band.unnamed') : deviceLabel.value;
    return props.liveBand ?? t('microphone.band.live', { device });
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
</script>

<template>
  <div class="w-[calc((100vh-15rem)*16/9)] min-w-0 max-w-full">
    <div
      class="rounded-t border-b-(length:--band-line) border-zinc-700 bg-zinc-200 px-1 py-1.5 text-center text-[11px] font-semibold leading-tight text-zinc-800"
      data-testid="stage-band"
    >
      {{ band }}
    </div>
    <div
      v-if="verdict !== null"
      class="relative flex aspect-video flex-col justify-center gap-5 rounded-b border border-t-0 border-zinc-300 bg-zinc-50 px-8 pb-16 pt-6"
      data-testid="stage-live"
    >
      <slot :verdict="verdict"></slot>
      <div
        v-if="hint !== undefined"
        class="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center text-center"
      >
        <p
          class="max-w-xl rounded-md bg-zinc-950/75 px-3 py-1.5 text-xs leading-snug text-white"
          data-testid="stage-hint"
        >
          {{ hint }}
        </p>
      </div>
    </div>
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
      <p v-else>{{ placeholder }}</p>
    </div>
  </div>
</template>
