import { createApp } from 'vue';
import App from './App.vue';
import Dashboard from './views/Dashboard.vue';
import './style.css';
const app = createApp(App);
app.component('Dashboard', Dashboard);
app.mount('#app');
