// Offline support. Only works when served over https (or localhost), not from a file.
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  navigator.serviceWorker.register('sw.js').catch(function(e){console.warn('Offline support unavailable:',e)});
}
