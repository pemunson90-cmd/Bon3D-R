// Small original gesture-unlocked cues. Sound is supplemental to shape, labels and timing bars.
export class LabAudio {
  enabled = true;
  private context?: AudioContext;
  private volume?: GainNode;
  unlock() {
    if (!this.enabled) return;
    try {
      this.context ??= new AudioContext();
      if (!this.volume) { this.volume = this.context.createGain(); this.volume.gain.value = .13; this.volume.connect(this.context.destination); }
      void this.context.resume().catch(() => {});
    } catch { /* The playable does not depend on audio permission. */ }
  }
  cue(id: string) {
    const context = this.context;
    if (!this.enabled || !context || context.state !== 'running' || !this.volume) return;
    let notes = [190], duration = .11, type: OscillatorType = 'sine';
    if (/warning|windup|telegraph/.test(id)) { notes = [260, 350]; duration = .14; type = 'triangle'; }
    else if (/hit|latch|success|reward/.test(id)) { notes = [440, 660, 880]; duration = .12; }
    else if (/complete|finish/.test(id)) { notes = [330, 440, 554, 660]; duration = .18; }
    else if (/checkpoint|retry-point/.test(id)) { notes = [294, 440, 587]; duration = .16; }
    else if (/open|recovery/.test(id)) { notes = [392, 523]; duration = .15; }
    else if (/rescue|recover|hurt|fall/.test(id)) { notes = [210, 130]; duration = .17; type = 'triangle'; }
    else if (/thrust/.test(id)) { notes = [180, 300]; duration = .055; type = 'triangle'; }
    else if (/jump|flap/.test(id)) { notes = [330, 470]; duration = .055; }
    else if (/slam|wave|active/.test(id)) { notes = [95, 70]; duration = .15; type = 'triangle'; }
    else return;
    notes.forEach((frequency, index) => {
      const when = context.currentTime + index * duration * .7;
      const oscillator = context.createOscillator(), gain = context.createGain();
      oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, when);
      gain.gain.setValueAtTime(.001, when); gain.gain.exponentialRampToValueAtTime(.5, when + .012); gain.gain.exponentialRampToValueAtTime(.001, when + duration);
      oscillator.connect(gain); gain.connect(this.volume!); oscillator.start(when); oscillator.stop(when + duration + .02);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    });
  }
}
