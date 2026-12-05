"""Create an exclusive local checkpoint. Never overwrites a previous checkpoint."""
from pathlib import Path
import hashlib
import json
import re
import shutil
import subprocess
import sys
import zipfile

base = Path(__file__).resolve().parent
root = base.parent.parent
name = sys.argv[1] if len(sys.argv) > 1 else ''
if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{2,100}', name):
    raise SystemExit('Use one explicit unique checkpoint name, containing letters, digits, dots, hyphens or underscores.')
target = base / 'checkpoints' / name
target.mkdir(parents=True, exist_ok=False)
files = [p for p in base.rglob('*') if p.is_file() and not any(part in {'checkpoints', 'dist', '.vite', '__pycache__'} for part in p.relative_to(base).parts)]
with zipfile.ZipFile(target / 'source-and-evidence.zip', 'x', zipfile.ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, path.relative_to(root).as_posix())
artifact = base / 'build' / 'Bon3D-R-Atlas35.html'
shutil.copy2(artifact, target / 'Bon3D-R-Atlas35.html')
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
manifest = {
    'checkpoint': name,
    'note': ' '.join(sys.argv[2:]),
    'head': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip(),
    'branch': subprocess.check_output(['git', 'branch', '--show-current'], cwd=root, text=True).strip(),
    'artifactSha256': digest(artifact),
    'archiveSha256': digest(target / 'source-and-evidence.zip'),
    'files': [{'path': p.relative_to(root).as_posix(), 'sha256': digest(p)} for p in files]
}
(target / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
print(json.dumps({k: v for k, v in manifest.items() if k != 'files'}, indent=2))
