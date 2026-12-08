<template>
  <div class="editable-field">
    <span class="field-label">{{ name }}</span>
    <div v-if="editValue" class="field-editor" @keydown.esc.prevent="editValueCancelClicked">
      <input
        ref="fieldInput"
        :type="type === 'text' ? 'text' : 'number'"
        :aria-label="name"
        step="any"
        v-model="tempValue"
        @keydown.enter.prevent="editValueOkClicked"
      >
      <button type="button" class="btn btn-sm btn-primary" aria-label="Apply change" title="Apply change" @click="editValueOkClicked">
        <i class="fas fa-check" aria-hidden="true"></i>
      </button>
      <button type="button" class="btn btn-sm btn-outline-secondary" aria-label="Cancel edit" title="Cancel" @click="editValueCancelClicked">
        <i class="fas fa-times" aria-hidden="true"></i>
      </button>
    </div>
    <button v-else
      ref="fieldButton"
      type="button"
      class="field-value"
      :aria-label="'Edit ' + name"
      @click="editClicked"
    >
      <span>{{ stateValue === '' ? 'Set value' : stateValue }}</span>
      <i class="fas fa-pen" aria-hidden="true"></i>
    </button>
  </div>
</template>

<script>
export default {
  name: 'input-sync-state',
  props: ['name', 'stateValue', 'type'],
  data () {
    return {
      tempValue: 0,
      editValue: false
    }
  },
  methods: {
    editClicked () {
      this.tempValue = this.stateValue
      this.editValue = true
      this.$nextTick(() => this.$refs.fieldInput.focus())
    },
    editValueOkClicked () {
      this.$emit('input-sync-state-ok-clicked', this.tempValue)
      this.closeEditor()
    },
    editValueCancelClicked () {
      this.closeEditor()
    },
    closeEditor () {
      this.editValue = false
      this.$nextTick(() => {
        if (this.$refs.fieldButton) this.$refs.fieldButton.focus()
      })
    }
  }
}
</script>

<style scoped>
.editable-field {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  gap: .35rem .7rem;
  padding: .3rem 0;
}

.field-label {
  color: var(--muted);
  font-size: .85rem;
  font-weight: 550;
}

.field-value {
  display: inline-flex;
  align-items: center;
  gap: .5rem;
  min-height: 30px;
  max-width: 100%;
  padding: .25rem .55rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--text);
  font-size: .85rem;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
  text-align: left;
}

.field-value:hover {
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.field-value i {
  color: var(--accent);
  font-size: .65rem;
}

.field-editor {
  display: flex;
  flex-wrap: wrap;
  gap: .25rem;
}

.field-editor input {
  width: 8rem;
}
</style>
