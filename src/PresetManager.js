import { validateConfig } from './ForceEngine.js';
import { SettingsStorage } from './SettingsStorage.js';
export class PresetManager {
  constructor(storage) { this.storage = storage; this.items = storage.get('presets',[]); if (!Array.isArray(this.items)) this.items = []; this.items = this.items.filter(p=>{try { validateConfig(p.config); return typeof p.name === 'string'; } catch { return false; }}); }
  save(name, config, id = crypto.randomUUID()) { const p = {id, name:String(name).trim().slice(0,80), config:validateConfig(config)}; if (!p.name) throw new Error('Введите название пресета.'); const i = this.items.findIndex(p=>p.id === id); if (i<0) this.items.push(p); else this.items[i] = p; this.persist(); return p; }
  duplicate(id) { const p=this.items.find(p=>p.id===id); if (p) return this.save(p.name+' — копия',p.config); }
  remove(id) { this.items=this.items.filter(p=>p.id!==id); this.persist(); }
  persist() { if (!this.storage.set('presets',this.items)) throw new Error(this.storage.error); }
  export(settings) { return JSON.stringify({ app:'Chronos',version:1,settings:SettingsStorage.validate(settings),presets:this.items },null,2); }
  import(text) {
    if (text.length > 1000000) throw new Error('Файл слишком большой (максимум 1 МБ).');
    const d = JSON.parse(text);
    if (d.app!=='Chronos' || d.version!==1 || !Array.isArray(d.presets) || d.presets.length>200) throw new Error('Неверный формат Chronos JSON.');
    const items = d.presets.map(p=>({ id:crypto.randomUUID(), name:String(p.name||'').trim().slice(0,80), config:validateConfig(p.config) }));
    if (items.some(p=>!p.name)) throw new Error('У пресета нет названия.');
    const settings = SettingsStorage.validate(d.settings||{});
    this.items = items; this.persist(); this.storage.set('settings',settings); return settings;
  }
}
