export class SoundEngine {
  unlock() { try { this.ctx ||= new (window.AudioContext||window.webkitAudioContext)(); this.ctx.resume().catch(()=>{}); } catch {} }
  play(kind='radar') {
    this.unlock(); this.stop(); if(!this.ctx) return;
    const beep=()=> { if(this.ctx.state!=='running') return; const at=this.ctx.currentTime; for(let i=0;i<3;i++) {const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.value=kind==='chime'?1046:kind==='beacon'?660:880;g.gain.setValueAtTime(0,at+i*.22);g.gain.linearRampToValueAtTime(.22,at+i*.22+.015);g.gain.exponentialRampToValueAtTime(.001,at+i*.22+.17);o.connect(g);g.connect(this.ctx.destination);o.start(at+i*.22);o.stop(at+i*.22+.2);}};
    beep(); this.interval=setInterval(beep,1400); this.timeout=setTimeout(()=>this.stop(),60000);
  }
  stop() { clearInterval(this.interval);clearTimeout(this.timeout); }
}
