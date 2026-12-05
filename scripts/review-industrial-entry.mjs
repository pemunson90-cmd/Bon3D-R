import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'C:/Users/Archi/AppData/Local/Temp/bon3d-wave-review/node_modules/playwright-core');
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu']});
const errors=[],requests=[];
try {
  const page=await browser.newPage({offline:true,viewport:{width:1000,height:700}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(new URL('../build/Bon3D-R-Industrial-20261202-09.html',import.meta.url).href);
  assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).count(),0);
  const identity=await page.getByText('Industrial Region 09',{exact:false}).textContent();
  assert.ok(identity.includes('Industrial Region 09'));
  await page.getByRole('button',{name:'New Game',exact:true}).click();
  await page.evaluate(()=>{
    const h=window.__bon3dr;h.drive(true);
    for(let i=0;i<240;i++)h.stepRaw({mx:0,mz:0,skip:i>90});
    h.tick(1/30);h.drive(false);
  });
  const before=await page.evaluate(()=>({...window.__bon3dr.game.player.pos}));
  await page.keyboard.down('w');await page.waitForTimeout(550);await page.keyboard.up('w');
  const after=await page.evaluate(()=>({pos:{...window.__bon3dr.game.player.pos},mode:window.__bon3dr.game.mode,renderer:window.__bon3dr.gfx.info.backend,legacy:localStorage.getItem('bon3dr.save.v1')}));
  assert.ok(Math.hypot(after.pos.x-before.x,after.pos.z-before.z)>.3);
  assert.equal(after.mode,'play');assert.equal(after.legacy,null);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  const result={entry:'Fresh isolated storage, offline file, New Game button, opening skipped through normal input driver, ordinary browser W movement.',identity,before,after,pageErrors:errors,webRequests:requests};
  await writeFile(new URL('../docs/qa/industrial/fresh-entry-09.json',import.meta.url),JSON.stringify(result,null,2),{flag:'wx'});
  console.log(JSON.stringify(result));
}finally{await browser.close();}
