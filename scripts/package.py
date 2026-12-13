#!/usr/bin/env python3
"""Build an installable ZIP containing only the extension runtime."""
import hashlib
import json
import re
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
version = manifest['version']
if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', version):
    raise SystemExit('Expected a three-part semantic version.')

files = {
    'manifest.json', 'background.js', 'rotation.js', 'notifications.js',
    'shortcut.js', 'theme.js', 'countdown.js', 'auto-scroll.js', 'popup.html', 'popup.js', 'popup.css',
    *manifest['icons'].values(), *manifest['action']['default_icon'].values(),
}
for name in files:
    path = ROOT / name
    if not path.is_file() or not path.resolve().is_relative_to(ROOT):
        raise SystemExit(f'Missing or invalid runtime file: {name}')

out = ROOT / 'dist'
out.mkdir(exist_ok=True)
archive = out / f'tab-rotator-v{version}.zip'
with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=9) as bundle:
    for name in sorted(files):
        entry = ZipInfo('tab-rotator/' + name)
        entry.compress_type = ZIP_DEFLATED
        entry.external_attr = 0o100644 << 16
        bundle.writestr(entry, (ROOT / name).read_bytes())
with ZipFile(archive) as bundle:
    if bundle.testzip() is not None or set(bundle.namelist()) != {'tab-rotator/' + name for name in files}:
        raise SystemExit('Package integrity check failed.')
checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
archive.with_suffix('.zip.sha256').write_text(f'{checksum}  {archive.name}\n', encoding='ascii')
print(archive.relative_to(ROOT))
