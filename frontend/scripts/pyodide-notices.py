#!/usr/bin/env python3
"""Assemble known Pyodide 0.27.7 core and lzma notices; never copy runtime binaries."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import tempfile
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, build_opener

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / 'frontend/wasm/pyodide-notices/inputs.json'
DISK_FLOOR = 20 * 2**30
MAX_NOTICES = 2 * 2**20


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError(f'Unexpected redirect fetching pinned notice: {req.full_url}')


def same_bytes(data, spec, label):
    if len(data) != spec['bytes'] or hashlib.sha256(data).hexdigest() != spec['sha256']:
        raise ValueError(f'Size or SHA-256 mismatch: {label}')


def pinned_read(path, spec):
    with path.open('rb') as f:
        data = f.read(spec['bytes'] + 1)
    same_bytes(data, spec, path)
    return data


def fetch(spec, cache, offline):
    path = cache / spec['sha256']
    try:
        return pinned_read(path, spec)
    except (FileNotFoundError, ValueError):
        if offline:
            raise
    with build_opener(NoRedirect).open(spec['url'], timeout=20) as r:
        data = r.read(spec['bytes'] + 1)
    same_bytes(data, spec, spec['url'])
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        temp = Path(tmp) / 'notice'
        temp.write_bytes(data)
        temp.replace(path)
    return data


def validate_manifest(manifest):
    sizes = 0
    for name, spec in manifest['raw_notices'].items():
        if not re.fullmatch(r'[A-Za-z0-9._-]+\.txt', name):
            raise ValueError(f'Invalid notice name: {name}')
        u = urlsplit(spec['url'])
        if (u.scheme, u.netloc) != ('https', 'raw.githubusercontent.com') or u.query or u.fragment:
            raise ValueError(f'Expected a pinned raw GitHub HTTPS notice URL: {spec["url"]}')
        if not re.fullmatch(r'[a-f0-9]{64}', spec['sha256']) or not 0 < spec['bytes'] <= MAX_NOTICES:
            raise ValueError(f'Invalid notice size/digest: {name}')
        sizes += spec['bytes']
    if not 0 < sizes <= MAX_NOTICES:
        raise ValueError('Notice inputs exceed the bundle limit')
    return sizes


def exact_notice(data, spec, name):
    if 'extract' not in spec:
        return data
    if spec['extract'] != 'first-c-comment' or not data.startswith(b'/*') or b'*/' not in data:
        raise ValueError(f'Expected a leading license comment: {name}')
    comment = data[:data.index(b'*/') + 2] + b'\n'
    if hashlib.sha256(comment).hexdigest() != spec['notice_sha256']:
        raise ValueError(f'Extracted notice SHA-256 mismatch: {name}')
    return comment


def verify_assets(assets, specs):
    if assets is None:
        return None
    for name, spec in specs.items():
        path = assets / name
        with path.open('rb') as f:
            if path.stat().st_size != spec['bytes'] or hashlib.file_digest(f, 'sha256').hexdigest() != spec['sha256']:
                raise ValueError(f'Candidate asset does not match the reviewed bytes: {name}')
    return specs


def write_json(path, data):
    path.write_text(json.dumps(data, sort_keys=True, indent=2) + '\n', encoding='utf-8')


def stage(destination, cache, *, offline=False, assets=None):
    manifest_bytes = MANIFEST.read_bytes()
    manifest = json.loads(manifest_bytes)
    size = validate_manifest(manifest)
    if destination.exists() or destination.is_symlink():
        raise ValueError('Destination must be new')
    if shutil.disk_usage('/').free < DISK_FLOOR + size * 2 + 1024**2:
        raise ValueError('Insufficient free space on root filesystem; retain 20 GiB')
    verified = verify_assets(assets, manifest['expected_assets'])
    cache = cache / ('pyodide-notices-' + manifest['runtime'])
    if not offline:
        cache.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
        tree = Path(tmp) / 'bundle'
        tree.mkdir(mode=0o700)
        (tree / 'notices').mkdir()
        checksums = {}
        for name, spec in sorted(manifest['raw_notices'].items()):
            relative = 'notices/' + name
            data = exact_notice(fetch(spec, cache, offline), spec, name)
            (tree / relative).write_bytes(data)
            checksums[relative] = {'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
        write_json(tree / 'index.json', {
            'schema': 1,
            'runtime': manifest['runtime'],
            'revision': manifest['revision'],
            'profiles': {key: {'source': [manifest['sources'][s]['url'] for s in spec['source']],
                               'notices': ['notices/' + n for n in spec['notices']]}
                         for key, spec in manifest['profiles'].items()},
            'source_pins': manifest['sources'],
            'unresolved': manifest['unresolved'],
        })
        index = (tree / 'index.json').read_bytes()
        checksums['index.json'] = {'sha256': hashlib.sha256(index).hexdigest(), 'bytes': len(index)}
        write_json(tree / 'receipt.json', {
            'input_manifest_sha256': hashlib.sha256(manifest_bytes).hexdigest(),
            'candidate_assets_verified': verified,
            'files': checksums,
            'bytes_excluding_receipt': sum(f['bytes'] for f in checksums.values()),
        })
        if destination.exists() or destination.is_symlink():
            raise ValueError('Destination appeared while staging')
        tree.rename(destination)
    return len(checksums) - 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destination', type=Path, help='new notice output directory outside this checkout')
    parser.add_argument('--cache', type=Path, required=True, help='private cache directory outside this checkout')
    parser.add_argument('--offline', action='store_true', help='verify and reuse cache; never fetch')
    parser.add_argument('--assets', type=Path, help='verify exact core and lzma candidate bytes, without copying them')
    args = parser.parse_args()
    if args.destination.is_symlink():
        parser.error('Destination must not be a symlink')
    destination = args.destination.resolve()
    cache = args.cache.resolve()
    if (destination.is_relative_to(ROOT) or cache.is_relative_to(ROOT)
            or cache.is_relative_to(destination) or destination.is_relative_to(cache)):
        parser.error('Use separate output and cache locations outside the checkout')
    try:
        count = stage(destination, cache, offline=args.offline, assets=args.assets)
    except (OSError, ValueError) as e:
        parser.exit(1, f'Pyodide notice staging failed: {e}\n')
    print(f'Staged {count} known Pyodide notices ({destination / "receipt.json"}); not release clearance')


if __name__ == '__main__':
    main()
