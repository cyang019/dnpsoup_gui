<template>
  <div id="app-main">
    <main-page></main-page>
  </div>
</template>

<script>
  import MainPage from './components/MainPage.vue'

  export default {
    name: 'dnpsoup_gui',
    components: { MainPage }
  }
</script>

<style scoped>
  #app-main {
    width: 100%;
    height: 100%;
  }
</style>
