import init from './web.js';
init().catch(e => { console.error(e); document.getElementById('msg').textContent = 'The app could not start. Please update your browser and reload.'; });
