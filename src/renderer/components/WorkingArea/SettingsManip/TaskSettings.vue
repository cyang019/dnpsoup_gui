<template>
  <div class="card">
    <div class="card-header">
      <span>Task settings</span>
    </div>
    <div class="card-body">
      <div class="d-flex flex-column">
        <div class="task-picker" role="group" aria-label="Simulation task">
          <button v-for="(option, index) in taskCandidates" 
            :key="index"
            @click="taskNameSelected(option)"
            class="task-quick-btn badge"
            :class="{ 'task-selected': stateTaskName === option }"
            :aria-pressed="stateTaskName === option"
          >
            {{ taskLabel(option) }}
          </button>
        </div>
        <div class="d-flex flex-column">
          <div class="p m-1">
            <span>Task Name: </span>
            <span
              class="bg-light m-1 px-2 py-1"
            >
              {{ stateTaskName === 'Default' ? 'Choose a task' : taskLabel(stateTaskName) }}
            </span>
          </div>

          <component v-bind:is="currentTaskForm">
          </component>
        </div>
      </div>
      </div>
  </div>
</template>

<script>
import { mapState, mapActions } from 'vuex'
import { taskLabel } from '../../../results'
import DefaultForm from './TaskForms/DefaultForm.vue'
import BuildUpForm from './TaskForms/BuildUpForm.vue'
import EigenValuesForm from './TaskForms/EigenValuesForm.vue'
import FieldProfileForm from './TaskForms/FieldProfileForm.vue'
import IntensityForm from './TaskForms/IntensityForm.vue'
import PowderBuildUpForm from './TaskForms/PowderBuildUpForm.vue'
import PowderBuildUpEnhancementForm from './TaskForms/PowderBuildUpEnhancementForm.vue'
import PowderIntensityForm from './TaskForms/PowderIntensityForm.vue'
import Scan1dForm from './TaskForms/Scan1dForm.vue'
import Scan2dForm from './TaskForms/Scan2dForm.vue'

export default {
  name: 'task-settings',
  components: {
    DefaultForm,
    EigenValuesForm,
    FieldProfileForm,
    IntensityForm,
    BuildUpForm,
    PowderBuildUpForm,
    PowderBuildUpEnhancementForm,
    PowderIntensityForm,
    Scan1dForm,
    Scan2dForm
  },
  computed: {
    ...mapState('SimSettings', {
      // 'taskOptions': state => state.taskOptions,
      'taskCandidates': state => state.taskCandidates,
      'tasksSingleton': state => state.tasksSingleton,
      'tasksComposite': state => state.tasksComposite,
      'tasks1d': state => state.tasks1d,
      'tasks2d': state => state.tasks2d,
      'stateTaskName': state => state.simulation.task.name
    }),
    currentTaskForm () {
      return this.stateTaskName + 'Form'
    }
  },
  data () {
    return {
      taskName: 'Default',
      editTaskName: false
    }
  },
  methods: {
    taskLabel,
    ...mapActions('SimSettings', ['setTaskName']),

    init () {
      this.taskName = String(this.stateTaskName)
    },
    taskNameSelected (name) {
      this.setTaskName(name)
      this.taskName = String(this.stateTaskName)
      this.editTaskName = false
    },
    taskNameChanged () {
      this.editTaskNameOkClicked()
      this.editTaskName = false
    },
    editTaskNameOkClicked () {
      this.setTaskName(this.taskName)
      this.editTaskName = false
    },
    editTaskNameCancelClicked () {
      this.editTaskName = false
    }
  },
  mounted () {
    this.init()
  }
}
</script>

<style scoped>
.task-picker {
  display: flex;
  flex-wrap: wrap;
  gap: .35rem;
  margin-bottom: .4rem;
}

#home button.task-selected {
  border-color: var(--accent-border);
  background: var(--accent-soft);
  color: var(--accent-hover);
}
</style>
