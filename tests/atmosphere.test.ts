import { describe, expect, it } from 'vitest';
import { REGIONS, RegionTracker } from '../src/atmosphere/regions';
import { AtmosphereSound } from '../src/atmosphere/sound';
import { COMPARISON_SITES, prepareComparison } from '../src/atmosphere/comparison';
import { Game } from '../src/sim/game';
import { emptyInput } from '../src/sim/player';
import { KV, MemoryKV } from '../src/sim/save';
import { defaultSettings, loadSettings, saveSettings, SETTINGS_KEY } from '../src/ui/settings';
import { Scene } from 'three/webgpu';
import { Atmosphere, AtmosphereFrame } from '../src/atmosphere/atmosphere';

// Graph/lifetime model only. These checks cannot certify audible output or browser autoplay.
class Param {
  value = 0;
  setValueAtTime(v: number) { this.value = v; }
  setTargetAtTime(v: number) { this.value = v; }
  linearRampToValueAtTime(v: number) { this.value = v; }
  exponentialRampToValueAtTime(v: number) { this.value = v; }
  cancelScheduledValues() {}
}
class Node {
  gain = new Param(); frequency = new Param(); Q = new Param(); pan = new Param();
  connections = new Set<Node>(); type = ''; loop = false; buffer: unknown;
  startAt = Infinity; stopAt = Infinity; ended = false;
  onended: (() => void) | null = null;
  constructor(private ctx: Context) {}
  connect(node: Node) { this.connections.add(node); }
  disconnect() { this.connections.clear(); }
  start(t = this.ctx.currentTime) { this.startAt = t; }
  stop(t = this.ctx.currentTime) { this.stopAt = t; }
}
class Context {
  currentTime = 0; state = 'running'; sampleRate = 8000; nodes: Node[] = [];
  destination = new Node(this);
  createGain() { return this.node(); }
  createBufferSource() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  createOscillator() { return this.node(); }
  createStereoPanner() { return this.node(); }
  createBuffer(_channels: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  node() { const node = new Node(this); this.nodes.push(node); return node; }
  advance(t: number) {
    this.currentTime += t;
    for (const n of this.nodes) if (!n.ended && n.stopAt <= this.currentTime) { n.ended = true; n.onended?.(); }
  }
  get live() { return this.nodes.filter(n => n.startAt <= this.currentTime && n.stopAt > this.currentTime); }
  get wired() { return this.nodes.filter(n => n.connections.size > 0); }
  get audio() { return this as unknown as AudioContext; }
}

describe('B4 candidate boundaries', () => {
  it('is opt-in for fresh and old settings, and an explicit preference survives load', () => {
    const kv = new MemoryKV();
    expect(defaultSettings().atmosphere).toBe(false);
    kv.setItem(SETTINGS_KEY, JSON.stringify({ music: 0.3, sfx: 0 }));
    const old = loadSettings(kv);
    expect(old.atmosphere).toBe(false); expect(old.sfx).toBe(0); expect(old.music).toBe(0.3);
    old.atmosphere = true; saveSettings(kv, old);
    expect(loadSettings(kv).atmosphere).toBe(true);
  });

  it('waits for stable entry, resists edge jitter and leaves for out-of-region and other floors', () => {
    const tracker = new RegionTracker();
    const enter = (p: { x: number; y: number; z: number }) => { for (let i = 0; i < 5; i++) tracker.update(p, 0.1); };
    expect(tracker.update({ x: 32, y: 0.6, z: 0 }, 0.1)).toBeNull();
    enter({ x: 32, y: 0.6, z: 0 }); expect(tracker.current?.id).toBe('starter');
    expect(tracker.update({ x: 29.8, y: 0.6, z: 0 }, 0.1)?.id).toBe('starter');
    expect(tracker.update({ x: 28, y: 0.6, z: 0 }, 0.1)).toBeNull();
    enter({ x: 0, y: 0.6, z: 13 }); expect(tracker.current?.id).toBe('bowl');
    expect(tracker.update({ x: 0, y: -5, z: 13 }, 0.1)).toBeNull();
    enter({ x: -38, y: 20.6, z: -39.8 }); expect(tracker.current?.id).toBe('deeper');
    expect(tracker.update({ x: -38, y: 4, z: -39.8 }, 0.1)).toBeNull();
    tracker.reset(); expect(tracker.current).toBeNull();
  });

  it('loads all three real checkpoints and permits ordinary simulation movement without touching a persistent KV', () => {
    const persistent = new MemoryKV(); persistent.setItem('owner-save', 'keep');
    const before = [...persistent.m];
    const g = new Game(new MemoryKV());
    for (const site of COMPARISON_SITES) {
      expect(prepareComparison(g, site.id)).toBe(true);
      const tracker = new RegionTracker();
      for (let i = 0; i < 45; i++) { g.step(1 / 60, emptyInput()); tracker.update(g.player.pos, 1 / 60); }
      expect(tracker.current?.id).toBe(site.id);
      expect(g.player.grounded).toBe(true); expect(g.activeBoss()).toBeNull();
      const start = { ...g.player.pos };
      for (let i = 0; i < 15; i++) g.step(1 / 60, { ...emptyInput(), mx: 1 });
      expect(Math.hypot(g.player.pos.x - start.x, g.player.pos.z - start.z)).toBeGreaterThan(0.1);
      expect(g.player.health).toBe(4);
    }
    expect([...persistent.m]).toEqual(before);
    // A structurally valid persistent store must be rejected before its first write.
    let writes = 0;
    const forbidden: KV = { getItem: () => null, setItem: () => { writes++; }, removeItem: () => { writes++; } };
    expect(() => prepareComparison(new Game(forbidden), 'bowl')).toThrow('temporary MemoryKV');
    expect(writes).toBe(0);
  });
});

describe('B4 audio lifetime (graph model, not listening evidence)', () => {
  it('the frame adapter gates visuals and sound together, with visual atmosphere retained at effects mute', () => {
    const scene = new Scene(), atmosphere = new Atmosphere(scene), ctx = new Context();
    const frame: AtmosphereFrame = { position: { x: 0, y: 0.6, z: 13 }, dt: 0.1,
      enabled: false, active: true, effectsVolume: 0.8, context: ctx.audio };
    const tick = () => { for (let i = 0; i < 5; i++) atmosphere.update(frame); };
    tick(); expect(scene.children.length).toBe(0); expect(ctx.nodes.length).toBe(0);
    frame.enabled = true; tick(); expect(scene.children.length).toBe(1); expect(atmosphere.status.region).toBe('bowl');
    frame.effectsVolume = 0; tick(); expect(scene.children[0].visible).toBe(true); expect(ctx.wired.length).toBe(0);
    expect(atmosphere.status.label).toContain('sound muted');
    frame.active = false; tick(); expect(scene.children[0].visible).toBe(false); expect(atmosphere.status.region).toBeNull();
    frame.active = true; frame.effectsVolume = 0.8; tick(); expect(atmosphere.status.audio.sources).toBe(1);
    frame.enabled = false; tick(); expect(scene.children.length).toBe(0); expect(ctx.wired.length).toBe(0);
    atmosphere.dispose();
  });

  it('allocates nothing before unlock and cancels active, future and tail sources on mute', () => {
    const sound = new AtmosphereSound(), ctx = new Context();
    sound.update(null, REGIONS[0], 0.8); expect(sound.status.sources).toBe(0);
    sound.update(ctx.audio, REGIONS[0], 0); expect(ctx.nodes.length).toBe(0);
    sound.update(ctx.audio, REGIONS[0], 0.8);
    ctx.advance(1.6); sound.update(ctx.audio, REGIONS[0], 0.8);
    expect(sound.status.phrases).toBe(1); expect(sound.status.sources).toBeGreaterThan(1);
    sound.update(ctx.audio, REGIONS[0], 0);
    expect(ctx.live.length).toBe(0); expect(ctx.wired.length).toBe(0); expect(sound.status.gain).toBe(0);
    ctx.advance(50); sound.update(ctx.audio, REGIONS[0], 0.8);
    expect(sound.status.phrases).toBe(1); expect(sound.status.sources).toBe(1);
    ctx.advance(1.6); sound.update(ctx.audio, REGIONS[0], 0.8);
    expect(sound.status.phrases).toBe(2); // One new phrase, no backlog.
  });

  it('repeated region changes stay bounded and hide/dispose leaves no connected sources', () => {
    const sound = new AtmosphereSound(), ctx = new Context();
    for (let i = 0; i < 30; i++) {
      sound.update(ctx.audio, REGIONS[i % 3], 0.8); ctx.advance(0.1);
      expect(sound.status.layers).toBeLessThanOrEqual(2);
      expect(ctx.live.length).toBeLessThanOrEqual(2);
    }
    ctx.state = 'suspended'; sound.update(ctx.audio, REGIONS[0], 0.8);
    expect(ctx.wired.length).toBe(0); expect(sound.status.sources).toBe(0);
    ctx.state = 'running'; sound.update(ctx.audio, REGIONS[2], 0.8);
    expect(sound.status.sources).toBe(1);
    sound.silence(); sound.silence(); sound.dispose();
    expect(ctx.live.length).toBe(0); expect(ctx.wired.length).toBe(0);
    expect(ctx.state).toBe('running'); // Shared host context remains the host's property.
  });

  it('removes finished one-shot nodes and restarts safely if the host replaces the context', () => {
    const sound = new AtmosphereSound(), ctx = new Context(), replacement = new Context();
    sound.update(ctx.audio, REGIONS[2], 1); ctx.advance(1.6); sound.update(ctx.audio, REGIONS[2], 1);
    expect(sound.status.sources).toBe(5);
    ctx.advance(4); expect(sound.status.sources).toBe(1);
    sound.update(replacement.audio, REGIONS[0], 1);
    expect(ctx.wired.length).toBe(0); expect(ctx.live.length).toBe(0);
    expect(sound.status.region).toBe('starter'); expect(sound.status.sources).toBe(1);
    sound.dispose(); expect(replacement.wired.length).toBe(0);
  });
});
