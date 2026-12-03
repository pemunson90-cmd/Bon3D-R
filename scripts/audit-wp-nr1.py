"""Bounded provenance/package audit for the approved WP-NR1 candidate."""
import hashlib
import json
import re
import subprocess
from pathlib import Path

BASE = 'c87b2c937390965332be4193f11a4b2df3a5cc03'
PACKAGE = '86dc641'
def git(*args):
    return subprocess.check_output(['git', *args])
def blob(ref, path):
    return git('show', ref + ':' + path)
def current(path):
    return Path(path).read_bytes().replace(b'\r\n', b'\n')
def sha(data):
    return hashlib.sha256(data).hexdigest()

domain = ['src/sim/quay-wayfinding.ts', 'src/sim/quay-parcels.ts',
          'src/sim/quay-stair.ts', 'src/render/quay-stair.ts']
for path in domain:
    assert current(path) == blob('436d34a', path), path
changed = git('diff', '--name-only', BASE, '--', 'src').decode().splitlines()
assert set(changed) == set(domain + ['src/build.ts', 'src/main.ts']), changed
expected = blob(BASE, 'src/main.ts').replace(
    b"tributaryStorage(kv, 'connected-playtest-20261202.', [",
    b"tributaryStorage(kv, 'connected-necropolis-return-20261202.', [\n    'connected-playtest-20261202.',")
assert current('src/main.ts') == expected
for path in ['package.json', 'package-lock.json', 'src/sim/save.ts', 'src/sim/game.ts',
             'src/input/input.ts', 'src/render/camera.ts', 'src/sim/industrial.ts',
             'src/sim/tributary.ts', 'src/sim/counting-room.ts']:
    assert current(path) == blob(BASE, path), path
old_builds = git('ls-tree', '-r', '--name-only', BASE, 'build').decode().splitlines()
for path in old_builds:
    assert Path(path).read_bytes() == blob(BASE, path), path
artifact = Path('build/Bon3D-R-Connected-Necropolis-Return-20261202.html')
data = artifact.read_bytes()
assert data == blob(PACKAGE, artifact.as_posix())
html = data.decode()
dist = Path('dist/index.html').read_text()
for asset in re.findall(r'(?:src|href)="\./(assets/[^"]+)"', dist):
    content = (Path('dist') / asset).read_text(encoding='utf-8')
    if asset.endswith('.js'):
        content = re.sub('</script', r'<\\/script', content, flags=re.I)
    assert content in html, asset
assert not re.search(r'<(?:script|link)[^>]+(?:src|href)="(?:https?:|\./assets)', html)
for name in ['navigation', 'parcel-early', 'parcel-earned']:
    result = json.loads(Path('docs/qa/wp-nr1/' + name + '.json').read_text())
    assert 'error' not in result, result.get('error')
    assert result['sourceSlotsUntouched']
earned = json.loads(Path('docs/qa/wp-nr1/parcel-earned.json').read_text())
assert earned['reload']['count'] == 1 and earned['reload']['oldReward']
assert set(['civic_permit', 'wood_quay_walk', 'industrial_airflow', 'quay_stair_open']).issubset(earned['reload']['flags'])
receipt = dict(base=BASE, sourceCommit=git('rev-parse', PACKAGE).decode().strip(),
               q1=git('rev-parse', '667c750').decode().strip(), q2=git('rev-parse', 'abe2c64').decode().strip(),
               sourceDomainExact=True, otherSourceUnchanged=True, c0SlotsPreservedInDisposableChecks=True,
               priorTrackedBuildsUnchanged=len(old_builds), packageMatchesDist=True,
               artifact=str(artifact.resolve()), bytes=len(data), sha256=sha(data),
               c0ArtifactSHA256=sha(Path('build/Bon3D-R-Connected-Playtest-20261202.html').read_bytes()),
               limits='No physical Fold7/controller, audio listening, blind discovery or owner acceptance. No external network trace recorded; static packing has all runtime assets inlined.')
Path('docs/qa/wp-nr1/source-package-audit.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt, indent=2))
