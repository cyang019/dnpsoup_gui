<template>
  <button type="button" class="btn btn-outline-secondary btn-sm" :disabled="disabled" @click="$emit('click')">
    <i class="fas fa-plus" aria-hidden="true"></i> {{ label }}
  </button>
</template>

<script>
export default {
  name: 'btn-add-vertical',
  props: {
    label: { type: String, required: true },
    disabled: Boolean
  }
}
</script>
