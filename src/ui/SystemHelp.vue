<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import type { GainPlace } from '../adjust/adjust-store';

import ChoiceChips from './ChoiceChips.vue';
import { LINK_BUTTON } from './control-styles';
import { detectSystem, OPERATING_SYSTEMS, WINDOWS_SOUND_SETTINGS } from './operating-system';
import type { OperatingSystem } from './operating-system';

// The help in the text column of the tab "Adjust level": where the control of the operating system
// lies. The system of the browser is chosen first; the others can be chosen. With the level set on
// the device, that comes first, and the control of the operating system is named for checking.
defineProps<{ place: GainPlace }>();

const { t } = useI18n();
const system = ref<OperatingSystem>(detectSystem(navigator.userAgent));

const options = computed(() =>
  OPERATING_SYSTEMS.map((key) => ({ key, value: key, label: t(`adjust.help.names.${key}`) })),
);
</script>

<template>
  <div class="space-y-2" data-testid="system-help">
    <p v-if="place === 'device'" class="text-xs text-zinc-600" data-testid="device-help">
      {{ t('adjust.help.device') }}
    </p>
    <h3 class="text-sm font-semibold">{{ t('adjust.help.title') }}</h3>
    <ChoiceChips
      :options="options"
      :selected="system"
      :aria-label="t('adjust.help.systems')"
      data-testid="system-choice"
      @choose="system = $event"
    />
    <p class="text-xs text-zinc-600" data-testid="system-path">
      {{ t(`adjust.help.paths.${system}`) }}
      <a v-if="system === 'windows'" :href="WINDOWS_SOUND_SETTINGS" :class="LINK_BUTTON">
        {{ t('adjust.instruction.openSettings') }}
      </a>
    </p>
    <p class="text-xs text-zinc-500">{{ t('adjust.help.noAccess') }}</p>
    <p class="text-xs text-zinc-500">{{ t('adjust.help.conference') }}</p>
  </div>
</template>
