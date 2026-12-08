<template>
  <button
    type="button"
    class="btn btn-sm icon-button"
    :class="{ 'is-danger': danger, 'is-blocked': blocked }"
    :title="label"
    :aria-label="label"
    :aria-disabled="blocked || undefined"
    :disabled="disabled"
    @click="$emit('click', $event)"
  >
    <i :class="icon" aria-hidden="true"></i>
  </button>
</template>

<script>
// A small icon-only button. `label` is its accessible name and tooltip, so say what it
// does ("Edit section p1"). `blocked` keeps it clickable (and its tooltip visible) but
// greys it out: use it when a click should only explain why the action isn't possible.
export default {
  name: 'icon-button',
  props: {
    icon: { type: String, required: true },
    label: { type: String, required: true },
    danger: Boolean,
    blocked: Boolean,
    disabled: Boolean
  },
  emits: ['click']
}
</script>

<style scoped>
.icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid transparent;
  background: transparent;
  color: var(--muted);
}

.icon-button:hover:not(:disabled) {
  border-color: var(--control-border);
  background: var(--surface);
  color: var(--text);
}

.icon-button.is-danger:hover:not(:disabled):not(.is-blocked) {
  border-color: var(--danger);
  color: var(--danger);
}

.icon-button.is-blocked {
  opacity: .45;
}
</style>
