/* Independent draft dialogue runner. No game runtime imports or save access. */
(() => {
  'use strict';
  const VERSION = 'dialogue-fieldbook-0.4.0';
  const initial = () => ({ form: 'torso', wing: false, heart: false, companion: 'none', jank: { enabled: false, closeHeroPop: false, looseCartWheels: false }, flags: {} });
  const copy = value => JSON.parse(JSON.stringify(value));
  const get = (state, path) => path.split('.').reduce((v, key) => v?.[key], state) ?? false;
  const matches = (state, rules = []) => rules.every(rule => rule.op === 'ne' ? get(state, rule.path) !== rule.value : get(state, rule.path) === rule.value);
  const explain = (state, rules = []) => rules.filter(rule => !matches(state, [rule])).map(rule => `${rule.path} ${rule.op === 'ne' ? 'must differ from' : 'needs'} ${String(rule.value)}`);
  const set = (state, path, value) => {
    if (!/^(form|wing|heart|companion|jank\.(enabled|closeHeroPop|looseCartWheels)|flags\.[a-zA-Z0-9_-]+)$/.test(path)) throw new Error(`Unsupported state path: ${path}`);
    const keys = path.split('.');
    if (keys.length === 1) state[path] = value;
    else state[keys[0]][keys[1]] = value;
  };
  const allFlags = bank => [...bank.npcs.flatMap(n => n.flags), ...(bank.quests || []).flatMap(q => q.flags)];
  const questView = (quest, state) => {
    const outcomes = quest.outcomes.filter(o => matches(state, o.when));
    const stages = quest.stages.filter(s => matches(state, s.when));
    if (outcomes.length === 1 && !stages.length) return { status: 'complete', outcome: outcomes[0] };
    if (!outcomes.length && stages.length === 1) return { status: 'active', stage: stages[0] };
    return { status: 'conflict' };
  };
  class Runner {
    constructor(bank) {
      this.bank = bank; this.state = initial(); this.seen = []; this.barkHistory = {};
      this.transcript = []; this.active = null; this.sequence = 0;
    }
    event(type, data = {}) { this.transcript.push({ sequence: ++this.sequence, type, ...copy(data) }); if (this.transcript.length > 1200) this.transcript.shift(); }
    candidates(npcId) { return this.bank.scenes.filter(s => s.npc === npcId).sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id)); }
    eligible(npcId) { return this.candidates(npcId).filter(s => (!this.seen.includes(s.id) || s.repeatable) && matches(this.state, s.when)); }
    quest(id) { return (this.bank.quests || []).find(q => q.id === id); }
    resetQuest(id) {
      if (this.active) return false;
      const quest = this.quest(id); if (!quest) return false;
      for (const flag of quest.flags) delete this.state.flags[flag.id];
      this.seen = this.seen.filter(sceneId => !this.bank.scenes.some(s => s.id === sceneId && s.quest === id));
      this.event('quest-reset', { id }); return true;
    }
    talk(npcId) {
      if (this.active) return false;
      const scene = this.eligible(npcId)[0];
      if (scene) return this.start(scene.id);
      const npc = this.bank.npcs.find(n => n.id === npcId);
      if (!npc) return false;
      const all = npc.barks.filter(b => matches(this.state, b.when)).sort((a,b) => (b.when?.length || 0) - (a.when?.length || 0));
      let history = this.barkHistory[npcId] || [];
      let choices = all.filter(b => !history.includes(b.id));
      if (!choices.length) { choices = all.filter(b => b.id !== history.at(-1)); history = history.slice(-1); }
      const bark = choices[0] || all[0];
      if (!bark) return false;
      this.barkHistory[npcId] = [...history, bark.id];
      this.active = { npc: npcId, bark: bark.id, node: { text: bark.text, end: true }, snapshot: copy(this.state), reread: false };
      this.event('bark', { npc: npcId, id: bark.id, text: bark.text, state: this.state });
      return true;
    }
    start(id, reread = false) {
      if (this.active) return false;
      const scene = this.bank.scenes.find(s => s.id === id);
      if (!scene || !matches(this.state, scene.when)) return false;
      this.active = { npc: scene.npc, scene: scene.id, nodeId: scene.entry, snapshot: copy(this.state), reread };
      this.event('start', { scene: scene.id, reread, state: this.state }); this.recordNode(); return true;
    }
    scene() { return this.bank.scenes.find(s => s.id === this.active?.scene); }
    node() { return this.active?.node || this.scene()?.nodes[this.active?.nodeId]; }
    choices() { return (this.node()?.choices || []).map((choice, index) => ({ ...choice, index, available: matches(this.state, choice.when), reasons: explain(this.state, choice.when) })); }
    recordNode() { const node = this.node(); this.event('line', { scene: this.active.scene, node: this.active.nodeId, speaker: node.speaker || this.bank.npcs.find(n => n.id === this.active.npc).name, text: node.text }); }
    choose(index) {
      const choice = this.choices()[index];
      if (!choice || !choice.available) return false;
      const scene = this.scene();
      if (!scene.nodes[choice.to]) throw new Error(`Missing node ${choice.to}`);
      this.event('choice', { scene: scene.id, text: choice.text, effects: choice.effects || [], reread: this.active.reread });
      // Rereads use the same branch logic in temporary state, restored on exit.
      for (const effect of choice.effects || []) set(this.state, effect.path, effect.value);
      this.active.nodeId = choice.to; this.recordNode(); return true;
    }
    finish() {
      if (!this.active || !this.node()?.end) return false;
      if (this.active.scene && !this.active.reread && !this.seen.includes(this.active.scene)) this.seen.push(this.active.scene);
      this.event('finish', { scene: this.active.scene || this.active.bark, reread: this.active.reread });
      if (this.active.reread) this.state = copy(this.active.snapshot);
      this.active = null; return true;
    }
    abort() {
      if (!this.active) return;
      // A cancelled exchange rolls back its uncommitted local favor facts.
      this.state = copy(this.active.snapshot);
      this.event('abort', { scene: this.active.scene || this.active.bark }); this.active = null;
    }
    configure(patch) {
      if (this.active) return false;
      for (const [path, value] of Object.entries(patch)) set(this.state, path, value);
      this.event('conditions', { patch }); return true;
    }
    save() {
      return { version: VERSION, state: copy(this.active ? this.active.snapshot : this.state), seen: [...this.seen], barkHistory: copy(this.barkHistory), transcript: copy(this.transcript), sequence: this.sequence };
    }
    restore(data) {
      if (!data || ![VERSION, 'dialogue-fieldbook-0.3.0'].includes(data.version) || !data.state || typeof data.state !== 'object') throw new Error('This is not a compatible Fieldbook notebook.');
      const s = data.state;
      if (!['torso','standing'].includes(s.form) || !['none','francis','nose','lilith'].includes(s.companion) || typeof s.wing !== 'boolean' || typeof s.heart !== 'boolean') throw new Error('Invalid body or companion conditions.');
      if (!s.jank || ['enabled','closeHeroPop','looseCartWheels'].some(k => typeof s.jank[k] !== 'boolean')) throw new Error('Invalid Legacy Jank conditions.');
      const flags = new Set(allFlags(this.bank).map(f => f.id));
      if (!s.flags || Object.entries(s.flags).some(([k,v]) => !flags.has(k) || typeof v !== 'boolean')) throw new Error('Unknown notebook facts.');
      if (!Array.isArray(data.seen) || data.seen.some(id => !this.bank.scenes.some(s => s.id === id))) throw new Error('Unknown scene in notebook.');
      const history = {};
      for (const n of this.bank.npcs) {
        const ids = data.barkHistory?.[n.id] || [];
        if (!Array.isArray(ids) || ids.length > n.barks.length + 1 || ids.some(id => !n.barks.some(b => b.id === id))) throw new Error('Invalid bark history.');
        history[n.id] = ids;
      }
      const eventTypes = ['start', 'bark', 'line', 'choice', 'finish', 'abort', 'conditions', 'quest-reset'];
      const invalidEvent = e => !e || !eventTypes.includes(e.type)
        || ['text', 'speaker', 'scene', 'node', 'npc', 'id'].some(k => e[k] !== undefined && typeof e[k] !== 'string')
        || (e.effects !== undefined && (!Array.isArray(e.effects) || e.effects.some(f => !f || typeof f.path !== 'string' || !flags.has(f.path.replace(/^flags\./, '')) || !f.path.startsWith('flags.') || typeof f.value !== 'boolean')));
      if (!Array.isArray(data.transcript) || data.transcript.length > 1200 || data.transcript.some(invalidEvent)) throw new Error('Invalid transcript.');
      this.state = copy(s); this.seen = [...new Set(data.seen)]; this.barkHistory = history; this.transcript = copy(data.transcript);
      this.sequence = Number.isSafeInteger(data.sequence) && data.sequence >= 0 ? data.sequence : this.transcript.length; this.active = null;
    }
  }
  globalThis.DialogueCore = { VERSION, initial, matches, explain, get, set, allFlags, questView, Runner };
})();
