export class TimerEngine {
  constructor(storage, now = () => Date.now()) { this.storage=storage; this.now=now; this.items=storage.get('timers',[]); if (!Array.isArray(this.items)) this.items=[]; this.items=this.items.filter(t=>t && typeof t.id==='string' && Number.isFinite(t.duration) && t.duration>0 && Number.isFinite(t.remaining) && t.remaining>=0 && Number.isFinite(t.deadline)); this.recent=storage.get('recentTimers',[]); if (!Array.isArray(this.recent)) this.recent=[]; this.recent=this.recent.filter(n=>Number.isFinite(n)&&n>=1000&&n<=359999000).slice(0,8); }
  remaining(t) { return t.running ? Math.max(0,t.deadline-this.now()) : t.remaining; }
  add(duration, label='') { if (!Number.isFinite(duration) || duration<1000 || duration>359999000) throw new Error('Выберите время от 1 секунды до 99 часов.'); const t={id:crypto.randomUUID(),duration,remaining:duration,deadline:this.now()+duration,running:true,label:String(label).slice(0,80)}; this.items.push(t); this.recent=[duration,...this.recent.filter(n=>n!==duration)].slice(0,8); this.persist(); return t; }
  toggle(id) { const t=this.items.find(t=>t.id===id); if (!t) return; if (t.running) { t.remaining=this.remaining(t); t.running=false; } else { t.deadline=this.now()+t.remaining; t.running=true; } this.persist(); }
  cancel(id) { this.items=this.items.filter(t=>t.id!==id); this.persist(); }
  tick() { const due=this.items.filter(t=>t.running && this.remaining(t)<=0); for (const t of due) { t.running=false; t.remaining=0; t.finished=true; } if (due.length) this.persist(); return due; }
  persist() { this.storage.set('timers',this.items); this.storage.set('recentTimers',this.recent); }
}
