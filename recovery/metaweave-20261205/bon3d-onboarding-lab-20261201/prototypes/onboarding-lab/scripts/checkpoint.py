"""Create a named immutable lab checkpoint using only Python's standard library."""
from pathlib import Path
import hashlib
import json
import re
import sys
import zipfile

root = Path(__file__).resolve().parent.parent
name = sys.argv[1] if len(sys.argv) > 1 else ''
if not re.fullmatch(r'[a-z0-9][a-z0-9-]+', name):
    raise SystemExit('Pass a unique lowercase checkpoint name with hyphens.')
destination = root / 'checkpoints' / name
destination.mkdir(exist_ok=False)
artifact = root / 'build' / 'Bon3D-R-Onboarding.html'
(destination / 'Bon3D-R-Onboarding.html').write_bytes(artifact.read_bytes())
(destination / 'CONTINUATION.md').write_bytes((root / 'HANDOFF.md').read_bytes())
with zipfile.ZipFile(destination / 'source-and-evidence.zip', 'x', zipfile.ZIP_DEFLATED) as archive:
    for folder in ['src', 'scripts', 'vendor', 'evidence']:
        for path in sorted((root / folder).rglob('*')):
            if path.is_file():
                archive.write(path, path.relative_to(root))
    for path in sorted(root.glob('*.md')) + sorted(root.glob('*.svg')) + [root / 'index.html', root / 'STAGING_PATHS.txt']:
        archive.write(path, path.relative_to(root))
receipt = {
    path.name: {'bytes': path.stat().st_size, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
    for path in destination.iterdir() if path.is_file()
}
(destination / 'checkpoint.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps({'checkpoint': name, 'files': receipt}, indent=2))
