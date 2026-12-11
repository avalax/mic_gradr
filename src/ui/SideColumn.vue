<script setup lang="ts">
// The side column beside the stage: a band with its name, as high as the band over the stage, and
// below it the content, as high as the stage.
defineProps<{ title: string }>();
</script>

<template>
  <div class="flex flex-col overflow-hidden rounded bg-zinc-50">
    <div
      class="border-b-(length:--band-line) border-zinc-700 bg-zinc-200 px-1 py-1.5 text-center text-[11px] font-semibold leading-tight text-zinc-800"
    >
      {{ title }}
    </div>
    <div class="flex flex-1 flex-col gap-2 rounded-b border border-t-0 border-zinc-300 p-2 text-xs">
      <slot></slot>
    </div>
  </div>
</template>
