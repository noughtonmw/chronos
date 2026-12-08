export class PWAController {
  async register() {
    if (!('serviceWorker' in navigator)) return;
    try { this.registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}); }
    catch(e) { this.error=e.message; }
  }
  async update(canReload) {
    if(!this.registration) return 'Service Worker недоступен.';
    await this.registration.update();
    if(!this.registration.waiting) return 'Обновлений нет. Если загрузка ещё идёт, повторите позже.';
    if(!canReload) return 'Завершите секундомер, таймеры и сценарий перед обновлением.';
    navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
    this.registration.waiting.postMessage({type:'ACTIVATE'});
    return 'Обновление…';
  }
}
