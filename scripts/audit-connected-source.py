# Historical snapshot audit has no reviewed Python-launch adapter.
import sys
print('{"status":"NOT RUN","childLaunched":false,"reason":"Review the historical source-audit expectations and add a Python setup adapter before execution; see docs/TEST_APPLICABILITY.md"}')
sys.exit(2)

from pathlib import Path
import subprocess,json,hashlib,re
root=Path('.')
git=lambda *a:subprocess.check_output(['git',*a])
normalize=lambda b:b.replace(b'\r\n',b'\n')
prior=json.loads(Path('docs/qa/connected-review/source-audit-before-sign.json').read_text())
checks={}
for name,row in prior.items():
 if name=='artifact':continue
 source=row['source']
 if name=='src/sim/game.ts':
  expected=git('show','937cac2:'+name).decode().replace("this.toast(l.id === 'lever_tower' ?","this.toast(l.id === 'lever_quay_stair' ? 'Quay stair open. Follow the ledger turn down to the water.' : l.id === 'lever_tower' ?").encode()
 else: expected=git('show',source+':'+name)
 if name=='src/sim/industrial.ts':expected=expected.replace(b"615.7, 2.7, 8",b"615.7, 1.85, 8")
 assert normalize(Path(name).read_bytes())==normalize(expected),name
 checks[name]={'source':source,'match':True,'localAdjustment':'fitting sign height 2.7 to 1.85 only' if name=='src/sim/industrial.ts' else None}
for name in ['package.json','package-lock.json']:
 assert normalize(Path(name).read_bytes())==normalize(git('show','ff37220:'+name))
html=Path('build/Bon3D-R-Connected-Playtest-20261202.html');built=html.read_text(encoding='utf-8')
js=list(Path('dist/assets').glob('*.js'));css=list(Path('dist/assets').glob('*.css'));assert len(js)==len(css)==1
assert re.sub('</script',r'<\\/script',js[0].read_text(encoding='utf-8'),flags=re.I) in built
assert css[0].read_text(encoding='utf-8') in built
preserved=[]
for name in git('ls-tree','-r','--name-only','ff37220','build').decode().splitlines():
 now=Path(name).read_bytes();assert now==git('show','ff37220:'+name);preserved.append({'path':name,'sha256':hashlib.sha256(now).hexdigest()})
result={'selectedSources':checks,'artifact':{'path':str(html.resolve()),'bytes':html.stat().st_size,'sha256':hashlib.sha256(html.read_bytes()).hexdigest(),'oneDistScriptAndStylesheetExactlyInlined':True},'preservedArtifacts':preserved,'dependencyManifestsUnchanged':True,'handComposedSeams':['main: combined private profile, ordered validated source pairs, isolated settings, Quay mixed-device Poke preservation','save: verified 33f8da1 plus multiple preferred sources, no progress merge'],'additionalTraceImports':False,'fullSuiteRun':False}
Path('docs/qa/connected-review/final-source-audit.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result['artifact'],indent=2));print('All earlier artifacts unchanged, exact domain composition verified.')
