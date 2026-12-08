<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { formatDecimal } from '../lang/format';
import { SORT_ORDERS, summarize } from '../notes/note';
import { useNotesStore } from '../notes/notes-store';

import ChoiceChips from './ChoiceChips.vue';
import { LINK_BUTTON } from './control-styles';

const emit = defineEmits<{ goto: [tab: 'notes'] }>();

const { t } = useI18n();
const store = useNotesStore();
const { notes, order } = storeToRefs(store);

const options = computed(() =>
  SORT_ORDERS.map((value) => ({
    key: value,
    value,
    label: t(`overview.order.options.${value}.label`),
    detail: t(`overview.order.options.${value}.detail`),
    hint: t(`overview.order.options.${value}.hint`),
  })),
);

// Numbers are formatted in the language of the app.
const facts = computed(() => {
  const summary = summarize(notes.value);
  return [
    { label: t('overview.facts.count'), value: formatDecimal(summary.count, 0) },
    { label: t('overview.facts.characters'), value: formatDecimal(summary.characters, 0) },
    { label: t('overview.facts.longest'), value: summary.longest ?? t('overview.facts.none') },
  ];
});
</script>

<template>
  <!-- Two cards side by side; on a narrow window one below the other. -->
  <section class="grid gap-3 lg:grid-cols-2">
    <article
      class="flex min-w-0 flex-col gap-2 rounded-lg border border-zinc-300 bg-zinc-50 p-3"
      aria-labelledby="order-heading"
    >
      <h2 id="order-heading" class="text-sm font-semibold">{{ t('overview.order.heading') }}</h2>
      <p class="text-xs text-zinc-600">{{ t('overview.order.description') }}</p>
      <div class="rounded-lg border border-zinc-300 bg-surface p-3">
        <ChoiceChips
          variant="cards"
          :options="options"
          :selected="order"
          :aria-label="t('overview.order.label')"
          data-testid="order-options"
          @choose="store.setOrder"
        />
      </div>
    </article>

    <article
      class="flex min-w-0 flex-col gap-2 rounded-lg border border-zinc-300 bg-zinc-50 p-3"
      aria-labelledby="facts-heading"
    >
      <h2 id="facts-heading" class="text-sm font-semibold">{{ t('overview.facts.heading') }}</h2>
      <dl class="text-sm" data-testid="facts">
        <div
          v-for="fact in facts"
          :key="fact.label"
          class="flex justify-between gap-3 border-b border-dashed border-zinc-300 py-1.5 text-xs"
        >
          <dt class="text-zinc-500">{{ fact.label }}</dt>
          <dd class="text-right">{{ fact.value }}</dd>
        </div>
      </dl>
      <p v-if="notes.length === 0" class="text-xs text-zinc-700" data-testid="overview-no-notes">
        <!-- The line break in the template is no space: the margin keeps the link apart. -->
        <span class="mr-1 font-semibold">{{ t('overview.facts.noNotes') }}</span>
        <button type="button" :class="LINK_BUTTON" @click="emit('goto', 'notes')">
          {{ t('overview.facts.gotoNotes') }}
        </button>
      </p>
    </article>
  </section>
</template>
