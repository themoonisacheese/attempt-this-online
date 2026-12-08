"""Stage the offline, local-only Kotlin experiment from the pinned image layer."""
import os
import runpy
from pathlib import Path


FRONTEND = Path(__file__).resolve().parents[1]


def stage(destination):
    if os.getenv('ATO_WASM_EXPERIMENTAL') != '1':
        raise ValueError('Kotlin binaries are for local testing only')
    layer = os.getenv('ATO_KOTLIN_LAYER')
    if not layer:
        raise ValueError('Set ATO_KOTLIN_LAYER to the pinned offline image layer')
    runpy.run_path(str(FRONTEND / 'wasm/jvm-remainder/stage.py'))['stage'](Path(layer), Path(destination))
    return {'kotlin': {'worker': 'kotlin', 'options': False, 'requiresIsolation': True}}
