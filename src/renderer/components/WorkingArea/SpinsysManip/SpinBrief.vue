<template>
  <div class="spin-brief">
    <button
      v-if="!showDetails"
      type="button"
      class="spin-chip"
      @click="showDetails=true"
    >
      <span class="spin-id">#{{ spin.id }}</span> {{ spin.spinType }}
    </button>
    <div v-else>
      <div v-if="!editing" class="card spin-details">
        <div class="card-body">
          <button type="button" class="spin-chip mb-2" @click="showDetails=false">
            <span class="spin-id">#{{ spin.id }}</span> {{ spin.spinType }}
          </button>
          <div class="d-flex flex-column">
            <div class="p">x: {{spin.x}}, y: {{spin.y}}, z: {{spin.z}}</div>
            <div class="p">t1: {{spin.t1}}, t2: {{spin.t2}}</div>
            <div class="d-flex flex-row justify-content-end">
              <button type="button" class="btn btn-light btn-sm" aria-label="Edit spin"
                @click="editClicked"
              >
                <span class="text-secondary"><i class='fas fa-pen'></i></span>
              </button>
              <button type="button" class="btn btn-light btn-sm" aria-label="Delete spin"
                @click="removeSpin(spin.id)"
              >
                <span class="text-secondary"><i class='far fa-trash-alt'></i></span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div v-else>
        <edit-spin
          :spin="spin"
          v-on:edit-spin-finish="editing=false"
        ></edit-spin>
      </div>
    </div>
  </div>
</template>

<script>
import { mapActions } from 'vuex'
import EditSpin from './EditSpin.vue'

export default {
  name: 'spin-brief',
  components: {
    EditSpin
  },
  props: ['spin'],
  data () {
    return {
      showDetails: false,
      editing: false
    }
  },
  methods: {
    ...mapActions('spinsys', ['removeSpin']),
    editClicked () {
      this.editing = true
    }
  }
}
</script>

<style scoped>
.spin-brief {
  min-width: 0;
  margin: .15rem .3rem .15rem 0;
}

.spin-chip {
  min-height: 30px;
  padding: .25rem .58rem;
  border: 1px solid var(--accent-border);
  border-radius: 7px;
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-weight: 650;
}

.spin-chip:hover {
  border-color: var(--accent);
}

.spin-id {
  opacity: .8;
  font: .73rem var(--mono);
}

.spin-details .card-body {
  padding: .55rem;
  font-size: .84rem;
}
</style>
