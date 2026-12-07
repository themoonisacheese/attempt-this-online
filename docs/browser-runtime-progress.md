# Browser runtime coverage checkpoint

**96 of 106 catalog IDs have fixture-level Chromium evidence across local exports.** This does not claim Linux ABI compatibility, full CLI-option support, security-review completion, or permission to publish every profile.

A recovered 86-ID static export passed one combined sandboxed Chromium run including editor regressions under `/ato/` with COOP/COEP and no execution service. GNU Fortran then passed against the updated 87-ID export. PowerShell, Koka, GCC C and C++, PAKCS, Cognate, GHC, Crystal, Scala 2, KiCS2, Kotlin and GNU Fortran then passed targeted integration checks against the updated export. The monolithic all-source build reached its time limit; the combined export reused completed stages and independently built, browser-tested profile outputs. Clean individual build instructions and limitations accompany each recipe under `frontend/wasm/`. No public deployment was made.

Nibbles 1.01 then passed a focused worker suite and a separate 12-ID static app regression at `/ato/`, including the editor checks. The original 87-ID combined export is unchanged; the coverage count is the union of verified IDs, not one export. GNU Objective-C and Objective-C++ then passed focused dispatch/ABI tests and both catalog fixtures against a separate static export.

## Profiles with positive fixture evidence

Build optional profiles with `ATO_WASM_PORTS=profile1,profile2`. Brainfuck and Lua are selected by `ATO_WASM_NATIVE=1` and `ATO_WASM_LUA=1`, respectively. Experimental Python recipes and the JVM, Fortran, Raku, and Julia previews additionally require `ATO_WASM_EXPERIMENTAL=1` and are **not for public redistribution**. `jvmmore`, `scala`, and `kotlin` require `jvm`, `nim` and `cognate` require `clang`, `kics` and `nibbles` require `ghchost`, `objc` requires `gxx`, and `yaml` requires `wasi`. JVM and BEAM require cross-origin isolation; other tested profiles do not require it. See the [build guide](../frontend/README.md).

| Profile | IDs |
| --- | --- |
| Shared Python | `backhand`, `charcoal`, `flax`, `flip`, `jelly`, `minigolf`, `pip`, `pyth`, `python`, `regenerate`, `thunno`, `thunno2`, `vyxal` |
| `native` | `brainfuck` |
| `lua` | `lua` |
| `tiny` | `alphuck`, `brainbool`, `brainlove`, `extended_brainfuck_type_I`, `ooocode`, `random_brainfuck`, `tinybf` |
| `managed` | `retina` |
| `clang` | `clang` |
| `filters` | `awk`, `dc`, `tcl` |
| `webvm` | `bqn`, `goal` |
| `ruby` | `brainflak`, `labyrinth`, `ruby` |
| `wasi` | `bc`, `bracmat`, `jq`, `lolcode`, `sed` |
| `script` | `k_ok`, `knight` |
| `perl` | `perl`, `slashes` |
| `php` | `php` |
| `jvm` | `apl_dzaima`, `java`, `quipu` |
| `jvmmore` | `kamilalisp` |
| `webr` | `r` |
| `swipl` | `prolog_swi` |
| `math` | `dirac`, `k_ngn`, `pari_gp` |
| `haskell` | `hops`, `nekomata`, `whitespace` |
| `yaml` | `yq` |
| `shell` | `bash`, `zsh` |
| `python2` | `python2` |
| `ml` | `ocaml` |
| `beam` | `05ab1e`, `elixir`, `erlang` |
| `gocompiler` | `go` |
| `nim` | `nim` |
| `jlang` | `j` |
| `tex` | `tex` |
| `whython` | `exceptionally`, `whython` |
| `aheui` | `aheui_rpaheui` |
| `neko` | `neko` |
| `zig` | `zig` |
| `elm` | `elm` |
| `guile` | `guile` |
| `special` | `picat` |
| `rustlang` | `rust` |
| `powershell` | `powershell` |
| `koka` | `koka` |
| `gcc` | `c_gcc` |
| `gxx` | `cplusplus_gcc` |
| `objc` | `objective_c_gcc`, `objective_cplusplus_gcc` |
| `ghchost` | `haskell` |
| `nibbles` | `nibbles` |
| `crystal` | `crystal` |
| `scala` | `scala2` |
| `curry` | `curry_pakcs` |
| `cognate` | `cognate` |
| `kics` | `curry_kics2` |
| `kotlin` | `kotlin` (local only) |
| `fortran` | `gfortran` (local only) |
| `raku` | `raku` (Rakudo 2026.11, local only) |
| `julia` | `julia` (Whisk Julia 1.12.7, local only) |

