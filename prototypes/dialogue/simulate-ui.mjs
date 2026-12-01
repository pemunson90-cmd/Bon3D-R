import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';

// Drive the artifact's own listeners. This deliberately models only their DOM surface.
// No browser, CSS, layout, accessibility tree, real storage or file picker runs here.
const artifact = new URL('./fieldbook.html', import.meta.url);
const html = await readFile(artifact, 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
assert.equal(scripts.length, 3, 'Expected embedded bank, engine and UI in the standalone file');
const shell = html.slice(0, html.indexOf('<script>')).replace(/<style>[\s\S]*?<\/style>/g, '');

class Surface {
  constructor(tagName) {
    this.tagName = tagName;
    this.listeners = new Map();
    this.dataset = {};
    this.textContent = '';
    this.innerHTML = '';
    this.value = '';
    this.checked = false;
    this.disabled = false;
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(listener);
  }

  async emit(type, event) {
    for (const listener of this.listeners.get(type) ?? []) await listener(event);
  }

  closest(selector) {
    assert.equal(selector, 'button');
    return this.tagName === 'BUTTON' ? this : null;
  }

  querySelector(selector) {
    assert.equal(selector, 'button:not(:disabled)');
    return controls(this).find(element => element.tagName === 'BUTTON' && !element.disabled);
  }

  focus() {}
  scrollIntoView() {}
}

function controls(surface) {
  return [...surface.innerHTML.matchAll(/<(button|input)\b([^>]*)>/gi)].map(([, tag, attrs]) => {
    const element = new Surface(tag.toUpperCase());
    for (const [, name, value] of attrs.matchAll(/\bdata-([\w-]+)="([^"]*)"/g)) {
      element.dataset[name.replace(/-([a-z])/g, (_,letter)=>letter.toUpperCase())] = value;
    }
    element.disabled = /(?:^|\s)disabled(?:\s|=|$)/i.test(attrs);
    element.checked = /(?:^|\s)checked(?:\s|=|$)/i.test(attrs);
    return element;
  });
}

function boot(storage = new Map()) {
  const document = new Surface('DOCUMENT');
  const elements = new Map([...shell.matchAll(/<([\w-]+)\b[^>]*?\bid="([^"]+)"[^>]*>/gi)]
    .map(([, tag, id]) => [id, new Surface(tag.toUpperCase())]));
  function el(id) {
    const element = elements.get(id);
    assert.ok(element, `Missing UI element #${id}`);
    return element;
  }
  // The browser selects the first option on initial creation.
  for (const [, id, first] of shell.matchAll(/<select\b[^>]*?\bid="([^"]+)"[^>]*>\s*<option value="([^"]*)"/gi)) {
    el(id).value = first;
  }
  document.getElementById = el;
  document.documentElement = { style: { setProperty() {} } };
  const objectUrls = new Map();
  const downloads = [];
  let fileRequests = 0;
  el('import-file').click = () => { fileRequests++; };
  document.createElement = tag => {
    assert.equal(tag, 'a');
    const link = new Surface('A');
    link.click = () => {
      assert.ok(objectUrls.has(link.href), 'Download link must point to a created blob');
      downloads.push({ name: link.download, blob: objectUrls.get(link.href) });
    };
    return link;
  };
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value))
  };
  // Keep timers pending. This flow inspects immediate status messages and confirmation.
  const context = vm.createContext({
    document, localStorage, Blob, setTimeout: () => 1, clearTimeout() {},
    URL: {
      createObjectURL(blob) { const url = 'blob:simulation/' + objectUrls.size; objectUrls.set(url, blob); return url; },
      revokeObjectURL(url) { objectUrls.delete(url); }
    }
  });
  for (const [index, script] of scripts.entries()) vm.runInContext(script, context, { filename: 'fieldbook-inline-' + index + '.js' });
  function control(container, attribute, value) {
    const datasetKey=attribute.replace(/-([a-z])/g, (_,letter)=>letter.toUpperCase());
    const element = controls(el(container)).find(item => item.dataset[datasetKey] === value);
    assert.ok(element, `Missing [data-${attribute}="${value}"] in #${container}`);
    return element;
  }
  async function click(target) {
    assert.equal(target.disabled, false, 'A disabled control cannot be clicked');
    const event = { target };
    await target.emit('click', event);
    await document.emit('click', event);
  }
  return {
    el, storage, downloads, fileRequests: () => fileRequests, control,
    notebook() {
      assert.ok([...storage.keys()].every(k=>['bon3dr.dialogue.fieldbook.v3','bon3dr.dialogue.fieldbook.v4'].includes(k)), 'The artifact must touch only its own notebook keys');
      return JSON.parse(storage.get('bon3dr.dialogue.fieldbook.v4'));
    },
    press: (container, attribute, value) => click(control(container, attribute, value)),
    click: id => click(el(id)),
    async set(id, value) {
      assert.equal(el('condition-controls').disabled, false, 'Condition fieldset is disabled');
      const target = el(id);
      if (typeof value === 'boolean') target.checked = value;
      else target.value = value;
      await target.emit('change', { target });
    },
    async flag(id, checked) {
      assert.equal(el('condition-controls').disabled, false);
      const target = control('flags', 'flag', id);
      target.checked = checked;
      await el('flags').emit('change', { target });
    },
    async questFlag(id, checked) {
      const target=control('quest-list','quest-flag',id);assert.equal(target.disabled,false);
      target.checked=checked;await el('quest-list').emit('change',{target});
    },
    async key(key) {
      let handled = false;
      await document.emit('keydown', { target: new Surface('BODY'), key, preventDefault() { handled = true; } });
      assert.ok(handled, `Expected keyboard handler for ${key}`);
    },
    async search(query) {
      const target = el('search');
      target.value = query;
      await target.emit('input', { target });
    },
    async importFile(blob) {
      const target = el('import-file');
      target.files = [blob];
      await target.emit('change', { target });
    }
  };
}

