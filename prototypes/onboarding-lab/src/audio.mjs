// Original short procedural cues only. Audio is opt-in and never required for an action.
export class AudioFeedback {
  constructor() { this.enabled = false; this.ctx = null; }
  unlock() { if(!this.enabled)return;try{this.ctx ||= new (window.AudioContext || window.webkitAudioContext)();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});}catch{this.enabled=false;} }
  play(id) {
    if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;
    const notes={thrust:[140,.07],cut:[520,.22],bell:[650,.18],ring:[400,.12],brake:[520,.2],swap:[260,.13],legs:[390,.2],shelf:[490,.15],shortcut:[590,.22],board:[210,.2],arrive:[660,.3],branch:[440,.15],blocked:[110,.1],jump:[230,.07],hop_clear:[700,.16],hop_miss:[100,.15],complete:[780,.4],rev_marker:[400,.1],rev_complete:[680,.25],body_complete:[720,.25],return_cut:[380,.2],loop_complete:[880,.4]};
    if(!notes[id])return;
    const [freq,duration]=notes[id],t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type=id==='thrust'?'triangle':'sine';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*1.25,t+duration);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.055,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+duration);
    o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+duration+.02);
  }
}
