# Python-hosted WASM recipe candidates

These recipes select pinned source and invoke the original Python CLI contract;
they are not standalone interpreter-to-WASM compilers. Native smoke tests are
preflight evidence only, not claims of browser or complete language compatibility.

## Verified native batch

Validated 2026-12-03 using CPython 3.11.17. Each immutable archive was downloaded,
SHA-256 computed over its compressed bytes, extracted, and only its recipe's
`include` paths copied to a fresh directory. An isolated (`python -I`) harness
inserted that directory into `sys.path`, expanded recipe argv, then used
`runpy.run_path(..., run_name="__main__")` or the explicit console callable.
All nine `languages.json` hello fixtures matched stdout exactly, exit 0.
Minigolf's hello fixture supplies `["-c"]`; Flax supplies `["c"]`, expanded to
`["fc"]`. The other seven supply no options or arguments. Tests used empty stdin and a temporary code file in place
of `/ATO/code`. Thunno and Thunno2 emit their normal version banners on stderr.

| Recipe | Image source pin / original CLI after Python | Native result |
| --- | --- | --- |
| flip | `flip1.2.3` resolved to `9b7e7b9446c0541d6a0a62be3c3a727e99d391fb`; `flip.py {options} {code} {args}` | hello stdout exact |
| minigolf | `tag0.6` resolved to `56abec6d7bcbdc6b3dd855f049fe7674ce788301`; `minigolf.py {options} {code}` | hello stdout exact, `-c` |
| pip | `v1.3.0` resolved to `b0b249ae3d658b42e658c5c35a76181a829a77aa`; `pip.py {options} {code} {args}` | hello stdout exact |
| pyth | `bb7c848818caa96932a058ac047ef3b98f3527bf`; `pyth.py {options} {args} {code}` | hello stdout exact |
| regenerate | `e5f43976c1aa8a1289119bfa00e7ff244c33dc1c`; `regenerate.py {options} {code} {args}` | hello stdout exact |
| thunno | PyPI 1.2.1 sdist; console entry `thunno.main:cmdline`, `{code} {options} {args}` | hello stdout exact; stderr `Thunno, v1.2.1` |
| thunno2 | PyPI 2.1.9 sdist; console entry `thunno2.run:from_cmdline`, `{code} {options} {args}` | hello stdout exact; stderr `Thunno, v2.1.9` |
| charcoal | `9d13b5f1c2fed1c9854b403094a53829456232d1`; `charcoal.py --rawinputfile /ATO/input {options} {code} {args}` | hello stdout exact |
| flax | `3823d7e7728977b8b65606fe7411d2bdf8024080`; `python -m flax {options:f} {code} {args}` | hello stdout exact, `c` becomes `fc` |

Every recipe embeds its complete archive URL, SHA-256, archive prefix, selected
paths, and entry argv. No mutable tags are used as archive URLs. Inputs, option
combinations beyond the hello fixture, code page behavior, and cancellation
still need browser regression coverage. Minigolf intentionally omits `{args}`:
the existing ATO runner does not forward arguments. Flip's upstream script treats
argv[1] as its file unconditionally; the existing runner nevertheless forwards
options before the filename, so nonempty options may fail, as on native ATO.

Charcoal/Flax additionally passed in a temporary venv containing regex 2026.12.2,
brotli 1.2.1, mpmath 1.4.1, and more-itertools 11.2.1. These native dependency
versions are evidence only, not WASM pins; the browser build must use its pinned
Pyodide lock packages. Charcoal's literal `/ATO/input` was mapped to an empty
temporary raw-input file. Flax uses the agreed `{options:f}` placeholder: prefix
the first option with `f`, preserve remaining options, supply `f` if none.

The temporary reproducible native harness and fixtures are in
`/tmp/ato-python-q1fqyts6/test_native.py`, `test_native_extended.py`, and `*.fixture.json`; this is ephemeral
validation evidence, not a required build input.

## Licensing and feature limits

- Pip, Pyth, Regenerate, Thunno, Charcoal, and Flax include their upstream license
  texts. Charcoal and Flax carry MIT license grants. Pip also
  includes `Tao of Pip.txt`, dynamically read by `execution.py` for three-letter
  variables; omitting it silently changes semantics.
- Flip and minigolf pinned archives contain no standalone license. Source is
  selected, but release/distribution permission requires review before shipping.
- Thunno2 2.1.9's PyPI sdist omits a license file. Its `PKG-INFO` (included) and
  setup.py declare MIT. The matching Git tag resolves to
  `1c2f49e0d5dc5fc3d4475a1ab5849eb276277c20` and contains a CC0 `LICENSE.txt`,
  not MIT. Every distributed `thunno2/*.py` file was byte-equal to that commit's
  `src/thunno2/*.py`. The current recipe uses the tagged Git archive, its explicit
  CC0 `LICENSE.txt`, and the existing dependency mount for `src/thunno2/`. It does
  not ship the sdist or claim MIT. The freshly staged CC0 recipe passes the
  unchanged catalog fixture in sandboxed Chromium without the experimental flag.
- Pyth lazily imports Pillow for image-file operations and optionally SymPy for
  faster factorization (with a pure-Python fallback). Neither is needed for its
  native ATO hello fixture; the image recipe does not install them either. Pyth's
  urllib HTTP operations are not expected to work unchanged in Pyodide; native
  filesystem/network behavior is not a browser compatibility claim. Its REPL
  help reads `rev-doc.txt` from cwd; this recipe targets file execution, not REPL.
- Charcoal unconditionally imports `readline` on non-Windows systems, even in
  file mode (`charcoal.py:94-97`). The recipe declares `shims: ["readline"]`
  for a strict empty-module shim (no interactive methods). An additional isolated
  native hello run injected an empty `types.ModuleType("readline")`; stdout
  matched and exit was 0, proving this file-execution fixture uses no readline
  methods. Interactive terminal behavior remains unsupported. `ansiterm.py` is used only on Windows. The source
  optionally imports Brotli from compression.py; regex and Brotli match the
  original Docker dependencies.
- These are upstream interpreters, not a security sandbox; browser worker
  isolation and termination belong to the runtime loader.

## Deferred discoveries

- **Vyxal** 2.21.2: PyPI declares `num2words >=0.5.10,<0.6.0`,
  `numpy >=1.24.1,<2.0.0`, `sympy >=1.9,<2.0`. Requires dependency and Python
  compatibility validation instead of treating it as stdlib-only.
- **Backhand** `8703a6d384005e18b0b87fd1360c241b9326ae07`: single stdlib script,
  but no `languages.json` hello fixture and no license file in the pinned archive.
  Upstream `Examples/HelloWorld.bh` exists; left for an explicitly sourced fixture
  and licensing review rather than fabricating a catalog fixture.
- **Exceptionally** is a Whython script, not standard Python. Whython's custom
  CPython changes are a separate compilation/runtime task.
