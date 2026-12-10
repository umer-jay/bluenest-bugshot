"""Package the existing staging build for isolated review; never publish or deploy it."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / 'apps/extension/.output/chrome-mv3'
head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
runtime_inputs = ['apps/extension', 'packages/shared', 'bluenest-bugshot/manifest.json',
                  'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.base.json']

def verify_source():
    changed = subprocess.check_output(
        ['git', 'status', '--porcelain', '--untracked-files=all', '--', *runtime_inputs],
        cwd=ROOT, text=True)
    current = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    if changed or current != head:
        raise SystemExit('Refuse packaging: commit extension/shared/build-input changes first, and keep HEAD stable during packaging.')

verify_source()
# Keep stdout as one machine-readable result; build diagnostics belong on stderr.
subprocess.run(['npx', '--yes', 'pnpm@10.23.0', '--filter', '@chirp/extension', 'build'],
               cwd=ROOT, check=True, stdout=sys.stderr)
verify_source()
manifest = json.loads((BUILD / 'manifest.json').read_text())
legacy = json.loads((ROOT / 'bluenest-bugshot/manifest.json').read_text())
assert manifest['manifest_version'] == 3
assert manifest['key'] == legacy['key'] and manifest['version'] == legacy['version']
assert sorted(manifest['permissions']) == sorted(['activeTab', 'storage', 'identity', 'scripting', 'notifications'])
assert sorted(manifest['host_permissions']) == sorted([
    'https://chirp-v2-staging.axel-ece.workers.dev/*', 'https://api.notion.com/*'])
assert not any(manifest.get(k) for k in ['optional_permissions', 'optional_host_permissions', 'content_scripts', 'externally_connectable'])
assert manifest['action']['default_popup'] == 'launch.html'

files = sorted(p for p in BUILD.rglob('*') if p.is_file())
assert files and not any(p.is_symlink() for p in BUILD.rglob('*')), 'Refuse symlinks'
allowed = {'.js', '.css', '.html', '.json', '.png', '.svg', '.ttf', '.woff', '.woff2', '.txt'}
inventory = []
contents = {}
for file in files:
    relative = file.relative_to(BUILD).as_posix()
    assert file.suffix in allowed and not any(part.startswith('.') for part in file.relative_to(BUILD).parts), relative
    assert not any(part.lower() in {'secrets', 'node_modules', 'browser-profile'} for part in file.relative_to(BUILD).parts), relative
    data = file.read_bytes()
    contents[relative] = data
    inventory.append({'path': relative, 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
for entry in ['manifest.json', 'background.js', 'launch.html', 'settings.html', 'inpage.html']:
    assert entry in contents, entry

output = ROOT / 'dist/staging-review' / head[:12]
output.mkdir(parents=True, exist_ok=True)
archive = output / 'chirp-staging-review.zip'
# Fixed metadata and sorted paths make repeated packaging of identical inputs comparable.
with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as bundle:
    for relative, data in contents.items():
        info = zipfile.ZipInfo('chirp-staging-review/' + relative, date_time=(1980, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        bundle.writestr(info, data)
with zipfile.ZipFile(archive) as bundle:
    assert bundle.testzip() is None
    assert len(bundle.namelist()) == len(contents)
    for relative, data in contents.items():
        assert bundle.read('chirp-staging-review/' + relative) == data
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
report = {'scope': 'staging review only; not release approval', 'sourceHead': head,
          'version': manifest['version'], 'archive': archive.name, 'archiveBytes': archive.stat().st_size,
          'archiveSha256': digest, 'fileCount': len(inventory), 'files': inventory,
          'sourceChecks': 'Tracked/untracked runtime inputs clean before and after a fresh build; HEAD unchanged.',
          'limitations': ['This is not a cross-platform reproducible-build or toolchain attestation.',
                         'Diagnostic pages remain in this staging build.',
                         'Filename/policy checks are not an exhaustive secret-string audit.',
                         'Do not replace the team v1 installation; use an isolated Chrome profile.']}
(output / 'inventory.json').write_text(json.dumps(report, indent=2) + '\n')
(output / 'SHA256SUMS').write_text(digest + '  ' + archive.name + '\n')
print(json.dumps({'directory': str(output), 'archiveSha256': digest, 'fileCount': len(inventory)}))
