export const MODES = ['normal', 'single', 'sequence', 'delayed', 'script', 'sum', 'exact'];
export function parseScript(text, allowReal = true) {
  const tokens = String(text).trim().split(/[\s,;]+/).filter(Boolean);
  if (!tokens.length || tokens.length > 200) throw new Error('Введите от 1 до 200 значений.');
  return tokens.map(t => {
    if (allowReal && /^r$/i.test(t)) return null;
    if (!/^\d{1,2}$/.test(t)) throw new Error('Допустимы числа 00–99 и R (реальный результат).');
    return Number(t);
  });
}
export function validateConfig(input = {}) {
  const c = { mode: 'normal', number: 0, sequence: [0], script: [null], delay: 0, trigger: 'stop', end: 'normal', total: 100, count: 3, exact: 7210, resetProgress: false, ...input };
  if (!MODES.includes(c.mode)) throw new Error('Неизвестный режим.');
  if (!['stop', 'lap', 'both'].includes(c.trigger)) throw new Error('Выберите действие.');
  if (!['normal', 'repeat', 'hold'].includes(c.end)) throw new Error('Неверное поведение после окончания.');
  for (const [k,min,max] of [['number',0,99],['delay',0,100],['count',1,100],['total',0,9900],['exact',0,359999990]]) {
    if (!Number.isInteger(c[k]) || c[k] < min || c[k] > max) throw new Error(`Недопустимое значение: ${k}.`);
  }
  for (const [key,real] of [['sequence',false],['script',true]]) {
    if (!Array.isArray(c[key]) || !c[key].length || c[key].length > 200 || c[key].some(n => !(real && n === null) && (!Number.isInteger(n) || n < 0 || n > 99))) throw new Error('Проверьте последовательность 00–99.');
  }
  if (c.mode === 'sum' && c.total > c.count * 99) throw new Error(`Сумма должна быть от 0 до ${c.count * 99}.`);
  return c;
}

/** No UI or clock dependencies. A preview is committed only after the stopwatch accepts it. */
export class ForceEngine {
  constructor(saved) { this.disable(); if (saved) this.restore(saved); }
  arm(input) { this.config = validateConfig(input); this.index = 0; this.sum = 0; this.active = this.config.mode !== 'normal'; this.lastError = ''; }
  disable() { this.config = validateConfig(); this.index = 0; this.sum = 0; this.active = false; this.lastError = ''; }
  restart() { this.arm(this.config); }
  onReset() { if (this.config.resetProgress) this.restart(); }
  preview(action, naturalCS) {
    if (!this.active || !(this.config.trigger === 'both' || this.config.trigger === action)) return { eligible: false, target: null };
    const c = this.config, i = this.index;
    let target = null, exact = null;
    if (c.mode === 'single') target = c.number;
    if (c.mode === 'sequence') target = c.sequence[i];
    if (c.mode === 'delayed' && i >= c.delay) target = c.sequence[i - c.delay];
    if (c.mode === 'script') target = c.script[i];
    if (c.mode === 'sum') {
      const remaining = c.total - this.sum, after = c.count - i - 1;
      target = Math.max(0, remaining - 99 * after, Math.min(naturalCS % 100, remaining, 99));
    }
    if (c.mode === 'exact') exact = Math.floor(c.exact / 10);
    return { eligible: true, target: target ?? null, exact };
  }
  commit(resultCS) {
    if (!this.active) return;
    const c = this.config;
    if (c.mode === 'sum') this.sum += resultCS % 100;
    this.index++;
    const length = c.mode === 'single' || c.mode === 'exact' ? 1 : c.mode === 'script' ? c.script.length : c.mode === 'sum' ? c.count : c.sequence.length + (c.mode === 'delayed' ? c.delay : 0);
    if (this.index < length) return;
    if (c.mode === 'sum' || c.mode === 'single' || c.mode === 'exact' || c.end === 'normal') this.active = false;
    else if (c.end === 'repeat') { this.index = 0; this.sum = 0; }
    else this.index = length - 1;
  }
  reject(message) { this.lastError = message; this.active = false; }
  snapshot() { return { config: this.config, index: this.index, sum: this.sum, active: this.active }; }
  restore(s) {
    this.arm(s.config);
    if (!Number.isInteger(s.index) || s.index < 0 || s.index > 300 || !Number.isInteger(s.sum) || s.sum < 0 || s.sum > 9900) throw new Error('Повреждён прогресс сценария.');
    this.index = s.index; this.sum = s.sum; this.active = Boolean(s.active);
  }
}

export function nearestCentisecond(realCS, target, minCS = 0) {
  const base = Math.floor(realCS / 100) * 100 + target;
  const choices = [base - 100, base, base + 100, Math.ceil((minCS - target) / 100) * 100 + target].filter(n => n >= minCS && n >= 0);
  return choices.sort((a,b) => Math.abs(a-realCS) - Math.abs(b-realCS) || a-b)[0];
}
