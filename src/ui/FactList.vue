<script setup lang="ts">
import type { Fact } from './profile-facts';

// A table of facts: the name on the left, the value on the right, divided by dashed lines.
defineProps<{ facts: readonly Fact[] }>();
</script>

<template>
  <dl>
    <div
      v-for="fact in facts"
      :key="fact.key"
      class="flex justify-between gap-3 border-b border-dashed border-zinc-300 py-1.5 text-xs"
    >
      <dt class="text-zinc-500">{{ fact.label }}</dt>
      <dd class="text-right" :data-fact="fact.key">{{ fact.value }}</dd>
    </div>
  </dl>
</template>