const report = {
  kind: 'DOM interaction simulation', artifact: 'fieldbook.html',
  sha256: createHash('sha256').update(html).digest('hex'), bytes: Buffer.byteLength(html),
  environment: `Node ${process.versions.node}, vm with explicit DOM/storage/download doubles`,
  exclusions: 'No browser execution, rendering, layout, real disk downloads, native file chooser, touch, controller or device evidence.',
  groups: []
};
let app = boot();
let notebookDownload;
const route = () => Boolean(app.notebook().state.flags.morrow_route);
const visible = (id, text) => assert.ok(app.el(id).innerHTML.includes(text), `Expected "${text}" in #${id}`);
const choose = number => app.press('dialogue', 'choice', String(number));
const action = name => app.press('dialogue', 'action', name);

async function check(name, run) {
  try {
    await run();
    report.groups.push({ name, status: 'passed' });
  } catch (error) {
    report.groups.push({ name, status: 'failed', error: error.message });
    throw error;
  }
}

try {
  await check('Opening, atlas and resident selection', async () => {
    assert.equal(app.el('place-title').textContent, 'Necropolis');
    visible('dialogue', 'Porter Morrow');
    assert.equal(controls(app.el('regions')).length, 9);
    assert.equal(app.el('progress').value, 0);
    await app.press('regions', 'region', 'mourning-wood');
    assert.equal(app.el('place-title').textContent, 'Mourning Wood');
    await app.press('npc-list', 'npc', 'pip-veil');
    visible('dialogue', 'Pip Veil');
    await app.press('regions', 'region', 'necropolis');
    await app.press('npc-list', 'npc', 'morrow');
    visible('dialogue', 'Nothing to declare');
  });
  await check('Draft branch, input locks, temporary favor and Escape rollback', async () => {
    await action('talk');
    visible('dialogue', 'Anything to declare?');
    assert.equal(app.el('condition-controls').disabled, true);
    assert.equal(app.el('import-button').disabled, true);
    assert.equal(app.control('regions', 'region', 'mourning-wood').disabled, true);
    assert.equal(app.control('npc-list', 'npc', 'morrow').disabled, true);
    await choose(0);
    await app.key('1');
    await choose(0);
    visible('dialogue', 'Finish exchange');
    assert.equal(app.control('flags', 'flag', 'morrow_route').checked, true);
    assert.equal(route(), false, 'Active favor must not be committed to autosave');
    await app.key('Escape');
    assert.equal(app.el('condition-controls').disabled, false);
    assert.equal(app.control('flags', 'flag', 'morrow_route').checked, false);
    assert.equal(route(), false);
    assert.deepEqual(app.notebook().seen, []);
    visible('dialogue', 'Nothing to declare');
  });
  await check('Finish a favor and surface the unlocked return exchange', async () => {
    await action('talk');
    await choose(1);
    await choose(1);
    await choose(0);
    await action('finish');
    assert.equal(route(), true);
    assert.deepEqual(app.notebook().seen, ['morrow_arrival']);
    assert.equal(app.el('progress').value, 1);
    visible('dialogue', 'An ordinary way through');
    visible('journal-lines', 'morrow_route = true');
    await action('talk');
    await choose(0);
    await app.key('Enter');
    assert.deepEqual(app.notebook().seen, ['morrow_arrival', 'morrow_return']);
    visible('dialogue', 'Hear a passing remark');
    await action('talk');
    visible('dialogue', 'Passing remark');
    await action('finish');
    assert.equal(app.notebook().barkHistory.morrow.length, 1);
    assert.equal(app.el('progress').value, 2);
  });
  await check('Quick situations, individual switches, local fact control and editorial reread', async () => {
    await app.set('preset', 'heart');
    assert.equal(app.el('form').value, 'standing');
    assert.ok(app.el('heart').checked && app.el('wing').checked && route());
    await app.set('companion', 'francis');
    assert.equal(app.notebook().state.companion, 'francis');
    assert.equal(app.el('preset').value, 'custom');
    await app.set('jank-closeHeroPop', true);
    assert.equal(app.notebook().state.jank.closeHeroPop, true);
    await app.click('modern');
    assert.deepEqual(app.notebook().state.jank, { enabled: false, closeHeroPop: false, looseCartWheels: false });
    await app.flag('morrow_route', false);
    await app.press('scene-list', 'reread', 'morrow_arrival');
    visible('dialogue', 'EDITORIAL REREAD');
    await choose(0);
    await choose(0);
    await choose(0);
    assert.equal(route(), false, 'Reread leaves autosaved facts unchanged while open');
    await action('finish');
    assert.equal(route(), false, 'An editorial reread cannot set the local fact');
    assert.equal(app.el('progress').value, 2);
  });
  await check('Body-gated action label, disabled key selection and available alternate', async () => {
    await app.press('regions', 'region', 'mourning-wood');
    await app.press('npc-list', 'npc', 'maud-withe');
    await action('talk');
    assert.equal(app.control('dialogue', 'choice', '2').disabled, true);
    visible('dialogue', 'form needs torso');
    const before = app.notebook().transcript.length;
    await app.key('3');
    assert.equal(app.notebook().transcript.length, before);
    assert.equal(app.control('dialogue', 'choice', '0').disabled, false);
    await choose(1);
    visible('dialogue', 'Finish exchange');
    await action('abort');
    assert.equal(app.el('progress').value, 2);
  });
  await check('Desk search, staging a gated draft, cross-resident selection and leave button', async () => {
    await app.search('mags-train-wheels');
    visible('scene-list', 'Trouser turn');
    assert.equal(app.control('scene-list', 'reread', 'mags-train-wheels').disabled, true);
    await app.press('scene-list', 'stage', 'mags-train-wheels');
    assert.equal(app.notebook().state.jank.enabled, true);
    assert.equal(app.notebook().state.jank.looseCartWheels, true);
    assert.equal(app.notebook().state.jank.closeHeroPop, false);
    visible('dialogue', 'Mags Cotter');
    assert.equal(app.control('scene-list', 'reread', 'mags-train-wheels').disabled, false);
    await app.press('scene-list', 'reread', 'mags-train-wheels');
    visible('dialogue', 'EDITORIAL REREAD');
    await action('abort');
    assert.equal(app.el('progress').value, 2);
    await app.search('no_mapped_passage_000');
    visible('scene-list', 'No matching drafts');
    await app.search('');
  });
  await check('Notebook and transcript export through generated download links', async () => {
    await app.click('export-notebook');
    await app.click('export-transcript');
    assert.deepEqual(app.downloads.map(item => item.name), ['bon3dr-dialogue-notebook.json', 'bon3dr-dialogue-transcript.txt']);
    notebookDownload = app.downloads[0].blob;
    assert.deepEqual(JSON.parse(await notebookDownload.text()), app.notebook());
    const transcript = await app.downloads[1].blob.text();
    assert.ok(transcript.includes('Porter Morrow') && transcript.includes('mags-train-wheels') && transcript.includes('morrow_route'));
  });
  await check('Restore through storage, two-click fresh notebook and file import', async () => {
    const before = app.notebook();
    app = boot(app.storage);
    assert.deepEqual(app.notebook().seen, before.seen);
    assert.deepEqual(app.notebook().state, before.state);
    assert.deepEqual(app.notebook().transcript, before.transcript);
    assert.equal(app.el('progress').value, 2);
    await app.click('reset');
    assert.equal(app.el('reset').textContent, 'Confirm fresh notebook');
    assert.equal(app.el('progress').value, 2);
    await app.click('reset');
    assert.equal(app.el('progress').value, 0);
    await app.set('preset', 'arrival');
    assert.equal(app.el('form').value, 'torso');
    await app.click('import-button');
    assert.equal(app.fileRequests(), 1);
    await app.importFile(notebookDownload);
    assert.match(app.el('notice').textContent, /Notebook restored/);
    assert.deepEqual(app.notebook().seen, before.seen);
    assert.deepEqual(app.notebook().state, before.state);
    assert.deepEqual(app.notebook().transcript, before.transcript);
    assert.equal(app.el('progress').value, 2);
    assert.equal(app.el('preset').value, 'custom', 'Import must clear the displayed situation that was selected before import');
    const restored = app.notebook();
    await app.importFile(new Blob(['{}']));
    assert.match(app.el('notice').textContent, /Import declined/);
    assert.deepEqual(app.notebook(), restored);
  });
  await check('Quest board follows complete outcome routes without staging quest facts', async () => {
    const paths=JSON.parse(await readFile(new URL('./evidence/quest-outcome-paths.json',import.meta.url),'utf8'));
    const embeddedBank=JSON.parse(scripts[0].slice('globalThis.DIALOGUE_BANK='.length,-1));
    // One complete route per destination proves the actual quest-board wiring across the atlas.
    const perRegion=new Map();for(const route of paths){const quest=embeddedBank.quests.find(q=>q.id===route.quest);if(!perRegion.has(quest.region))perRegion.set(quest.region,route);}
    assert.equal(perRegion.size,9);
    for(const [region,route] of perRegion){
      app=boot();const quest=embeddedBank.quests.find(q=>q.id===route.quest);
      await app.press('regions','region',region);
      for(const [key,value] of Object.entries(route.situation)){
        if(['form','wing','heart','companion'].includes(key))await app.set(key,value);
        if(key==='jank')for(const [jankKey,on] of Object.entries(value))await app.set('jank-'+jankKey,on);
      }
      assert.deepEqual(app.notebook().state.flags,{},'Quest facts begin empty');
      for(const step of route.steps){
        await app.press('quest-list','quest-start',step.scene);
        assert.equal(app.el('condition-controls').disabled,true);
        assert.equal(app.control('quest-list','quest-reset',quest.id).disabled,true);
        for(const index of step.choices)await choose(index);
        await action('finish');
      }
      const outcome=quest.outcomes.find(o=>o.id===route.outcome);
      visible('quest-list',outcome.title);
      const completed=app.notebook();app=boot(app.storage);await app.press('regions','region',region);
      visible('quest-list',outcome.title);assert.deepEqual(app.notebook().state.flags,completed.state.flags);
      await app.press('quest-list','quest-reset',quest.id);
      for(const flag of quest.flags)assert.ok(!app.notebook().state.flags[flag.id]);
      assert.ok(controls(app.el('quest-list')).some(c=>c.dataset.questStart&&!c.disabled),'Quest restart restores an offer');
    }
  });
  await check('Legacy notebook is copied forward without overwriting the v0.3 storage key', async () => {
    const old={...app.notebook(),version:'dialogue-fieldbook-0.3.0',state:{form:'torso',wing:false,heart:false,companion:'none',jank:{enabled:false,closeHeroPop:false,looseCartWheels:false},flags:{morrow_route:true}},seen:['morrow_arrival'],barkHistory:{},transcript:[],sequence:0};
    const raw=JSON.stringify(old),storage=new Map([['bon3dr.dialogue.fieldbook.v3',raw]]);
    app=boot(storage);assert.equal(app.notebook().version,'dialogue-fieldbook-0.4.0');assert.equal(app.notebook().state.flags.morrow_route,true);
    assert.equal(storage.get('bon3dr.dialogue.fieldbook.v3'),raw,'Prior notebook remains byte-for-byte intact');
    assert.ok(storage.has('bon3dr.dialogue.fieldbook.v4'));
  });
  await check('Inconsistent manually staged quest facts explain recovery without repeated notices', async () => {
    app=boot();await app.press('regions','region','dead-sea');
    await app.questFlag('pelican-moult_taken',true);await app.questFlag('pelican-moult_worked',true);
    await app.press('quest-list','quest-start','pelican-moult-return');await choose(0);
    visible('dialogue','These staged facts leave no response here.');
    await app.search('pelican');await app.search('moult');
    assert.equal(app.el('dialogue').innerHTML.split('These staged facts leave no response here.').length-1,1);
    await action('abort');await app.press('quest-list','quest-reset','pelican-moult');
    assert.ok(!app.notebook().state.flags['pelican-moult_taken']);
    assert.ok(!app.notebook().state.flags['pelican-moult_worked']);
  });
} finally {
  report.status = report.groups.some(group => group.status === 'failed') ? 'failed' : 'passed';
  await writeFile(new URL('./evidence/ui-simulation.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
  console.log(`${report.kind}: ${report.groups.filter(group => group.status === 'passed').length}/${report.groups.length} groups passed; ${report.sha256}`);
}
