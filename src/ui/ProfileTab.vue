<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useMicrophoneStore } from '../microphone/microphone-store';
import { useProfileStore } from '../profile/profile-store';
import { useProjectStore } from '../project/project-store';

import { LINK_BUTTON } from './control-styles';
import FactList from './FactList.vue';
import { profileFacts, projectFacts } from './profile-facts';
import ProjectBar from './ProjectBar.vue';

// The tab "Profile", after the export of cam_gradr: two cards, the result on the left where the
// other tabs have their stage, the project on the right. There is exactly one profile; the table
// cannot be changed.
defineEmits<{ goto: ['adjust'] }>();

const { t } = useI18n();
const { profile, warning } = storeToRefs(useProfileStore());
const { target } = storeToRefs(useMicrophoneStore());

const { withRecording } = storeToRefs(useProjectStore());

const project = computed(() => projectFacts(profile.value, withRecording.value));
</script>

<template>
  <section class="grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(20rem,2fr)]">
    <article
      class="flex min-w-0 flex-col gap-2 rounded-lg border p-3"
      :class="
        profile === null
          ? 'border-dashed border-zinc-300 bg-zinc-100'
          : 'border-zinc-300 bg-zinc-50'
      "
      aria-labelledby="profile-heading"
      data-testid="profile-card"
    >
      <h2 id="profile-heading" class="text-sm font-semibold">{{ t('profile.heading') }}</h2>
      <p v-if="profile === null" class="text-xs text-zinc-600" data-testid="profile-empty">
        <!-- The line break in the template is no space: the margin keeps the link apart. -->
        <span class="mr-1">{{ t('profile.empty') }}</span>
        <button
          type="button"
          :class="LINK_BUTTON"
          data-testid="goto-adjust"
          @click="$emit('goto', 'adjust')"
        >
          {{ t('profile.toAdjust') }}
        </button>
      </p>
      <template v-else>
        <p class="text-xs text-zinc-600">{{ t('profile.description') }}</p>
        <div class="rounded-lg border border-zinc-300 bg-surface px-3 py-1.5">
          <FactList :facts="profileFacts(profile, target)" data-testid="profile-facts" />
        </div>
      </template>
      <p
        v-if="warning !== null"
        class="text-xs text-red-700 dark:text-red-400"
        role="alert"
        data-testid="profile-warning"
      >
        {{ warning }}
      </p>
    </article>

    <article
      class="flex min-w-0 flex-col gap-2 rounded-lg border border-zinc-300 bg-zinc-50 p-3"
      aria-labelledby="project-heading"
    >
      <h2 id="project-heading" class="text-sm font-semibold">{{ t('project.heading') }}</h2>
      <FactList :facts="project" data-testid="project-facts" />
      <div class="mt-auto pt-1">
        <ProjectBar />
      </div>
    </article>
  </section>
</template>