The default Python recipe now stages Thunno 2 from the byte-matching CC0 Git source, not the PyPI archive. The fresh private stage passed the unchanged browser fixture; the existing 87-ID integration export is a historical checkpoint and has not been repackaged.

## Known fixture and stability exceptions

- Labyrinth and Backhand use upstream examples because the catalog lacks fixtures. Backhand is local-only.
- Native `elm-line` prints `hello` + LF from the catalog's unchanged Elm example, even though its catalog expectation says `Hello, World!`. The smoke checks the verified native bytes. The exact native Picat fixture has no final LF; the smoke checks that rather than inserting one. Exceptionally prints the expected stdout, raises `ZeroDivisionError`, and exits 1.
- Java, Quipu, dzaima/APL, Scala 2, Kotlin, and patched Kamilalisp are experimental. A passing fixture is not a reliability claim: invalid Java compilation or fresh Kamilalisp worker startup can hang. Scala 3 remains unregistered; Kotlin is an isolated local preview.
- SWI-Prolog's stage includes corresponding sources in `wasm/assets/swipl/sources/`; retain and link them with any binary distribution.

Funky2, Husk, and J-uby passed their exact fixtures in a separate private static export; they are counted as technical passes only and are not cleared for redistribution.

Ktye k’s approved [pinned 2026-03-28 batch profile](../frontend/wasm/private-golf/KTYE-BATCH.md) passed the modern catalog fixture and native/browser parity tests in a separate static export. The old fixture remains a known mismatch; submissions are not rewritten.

## Remaining 10

| Work area | IDs |
| --- | --- |
| GCC and language runtimes | `gdc`, `gnat`, `go_gcc` |
| Other source compilers | `chapel` |
| JavaScript and TypeScript hosts | `deno`, `node` |
| JVM compiler and scripting hosts | `scala3` |
| Separate tooling or unrestricted runtime missing | `factor`, `sbcl` |
| Source or redistribution gate | `dyalog_apl` |

See the [full source inventory](browser-runtime-catalog.md) for each original runner. The [GCC probe](../frontend/wasm/gcc/README.md) distinguishes genuine compiler code generation from browser assembler/linker execution; do not relabel Clang as GCC. [Source-built Rakudo 2026.11](../frontend/wasm/raku-modern/README.md) passed focused and static app checks; it is local-only pending linked-toolchain source review and does not use the [older opaque binary](../frontend/wasm/raku-correspondence/README.md). [Whisk Julia 1.12.7](../frontend/wasm/julia/PRODUCT.md) passed focused and static app checks with enforced Worker-only CSP; source/relink and hosting reviews remain. [Dyalog, Factor, and SBCL findings](../frontend/wasm/special/blockers.md) describe their separate constraints. Node, Deno, GNU D, Chapel, Scala 3, GNAT, GCC Go, SBCL and Factor are unregistered; their ongoing implementation experiments are outside this source-only preview. The [Objective-C port](../frontend/wasm/objc/README.md) describes the Wasm typed-nil and class metadata adaptations.

See the [machine-readable coverage list](browser-runtime-coverage.json) for the exact technical union, default build, separate private harnesses and unverified IDs.

## Capacity checkpoint

The full local export exceeds GitHub Pages’ 1 GB site limit; JVM and BEAM profiles also require COOP/COEP. Keep licensed corresponding sources with any binary distributions. KiCS2 completed clean staging and browser checks after the guard was lifted. See [the verified KiCS2 port](../frontend/wasm/kics/README.md).
