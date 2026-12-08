export const defaults = { language: 'ru', hour12: false, theme: 'dark', profile: 'auto', style: 'current', restoreForce: false, gestureZone: 'center', holdMs: 2500, returnTab: 'stopwatch' };
export class SettingsStorage {
  constructor(backend) { this.error = ''; try { this.backend = backend || globalThis.localStorage; } catch { this.backend = null; this.error = 'Локальное хранилище недоступно.'; } }
  get(key, fallback) { try { const s = this.backend.getItem('chronos.v1.'+key); return s === null ? fallback : JSON.parse(s); } catch { this.error = 'Хранилище недоступно или данные повреждены.'; return fallback; } }
  set(key, value) { try { this.backend.setItem('chronos.v1.'+key,JSON.stringify(value)); return true; } catch { this.error = 'Не удалось сохранить данные. Освободите место и повторите.'; return false; } }
  remove(key) { try { this.backend.removeItem('chronos.v1.'+key); return true; } catch { return false; } }
  settings() { const c = { ...defaults, ...this.get('settings',{}) }; return SettingsStorage.validate(c); }
  static validate(c) {
    const enums = { language:['ru','en'], theme:['dark','light','auto'], profile:['auto','iphone11','notch','island'], style:['current','legacy'], gestureZone:['left','center','right'], returnTab:['world','alarms','stopwatch','timers'] };
    const out = { ...defaults };
    for (const key of Object.keys(enums)) if (enums[key].includes(c[key])) out[key] = c[key];
    out.hour12 = c.hour12 === true; out.restoreForce = c.restoreForce === true;
    out.holdMs = [2000,2500,3500].includes(c.holdMs) ? c.holdMs : 2500;
    return out;
  }
}
export async function makePIN(pin, salt = crypto.randomUUID()) {
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pin));
  return { salt, hash: Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('') };
}
