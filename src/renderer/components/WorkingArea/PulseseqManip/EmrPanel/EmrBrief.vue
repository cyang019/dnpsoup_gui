<template>
  <div class="emr-brief">
    <div v-if="!editing" class="item-card">
      <div class="item-head">
        <strong class="item-name">{{ emr.name }}</strong>
        <icon-button icon="fas fa-pen" :label="`Edit component ${emr.name}`" @click="editing = true"/>
        <icon-button icon="far fa-trash-alt" danger :blocked="usedBy.length > 0"
          :label="usedBy.length ? `Can't delete ${emr.name}: used in ${usedList}` : `Delete component ${emr.name}`"
          @click="deleteClicked"/>
      </div>
      <ul class="channel-list">
        <li v-for="(channel, index) in emr.channels" :key="index">
          <span class="spin-tag">{{ channel.spinType }}</span>
          γB₁ {{ formatHz(channel.frequency) }}, phase {{ channel.phase }}°
        </li>
        <li v-if="!emr.channels.length" class="text-muted">No channels: this component does nothing.</li>
      </ul>
      <p class="usage" :class="{ unused: !usedBy.length }">
        <template v-if="usedBy.length">Used in {{ usedList }}</template>
        <template v-else>Not used by any section yet</template>
      </p>
      <p v-if="message" class="item-message" role="alert">{{ message }}</p>
    </div>
    <edit-emr v-else
      :emr="emr"
      :emrIndex="emrIndex"
      :purpose="'edit'"
      @edit-emr-finish="editing = false"
    />
  </div>
</template>

<script>
import { mapActions, mapState } from 'vuex'
import EditEmr from './EditEmr.vue'
import IconButton from '../../common/IconButton.vue'
import { formatHz, listNames, sectionsUsingComponent } from '../usage.js'

export default {
  name: 'emr-brief',
  props: ['emr', 'emrIndex'],
  components: {
    EditEmr,
    IconButton
  },
  data () {
    return {
      editing: false,
      message: ''
    }
  },
  computed: {
    ...mapState('pulseseq', ['sections']),
    usedBy () {
      return sectionsUsingComponent(this.sections, this.emr.name)
    },
    usedList () {
      return listNames(this.usedBy)
    }
  },
  watch: {
    usedBy () {
      this.message = ''
    }
  },
  methods: {
    ...mapActions('pulseseq', ['deleteEmrByName']),
    formatHz,
    async deleteClicked () {
      if (this.usedBy.length) {
        this.message = `${this.emr.name} is used in ${this.usedList}. Remove it from ` +
          `${this.usedBy.length > 1 ? 'those sections' : 'that section'} first.`
        return
      }
      await this.deleteEmrByName(this.emr.name)
    }
  }
}
</script>
