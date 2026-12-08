export class AlarmEngine {
  constructor(storage, now=()=>Date.now()) { this.storage=storage; this.now=now; this.items=storage.get('alarms',[]); if (!Array.isArray(this.items)) this.items=[]; this.items=this.items.filter(a=>a && typeof a.id==='string' && Number.isInteger(a.hour) && a.hour>=0 && a.hour<24 && Number.isInteger(a.minute) && a.minute>=0 && a.minute<60 && Array.isArray(a.days) && a.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6)); this.seen=new Set(); this.snoozes=[]; }
  save(data) {
    const a={ id:data.id||crypto.randomUUID(), hour:Number(data.hour), minute:Number(data.minute), label:String(data.label||'').slice(0,80), days:(data.days||[]).map(Number), enabled:data.enabled!==false, sound:['radar','beacon','chime'].includes(data.sound)?data.sound:'radar', snooze:data.snooze!==false, snoozeMinutes:Number(data.snoozeMinutes)||9 };
    if (!Number.isInteger(a.hour)||a.hour<0||a.hour>23||!Number.isInteger(a.minute)||a.minute<0||a.minute>59||a.days.some(d=>!Number.isInteger(d)||d<0||d>6)||a.snoozeMinutes<1||a.snoozeMinutes>15) throw new Error('Проверьте время будильника.');
    const i=this.items.findIndex(x=>x.id===a.id); if (i<0) this.items.push(a); else this.items[i]=a; this.persist(); return a;
  }
  remove(id) { this.items=this.items.filter(a=>a.id!==id); this.snoozes=this.snoozes.filter(s=>s.alarm.id!==id); this.persist(); }
  toggle(id) { const a=this.items.find(a=>a.id===id); if(a) { a.enabled=!a.enabled; this.persist(); } }
  snooze(alarm) { this.snoozes.push({alarm,deadline:this.now()+alarm.snoozeMinutes*60000}); }
  tick() {
    const now=this.now(), d=new Date(now), minuteKey=`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}-${d.getMinutes()}`;
    const due=[];
    for (const a of this.items) {
      const key=a.id+minuteKey;
      if (a.enabled && a.hour===d.getHours() && a.minute===d.getMinutes() && (!a.days.length||a.days.includes(d.getDay())) && !this.seen.has(key)) {
        this.seen.add(key); due.push({...a}); if (!a.days.length) {a.enabled=false;this.persist();}
      }
    }
    for (const s of this.snoozes.filter(s=>s.deadline<=now)) due.push(s.alarm);
    this.snoozes=this.snoozes.filter(s=>s.deadline>now);
    if (this.seen.size>500) this.seen=new Set([...this.seen].slice(-100));
    return due;
  }
  persist() { this.storage.set('alarms',this.items); }
}
