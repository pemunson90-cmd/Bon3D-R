import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const out=new URL('../docs/qa/quay-level-read/',import.meta.url);await mkdir(out,{recursive:true});
const {afterFinalContinue:e}=JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json',import.meta.url)));
const seed={schemaVersion:1,checkpointId:'cp_crypt',boneIds:e.bones,skillIds:[],defeatedBossIds:e.friends,unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked',...e.postalFlags,'wood_quay_walk','latch:crypt_book_scale'],sliceComplete:true,form:'upright',maxHealth:4,playTime:240};
const browser=await chromium.launch({channel:'chrome'});
try{const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});await page.addInitScript(seed=>localStorage.setItem('quay-ledger-stair-20261202.bon3dr.save.v1',JSON.stringify(seed)),seed);
const url=new URL('../build/Bon3D-R-Quay-Ledger-Stair-20261202.html',import.meta.url);url.searchParams.set('gl','1');await page.goto(url.href);await page.getByRole('button',{name:'Continue',exact:true}).click();await page.waitForTimeout(500);
for(const [name,x,z,yaw] of [['station-vantage',179,-60.5,Math.PI]]){await page.evaluate(({x,z,yaw})=>{const h=window.__bon3dr;h.drive(true);h.tp(x,.4,z,yaw,.04);h.adv(3);}, {x,z,yaw});await page.waitForTimeout(3500);await page.screenshot({path:fileURLToPath(new URL('before-'+name+'.png',out))});}
await page.setViewportSize({width:812,height:375});await page.waitForTimeout(500);await page.screenshot({path:fileURLToPath(new URL('before-station-compact.png',out))});
await writeFile(new URL('baseline.json',out),JSON.stringify({base:'48a9c8fdf129dfea6b533cc9923056b846c413cf',artifact:fileURLToPath(url),setup:'Disposable offline Chrome, synthetic earned checkpoint, actual Continue, debug placement, production camera'},null,2));
}finally{await browser.close();}
