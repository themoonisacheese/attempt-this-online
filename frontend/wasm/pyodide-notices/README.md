# Pyodide 0.27.7 known-component notices

This input manifest and `frontend/scripts/pyodide-notices.py` prepare a **notice bundle**, not a runtime or a redistributable export. They do not download or stage any Wasm, JavaScript runtime, wheel, or full source archive. Only small pinned HTTPS notice files are fetched; each size and SHA-256 is checked. Full sources and original recipes are exposed as exact URLs in `index.json` (with archive checksums where recorded). Output is a new directory outside the checkout. Nothing invokes this script from the runtime stager.

```sh
private=$(mktemp -d)
python3 frontend/scripts/pyodide-notices.py "$private/notices" \
  --cache "$private/cache" --assets /existing/private/pyodide-0.27.7
python3 frontend/scripts/pyodide-notices.py "$private/offline-replay" \
  --offline --cache "$private/cache" --assets /existing/private/pyodide-0.27.7
python3 frontend/scripts/test-pyodide-notices.py
```

`--assets` only reads and verifies the four immutable core assets and the pinned `_lzma` wheel; no bytes from that directory are copied. The downstream package lock is deliberately not treated as an immutable core asset. Omitting `--assets` is useful for source-index preparation, but writes `candidate_assets_verified: null` in the receipt. Offline mode requires the exact cached notice inputs and never contacts the network. The output receipt lists each output file’s hash and size (except itself) so a separately reviewed release manifest can bind the bytes. A `profiles` entry has a pair of `source` and `notices` lists; append only the relevant URLs/paths to the eventual release manifest, prefixing each relative notice path with the installed notice-bundle path. Do not copy the checkout or published runtime tree wholesale.

## What the sources establish

- Pyodide `8250fdc3dc7bfd587fd8f4cc267e173095c58445` matches tag `0.27.7`; the original npm archive and official core release have the same four immutable core files. The source archive includes ten CPython and seven Emscripten patches but not `pyodide-build`; its gitlink has its own pinned source URL. Pyodide and Hiwire are MPL-2.0; preserve recipient-facing exact source access. The `cpython/Makefile` and release static library inventory pin Hiwire and libffi and explicitly fold in CPython's vendored Expat 2.6.3, mpdecimal 2.5.1 and HACL SHA-2. Stackframe and MiniLZ4 notices correspond to code in the emitted JavaScript.
- Emscripten 3.1.58 resolves through the official release DEPS manifest. The core uses **Emscripten ports zlib 1.2.13 and bzip2 1.0.6** (also present in the Wasm version strings), not the separate Pyodide package recipe for zlib 1.3.1. LLVM and Binaryen have pinned source links without fetching large trees. The bundle preserves known system library license files without asserting an exact final archive-member map.
- The `_lzma` wheel contains unpatched CPython 3.12.7 `lzma.py` and `_lzma.so`, built from the unpatched CPython C module and separately linked to release XZ **liblzma 5.2.2**. The pinned port configures the static library without the XZ command-line tools/scripts. The source archive's `COPYING` contains the library's public-domain grant and distinguishes other parts of XZ. The wheel itself has no license file; supply these external notices and sources with it. This evidence does not establish a GPL/LGPL relink requirement for the observed side module or license all XZ products. The three extracted notices are the exact leading upstream C/JS comments plus one LF; upstream-file and extracted-notice digests are both pinned.

## Still open

This is not a complete linked-object, generated JavaScript or standard-library notice manifest. The exact final Emscripten object selection and original CI build environment have not been independently reconstructed; no reproduction or relink was attempted. The bundle excludes all other wheels (including the Pyodide 0.26.4 NumPy), ATO language source packs, and other runtime profiles. This helper does not grant, approve, or publish anything.
