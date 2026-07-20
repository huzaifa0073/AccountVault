import './styles.css';
import LogRocket from 'logrocket';
import App from './App.svelte';
import { mount } from 'svelte';

LogRocket.init('dafmhu/accountvalut');

const app = mount(App, {
  target: document.getElementById('app')
});

export default app;
