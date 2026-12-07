import { createApp } from 'vue'

import App from './App.vue'
import store from './store'

import 'bootstrap-css-only/css/bootstrap.min.css'
import '../../resources/font-awesome-icons/css/all.min.css'
import './workspace.css'

createApp(App).use(store).mount('#app')
