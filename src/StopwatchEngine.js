import { nearestCentisecond } from './ForceEngine.js';
export function formatTime(ms, decimal = ',') {
  const cs = Math.max(0, Math.floor(ms / 10)), sec = Math.floor(cs / 100), min = Math.floor(sec / 60);
  return `${String(min).padStart(2,'0')}:${String(sec % 60).padStart(2,'0')}${decimal}${String(cs % 100).padStart(2,'0')}`;
}
export class StopwatchEngine {
  constructor(force, clock = { mono: () => performance.now(), wall: () => Date.now() }) {
    this.force = force; this.clock = clock; this.running = false; this.elapsed = 0; this.laps = []; this.lapBaseCS = 0; this.lastPaintCS = 0; this.lastInput = -Infinity;
  }
  value() { return this.elapsed + (this.running ? Math.max(0, this.clock.mono() - this.started) : 0); }
  paint() { const v = this.value(); this.lastPaintCS = Math.max(this.lastPaintCS, Math.floor(v / 10)); return v; }
  accept() { const now = this.clock.mono(); if (now - this.lastInput < 120) return false; this.lastInput = now; return true; }
  start() { if (this.running || !this.accept()) return false; this.started = this.clock.mono(); this.running = true; return true; }
  capture(action) {
    const realCS = Math.floor(this.value() / 10), base = action === 'lap' ? this.lapBaseCS : 0;
    const decision = this.force.preview(action, realCS - base);
    let cs = realCS;
    if (decision.eligible) {
      if (decision.exact !== null && decision.exact !== undefined) {
        const proposed = base + decision.exact;
        if (proposed < Math.max(this.lastPaintCS, this.lapBaseCS)) this.force.reject('Точное время уже прошло. Сценарий отключён; показан реальный результат.');
        else cs = proposed;
      } else if (decision.target !== null) {
        cs = base + nearestCentisecond(realCS - base, decision.target, Math.max(0, this.lastPaintCS - base, this.lapBaseCS - base));
      }
      if (this.force.active) this.force.commit(cs - base);
    }
    this.elapsed = cs * 10; this.started = this.clock.mono(); this.lastPaintCS = cs;
    return cs;
  }
  stop() { if (!this.running || !this.accept()) return false; this.capture('stop'); this.running = false; return true; }
  lap() {
    if (!this.running || !this.accept()) return false;
    const cs = this.capture('lap');
    this.laps.push({ total: cs * 10, duration: (cs - this.lapBaseCS) * 10 });
    this.lapBaseCS = cs; return true;
  }
  reset() {
    if (this.running || !this.accept()) return false;
    this.elapsed = 0; this.laps = []; this.lapBaseCS = 0; this.lastPaintCS = 0; this.force.onReset(); return true;
  }
  suspend() { if (this.running) { this.elapsed = this.value(); this.started = this.clock.mono(); this.hiddenAt = this.clock.wall(); } }
  resume() { if (this.running && this.hiddenAt !== undefined) { this.elapsed += Math.max(0, this.clock.wall() - this.hiddenAt); this.started = this.clock.mono(); } this.hiddenAt = undefined; }
  snapshot() { return { elapsed: this.value(), running: this.running, wall: this.clock.wall(), laps: this.laps, lapBaseCS: this.lapBaseCS }; }
  restore(s) {
    if (!s || !Number.isFinite(s.elapsed) || s.elapsed < 0 || !Array.isArray(s.laps) || s.laps.length > 10000 || !Number.isInteger(s.lapBaseCS) || s.lapBaseCS < 0) return;
    let previous = 0;
    for (const l of s.laps) { if (!l || !Number.isFinite(l.total) || l.total < previous || l.duration !== l.total - previous) return; previous = l.total; }
    if (s.lapBaseCS * 10 !== previous || previous > s.elapsed) return;
    this.elapsed = s.elapsed + (s.running && Number.isFinite(s.wall) ? Math.max(0,this.clock.wall()-s.wall) : 0);
    this.running = Boolean(s.running); this.started = this.clock.mono(); this.laps = s.laps; this.lapBaseCS = s.lapBaseCS; this.lastPaintCS = Math.floor(this.elapsed / 10);
  }
}
