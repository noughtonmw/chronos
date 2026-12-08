export class SecretGestureController {
  constructor(zone, confirmZone, settings, open) {
    this.zone=zone; this.confirmZone=confirmZone; this.settings=settings; this.open=open; this.armedUntil=0;
    zone.addEventListener('pointerdown',e=>this.down(e));
    for (const event of ['pointerup','pointercancel','lostpointercapture']) zone.addEventListener(event,()=>this.cancel());
    zone.addEventListener('pointermove',e=>{ if(this.origin&&Math.hypot(e.clientX-this.origin.x,e.clientY-this.origin.y)>10) this.cancel(); });
    zone.addEventListener('contextmenu',e=>e.preventDefault());
    confirmZone.addEventListener('pointerup',e=>{if(e.isPrimary && Date.now()<this.armedUntil) {this.armedUntil=0;this.open();}});
    document.addEventListener('visibilitychange',()=>{this.cancel();this.armedUntil=0;});
  }
  down(e) { if (!e.isPrimary || e.button!==0) return; this.cancel(); this.armedUntil=0; this.origin={x:e.clientX,y:e.clientY}; this.zone.setPointerCapture(e.pointerId); this.timer=setTimeout(()=>{this.armedUntil=Date.now()+2500;},this.settings().holdMs); }
  cancel() { clearTimeout(this.timer);this.origin=null; }
}
