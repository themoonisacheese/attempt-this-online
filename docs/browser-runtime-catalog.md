# Browser runtime implementation catalog

This is a **planning and source-evidence inventory**, not a compatibility list. It covers
**106/106 catalog IDs**, **87 image references**, and all 106 checked-in shell runners.
No runtime code was changed for this inventory and no runtime was compiled or executed
as part of it. “Candidate” does not mean implemented, portable, or browser-tested.

## Evidence and scope

- ATO catalog and runners: `languages.json`, `runners/<id>`, and `yargs.c`, read from the
  shared checkout at base commit `bf2d0cf01dabbc658532001c5382b929baecb015` (working tree has
  unrelated browser changes). Runner links below are the authoritative argv/file behavior.
- Image recipe repository: <https://github.com/attempt-this-online/languages>, inspected at
  commit `b3fea0ed663060a3650e152d1d74ccce89f7e5c1`. Recipe links below pin that revision. `ARG` values are
  build defaults, **not proof of the deployed registry image contents**. Mutable tags,
  unversioned package installs, and unchecked downloads are not reproducible pins.
- Inspected all referenced Dockerfiles that exist, plus Python/Python310/pacman_python,
  Haskell8 and C# parents. `dyalog` is the one missing image recipe. Base supplies rolling
  Arch `base-devel`; its recipe does not explicitly install Guile despite the runner.
- Fetched and inspected the exact pinned TryItOnline/brainfuck source archive and slashes
  archive. All eight brainfuck-family commands are Bash-to-C generators, **not eight
  native interpreter binaries**. `slashes` is a Perl script. Downloaded the exact recipe
  URL for rpaheui and ran `file`: it is a dynamically linked x86-64 Linux ELF, **not a
  Python script**. These checks are stronger than language-name inference.
- For yq, current upstream `kislyuk/yq/yq/__init__.py` was inspected and contains
  `subprocess.Popen` launching jq. This corroborates the bridge requirement, but the Arch
  package version installed by the unpinned recipe was not established.
- Existing `frontend/public/wasm/pyodide-0.27.7.js` and
  `frontend/scripts/stage-wasm.py` build a shared Python worker and pinned, opt-in native
  profiles. The browser smoke suite checks the entries in the generated registry for each
  build. The candidate rows below describe source and porting constraints, not test status. Other upstream browser distributions were
  not exhaustively surveyed; absence of one in these Linux recipes is not proof none exists.

## Reuse model: artifacts versus ports

1. **Shared host + original source**: Python packages, Ruby/Perl scripts, JavaScript sources,
   JVM JARs, BEAM bytecode. Bundle their exact sources/artifacts on one versioned host;
   still audit dependencies and CLI behavior. A JAR is reusable only when the chosen JVM
   supports its bytecode, standard library and host APIs. Java source-file mode, Kotlin and
   Scala additionally need compilers; merely loading JARs is insufficient.
2. **Exact upstream browser artifact**: only claim this after recording upstream version,
   URL, checksum, license and tested host interface. The observed Pyodide 0.27.7 staging
   uses upstream Wasm assets; it is **not the source image’s CPython 3.13.0 build**.
   Do not relabel an upstream alternative as the original GCC, Node, HotSpot or Dyalog.
3. **Source port/rebuild**: compile an interpreter or compiler to browser Wasm, replace
   unsupported OS APIs, record patches, and test. Linux ELF/JIT images and linux-x64
   self-contained .NET executables do not become Wasm by unpacking them.
4. **Semantic reimplementation**: for compact esolangs this may be economical, but is a
   different implementation. Label it, preserve source provenance and differential-test
   byte/EOF/overflow/regex/random behavior against the original before enabling it.

Python sharing is worthwhile for 13 catalog IDs (12 dependent languages plus Python),
with Vyxal explicitly on a different CPython version. Python2 is separate. Whython is
patched CPython; Exceptionally depends on that patch. yq is Python **plus a jq process**.
Neither the latter three categories nor rpaheui belong in a “just run Python scripts” tier.

## Common Linux runner contract to replace

Every runner uses `/bin/sh`; almost all invoke `/ATO/yargs`, which performs `openat`,
reads NUL-delimited options/arguments and `execvp`s a program. Browser dispatch should
construct argv directly, preserving **ordering, empty strings, byte input and the distinction
between options and program arguments**, rather than trying to run these wrappers as-is.

Preserve `/ATO/code`, `/ATO/input`, writable `/ATO/context`, bundled `/opt` files and the
explicit working directory per runner in a fresh virtual filesystem per run. Symlinks,
`cp`/`mv`, temporary directories, HOME/cache variables and file-based input are observable.
Code transforms include the Dyalog/ngn-k trailing newline, Bracmat shell substitution,
Flax option rewriting, and TeX input+code concatenation. Compiler diagnostics often go to
stderr; keep both streams, exact byte boundaries, exit status, output caps and cancellation.
Most compiler wrappers do not enable shell `set -e`: compilation failure does not itself
short-circuit the final launch; the final command determines shell status. Preserve or
explicitly document changes to that behavior.
Some runners intentionally ignore options/arguments (e.g. Knight, Whitespace, Jelly options).

Native compiler runners launch an ELF via `/ATO/exe` (or another generated executable).
Wasm has no general `fork/exec` Linux process model: a browser-hosted compiler, target
backend, sysroot/linker and program loader must all be addressed. Interpreter programs may
also invoke subprocesses even if the outer wrapper looks simple. OS subprocesses, sockets,
TTYs/signals, `/dev/urandom`, dynamic native modules, architecture-specific instructions,
threading and JITs require explicit bridges or declared unsupported capabilities. A Worker
isolation/termination boundary is necessary; a language VM is not a security sandbox.

## Staging priorities

- **P0**: common Worker/VFS/byte-stdio/argv/limits contract, reproducible artifact locking,
  version/implementation disclosure and differential test harness. No arbitrary user package
  downloads at execution time. Check redistribution licenses of interpreters and dependencies.
- **P1**: grow the shared Python cohort after dependency audits; adapt the two JS esolangs
  (not full Node) to browser APIs. For Python, account for regex/Brotli/scientific extension
  wheels and source-version differences. No “all Python packages supported” assertion.
- **P2**: compact native interpreter source ports, Goal's Go-built interpreter, Ruby cohort,
  and source-preserving brainfuck-family generator strategy. Batch by host, not language ID.
- **P3**: larger shared hosts (JVM, .NET, Perl, Haskell-built interpreters) and compound yq.
  Inventory class/native/extension dependencies before promising execution.
- **P4**: browser-hosted compiler pipelines, shells/full host APIs, JIT/native images,
  BEAM, patched/old Python and OS-specific bootstrap stacks. Missing proprietary sources
  remain **blocked**, not merely scheduled work.

Priorities are maintenance recommendations, not estimates of upstream support. Per-ID overrides
raise priority numbers for large runtime ports within a shared family. “Native
interpreter” below groups runtime-port ownership, not a claim all its members are C or
have equal difficulty (Julia, Raku, SBCL and OCaml need substantially deeper runtime work).

## Family ownership

| Family | IDs | Candidate route / main gate |
| --- | ---: | --- |
| python3 | 13 | **P1** — Package exact source on browser CPython; audit imports, entry point and stdio. Native extension wheels need Wasm builds; do not assume pip works. |
| python2 | 1 | **P4** — Requires Python 2.7 semantics, not Python 3 rewriting; no browser artifact established here. |
| patched-python | 2 | **P4** — Whython modifies CPython itself; cannot run unchanged atop stock Python. Cross-build patched interpreter and audit exception behavior. |
| ruby | 4 | **P2** — Cross-build/reuse versioned Ruby Wasm, bundle source, replace CLI entry point; native gems and process APIs need audit. |
| perl | 2 | **P3** — Port Perl runtime and bundle scripts; preserve regex, byte strings and process/filesystem behavior. |
| jvm | 7 | **P3** — Use a browser JVM with class-library and classfile-version evidence. JAR reuse is distinct from porting Linux HotSpot; dynamic compilation is a separate capability. |
| javascript | 3 | **P1** — Reuse JS source, not native Node binary. Shim audited fs/process/readline APIs; isolate execution in disposable Worker. |
| deno | 1 | **P4** — JS/TS syntax alone is insufficient: preserve Deno APIs, TS pipeline, permissions and modules or explicitly label replacement semantics. |
| beam | 3 | **P4** — Port BEAM/OTP and required libraries, then load bytecode/escripts; NIFs, ports, schedulers and process I/O require audit. |
| dotnet | 3 | **P3** — Rebuild for browser .NET; native linux-x64 publish outputs are not browser assemblies. Audit reflection, globalization and host APIs. |
| haskell-runtime | 5 | **P3** — Compile interpreter itself with a compatible GHC Wasm backend and package dependencies; runtime compiler/subprocess calls require separate handling. |
| native-interpreter | 23 | **P2** — Build interpreter to Wasm with virtual filesystem and byte stdio; platform APIs, optional libraries and architecture assumptions remain unverified. |
| native-shell | 2 | **P4** — Shell/process/utility semantics require a process compatibility layer or scoped emulation; compiling one binary is insufficient. |
| c-toolchain | 9 | **P4** — Need browser-hosted compiler, target libraries/sysroot/linker and Wasm program execution; compiling the compiler host is separate from target support. GCC/clang identity must not be silently substituted. |
| native-toolchain | 9 | **P4** — Port compiler host, library cache and linker, then run generated Wasm; runtime code generation/process launching is not directly available. |
| curry | 2 | **P4** — runcurry composes Curry and native backend/compiler tooling; requires backend and shell orchestration ports, not a single interpreter archive. |
| shell-c-transpiler | 8 | **P2** — Original Bash scripts emit C and invoke cc/native executable. Port generator plus browser C toolchain, or explicitly label a semantic reimplementation and differential-test it. |
| rpython | 1 | **P4** — Recipe fetches Linux ELF, not a Python script. Rebuild/port RPython interpreter or identify a source-interpreter mode; neither demonstrated. |
| native-image | 3 | **P4** — Recipe installs platform-specific native image/binary; needs source/bootstrap/image and host API port, not extraction into browser filesystem. |
| missing-proprietary | 1 | **blocked** — No image recipe in inspected repository; obtain licensed redistributable source/artifact and browser support evidence before planning a build. |
| python-jq | 1 | **P3** — yq package is installed alongside native jq; audit subprocess interface and port jq or provide an equivalent bridge, not Python alone. |
| elm-node | 1 | **P4** — elm-line combines native Elm compiler and Node host; generated JS is not a browser-hosted source compiler. |
| tex-toolchain | 1 | **P4** — Needs TeX formats/fonts/trees and tex4ht DVI-to-HTML stage, plus faithful file/output pipeline. |
| go-runtime | 1 | **P2** — Build the interpreter command with a browser-compatible Go target and replace file/stdio bindings; do not confuse this with hosting the Go compiler. |

## Per-ID inventory

All rows are **candidates** (or explicitly blocked), not browser compatibility claims.
“Source pin” is the inspected image recipe default. `rolling/unpinned` means no complete
version lock. Each row has a runner and exact recipe reference, so shared images do not
hide different invocation semantics. Shared-host route/gates are in the family table above.

| Catalog ID / runner | Family | Priority / state | Image recipe / source pin | Specific evidence and blockers |
| --- | --- | --- | --- | --- |
| [`05ab1e`](../runners/05ab1e) | beam | P4 candidate | [05ab1e](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/05ab1e/Dockerfile) — `OSABIE_REV=1d532f3aad3af265691c9c1bc601c246bfa2944e` | Elixir escript built by mix, inheriting OTP; not Python. |
| [`alphuck`](../runners/alphuck) | shell-c-transpiler | P2 candidate | [tio_brainfuck](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tio_brainfuck/Dockerfile) — `BRAINFUCK_REV=9ef9a92460bae60188ce45a0ac64c8fb8d0898f8` | Bash tr preprocessing calls sibling brainfuck generator. |
| [`aheui_rpaheui`](../runners/aheui_rpaheui) | rpython | P4 candidate | [rpaheui](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/rpaheui/Dockerfile) — `rolling/unpinned` | Downloaded pinned rpaheui is x86-64 dynamically linked Linux ELF (file checked). |
| [`apl_dzaima`](../runners/apl_dzaima) | jvm | P3 candidate | [dzaima_apl](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/dzaima_apl/Dockerfile) — `APL_REV=5eb0a4205e27afa6122096a25008474eec562dc0` | Build produces APL.jar; wrapper invokes java -jar with -c and -f. |
| [`awk`](../runners/awk) | native-interpreter | P2 candidate | [base](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/base/Dockerfile) — `rolling/unpinned` | Base Arch awk executable/provider/version not pinned; GNU versus other AWK semantics need resolution. |
| [`backhand`](../runners/backhand) | python3 | P1 candidate | [backhand](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/backhand/Dockerfile) — `BACKHAND_REV=8703a6d384005e18b0b87fd1360c241b9326ae07` | Explicit python3 Backhand_Interpreter.py; imports not transitively audited. |
| [`bash`](../runners/bash) | native-shell | P4 candidate | [base](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/base/Dockerfile) — `rolling/unpinned` | Programs can invoke arbitrary Linux utilities; no browser process model equivalent assumed. |
| [`bc`](../runners/bc) | native-interpreter | P2 candidate | [bc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/bc/Dockerfile) — `rolling/unpinned` | bc and dc share one package/image; preserve independent CLI modes. |
| [`bqn`](../runners/bqn) | native-interpreter | P3 candidate | [cbqn](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/cbqn/Dockerfile) — `BQN_REV=76141f6fe642f87364be1c61894d60c5d22ca0bf` | CBQN native make build; audit architecture optimizations and runtime allocation. |
| [`bracmat`](../runners/bracmat) | native-interpreter | P2 candidate | [bracmat](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/bracmat/Dockerfile) — `BRACMAT_REV=f151843735bf5cb60ef056c0023110329845d8f1` | Five C source files compiled with gcc; wrapper passes code as one shell-substituted argv string, stripping trailing newlines. |
| [`brainbool`](../runners/brainbool) | shell-c-transpiler | P2 candidate | [tio_brainfuck](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tio_brainfuck/Dockerfile) — `BRAINFUCK_REV=9ef9a92460bae60188ce45a0ac64c8fb8d0898f8` | Bash getopt -b/-B; generated C packs/unpacks bits; test partial-byte output and EOF. |
| [`brainflak`](../runners/brainflak) | ruby | P2 candidate | [brain-flak](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/brain-flak/Dockerfile) — `BRAINFLAK_REV=9665dec1bd07aadbfd5889ff742d5bec6d19d031` | Ruby script reads input through -f /ATO/input rather than stdin. |
| [`brainfuck`](../runners/brainfuck) | shell-c-transpiler | P2 candidate | [tio_brainfuck](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tio_brainfuck/Dockerfile) — `BRAINFUCK_REV=9ef9a92460bae60188ce45a0ac64c8fb8d0898f8` | Bash generates C; 65,536 wrapping uint8 cells and uint16 pointer; getchar EOF maps to zero. |
| [`brainlove`](../runners/brainlove) | shell-c-transpiler | P2 candidate | [tio_brainfuck](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tio_brainfuck/Dockerfile) — `BRAINFUCK_REV=9ef9a92460bae60188ce45a0ac64c8fb8d0898f8` | Generated C has storage byte and alternate loops; preserve break semantics. |
| [`c_gcc`](../runners/c_gcc) | c-toolchain | P4 candidate | [base](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/base/Dockerfile) — `rolling/unpinned` | gcc from rolling base-devel; symlink .c then compile and execute. |
| [`chapel`](../runners/chapel) | native-toolchain | P4 candidate | [chapel](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/chapel/Dockerfile) — `CHAPEL_VERSION=2.8.0` | Source-image recipe is 2.8.0, unlike catalog display 1.28.0; CHPL_LLVM=none still requires native compiler/runtime. |
| [`charcoal`](../runners/charcoal) | python3 | P1 candidate | [charcoal](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/charcoal/Dockerfile) — `CHARCOAL_REV=9d13b5f1c2fed1c9854b403094a53829456232d1` | Recipe installs regex and brotli (native extension candidates); --rawinputfile consumes input file. |
| [`clang`](../runners/clang) | c-toolchain | P4 candidate | [clang](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/clang/Dockerfile) — `rolling/unpinned` | Native clang/LLVM package; TMPDIR and .c symlink. |
| [`cognate`](../runners/cognate) | native-toolchain | P4 candidate | [cognate](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/cognate/Dockerfile) — `COGNATE_REV=7582199a03830dceb803c294686e09e3746cf814` | cognac toolchain needs clang/BlocksRuntime; recipe uses xxd during build; inspect installed compiler subprocess behavior. |
| [`cplusplus_gcc`](../runners/cplusplus_gcc) | c-toolchain | P4 candidate | [gcc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/gcc/Dockerfile) — `rolling/unpinned` | g++ plus Boost in gcc image; compiled executable and C++ runtime required. |
| [`crystal`](../runners/crystal) | native-toolchain | P4 candidate | [crystal](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/crystal/Dockerfile) — `rolling/unpinned` | crystal run compiles then runs; gmp and libyaml dependencies. |
| [`curry_kics2`](../runners/curry_kics2) | curry | P4 candidate | [curry_kics2](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/curry_kics2/Dockerfile) — `rolling/unpinned` | 3.4.0 x86_64-linux archive; Haskell stack and cypm/runcurry. |
| [`curry_pakcs`](../runners/curry_pakcs) | curry | P4 candidate | [curry_pakcs](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/curry_pakcs/Dockerfile) — `PAKCS_VERSION=3.6.0` | 3.6.0 amd64-Linux archive; SWI Prolog backend, cypm/runcurry; wrapper deliberately does not chdir context. |
| [`dc`](../runners/dc) | native-interpreter | P2 candidate | [bc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/bc/Dockerfile) — `rolling/unpinned` | Stack calculator from bc image; do not replace with bc frontend. |
| [`deno`](../runners/deno) | deno | P4 candidate | [deno](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/deno/Dockerfile) — `rolling/unpinned` | DENO_DIR is writable; run -A grants Linux runtime permissions not equivalent to browser sandbox. |
| [`dirac`](../runners/dirac) | native-interpreter | P2 candidate | [dirac](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/dirac/Dockerfile) — `DIRAC_REV=c1a2b9c42f2dba5c685da0769093e08fc27878f2` | Single dirac.c gcc build is a compact source-port candidate, not confirmed portable. |
| [`dyalog_apl`](../runners/dyalog_apl) | missing-proprietary | blocked | `dyalog` — **recipe missing** | dyalogscript appends newline to code before invocation; recipe absent. |
| [`elixir`](../runners/elixir) | beam | P4 candidate | [elixir](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/elixir/Dockerfile) — `rolling/unpinned` | Arch Elixir on erlang-headless; compiler/evaluator requires OTP support. |
| [`elm`](../runners/elm) | elm-node | P4 candidate | [elm](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/elm/Dockerfile) — `ELM_VERSION=0.19.1` | Elm 0.19.1 Linux binary; unpinned global elm-line; recipe warms package cache by executing dummy program. |
| [`erlang`](../runners/erlang) | beam | P4 candidate | [erlang](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/erlang/Dockerfile) — `rolling/unpinned` | escript entry point; ERL_MAX_PORTS=1024 inherited from image. |
| [`exceptionally`](../runners/exceptionally) | patched-python | P4 candidate | [exceptionally](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/exceptionally/Dockerfile) — `EXCEPTIONALLY_REV=cee69c6fa739d5f6606172f312fabb20ff73ad3d` | Runs .why source with Whython python; vanilla CPython is not evidence of compatibility. |
| [`extended_brainfuck_type_I`](../runners/extended_brainfuck_type_I) | shell-c-transpiler | P2 candidate | [tio_brainfuck](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tio_brainfuck/Dockerfile) — `BRAINFUCK_REV=9ef9a92460bae60188ce45a0ac64c8fb8d0898f8` | Generated C storage/bitwise operations and @ early return; unsigned 8-bit behavior matters. |
| [`factor`](../runners/factor) | native-image | P4 candidate | [factor](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/factor/Dockerfile) — `FACTOR_VERSION=0.100` | 0.100 linux-x86-64 native VM/image distribution, not Unix coreutils factor. |
| [`flax`](../runners/flax) | python3 | P1 candidate | [flax](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/flax/Dockerfile) — `FLAX_REV=3823d7e7728977b8b65606fe7411d2bdf8024080` | python -m flax; wrapper prepends literal f to options with special empty-options NUL behavior. |
| [`flip`](../runners/flip) | python3 | P1 candidate | [flip](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/flip/Dockerfile) — `rolling/unpinned` | Pinned flip1.2.3 archive; explicit python flip.py invocation. |
| [`funky2`](../runners/funky2) | dotnet | P3 candidate | [funky2](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/funky2/Dockerfile) — `rolling/unpinned` | dotnet 6.0.100 build publishes self-contained linux-x64 Funky2 executable. |
| [`gdc`](../runners/gdc) | c-toolchain | P4 candidate | [gcc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/gcc/Dockerfile) — `rolling/unpinned` | GCC D frontend and D runtime need their own target support. |
| [`gfortran`](../runners/gfortran) | c-toolchain | P4 candidate | [gcc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/gcc/Dockerfile) — `rolling/unpinned` | GCC Fortran frontend/libgfortran, not covered by C alone. |
| [`gnat`](../runners/gnat) | c-toolchain | P4 candidate | [gcc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/gcc/Dockerfile) — `rolling/unpinned` | gnatmake compiles main.adb; Ada runtime and tool orchestration. |
| [`go`](../runners/go) | native-toolchain | P4 candidate | [go](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/go/Dockerfile) — `rolling/unpinned` | go run with copied go.mod/go.sum; unpinned golang.org/x/exp, GOCACHE and native compiler process. |
| [`go_gcc`](../runners/go_gcc) | c-toolchain | P4 candidate | [gcc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/gcc/Dockerfile) — `rolling/unpinned` | gccgo frontend/runtime, distinct from official Go compiler. |
| [`goal`](../runners/goal) | go-runtime | P2 candidate | [goal](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/goal/Dockerfile) — `GOAL_REV=v1.0.0` | Go source built with go build ./cmd/goal at v1.0.0. |
| [`guile`](../runners/guile) | native-interpreter | P2 candidate | [base](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/base/Dockerfile) — `rolling/unpinned` | Base image wrapper calls guile but base recipe does not explicitly install it; source recipe dependency unresolved. |
| [`haskell`](../runners/haskell) | native-toolchain | P4 candidate | [haskell](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/haskell/Dockerfile) — `HGL_REV=702406d06b681ab6930245b4e2b5f75ee43dd389` | GHC 9.4 plus large cabal environment and golfing library; includes unix/process/GHC API packages. |
| [`hops`](../runners/hops) | haskell-runtime | P3 candidate | [hops](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/hops/Dockerfile) — `HOPS_REV=fa5c0c731d586a50b86d2b0c08350d53769295e9` | Cabal-built Haskell interpreter; source patch without_doc.patch and writable HOME are required evidence. |
| [`husk`](../runners/husk) | haskell-runtime | P3 candidate | [husk](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/husk/Dockerfile) — `HUSK_REV=03b3cf96e93824075cc70cef4bb3fd7242bd2ad0` | GHC 8-built interpreter with full source copied to working directory; runtime compilation needs inspection. |
| [`j`](../runners/j) | native-image | P4 candidate | [j_but_longer](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/j_but_longer/Dockerfile) — `J_VERSION=9.6` | J 9.6 Linux distribution plus setup addon script; GLIBC_TUNABLES execstack setting is native-specific. |
| [`j_uby`](../runners/j_uby) | ruby | P2 candidate | [j_uby](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/j_uby/Dockerfile) — `J_UBY_REV=d95e2d0786ee639a7cf63f48a1404d657c56fbcd` | Ruby source required through -r func.rb before user script. |
| [`java`](../runners/java) | jvm | P3 candidate | [java](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/java/Dockerfile) — `JAVA_URL=https://github.com/adoptium/temurin18-binaries/releases/download/jdk-18.0.1%2B10/OpenJDK18U-jdk_x64_linux_hotspot_18.0.1_10.tar.gz` | Temurin HotSpot JDK 18.0.1+10; wrapper uses source-file java code.java, requiring compiler support, not only a JVM. |
| [`jelly`](../runners/jelly) | python3 | P1 candidate | [jelly](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/jelly/Dockerfile) — `JELLY_REV=70c9fd93ab009c05dc396f8cc091f72b212fb188` | Python package pinned source; wrapper ignores options and passes literal fun plus program arguments. |
| [`jq`](../runners/jq) | native-interpreter | P2 candidate | [jq](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/jq/Dockerfile) — `rolling/unpinned` | Native jq from rolling Arch packages; regex/lib dependencies need port audit. |
| [`julia`](../runners/julia) | native-interpreter | P4 candidate | [julia](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/julia/Dockerfile) — `rolling/unpinned` | Native Julia package/JIT; no browser compiler/runtime artifact established. |
| [`kamilalisp`](../runners/kamilalisp) | jvm | P3 candidate | [kamilalisp](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/kamilalisp/Dockerfile) — `KAMILALISP_VER=0.3.0.1` | 0.3.0.1 upstream JAR; exact JVM/native dependencies and classfile requirements not inspected. |
| [`k_ktye`](../runners/k_ktye) | native-interpreter | P2 candidate | [ktye_k](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/ktye_k/Dockerfile) — `rolling/unpinned` | Unpinned latest k.c artifact; source compiles with -lm; freeze source checksum first. |
| [`k_ngn`](../runners/k_ngn) | native-interpreter | P2 candidate | [ngn_k](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/ngn_k/Dockerfile) — `K_REV=a1dac7940934fd23d403b462d6f0ee09853d55a4` | Recipe rewrites march=native to march=znver1; remove x86 assumptions; wrapper appends newline in new .k file. |
| [`k_ok`](../runners/k_ok) | javascript | P1 candidate | [ok](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/ok/Dockerfile) — `OK_REV=97956bf6f2ea795178cd19bd7ae80ebe3a4111de` | Node repl.js, writable HOME; audit fs/readline/process rather than assuming plain browser JS. |
| [`knight`](../runners/knight) | javascript | P1 candidate | [knight](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/knight/Dockerfile) — `KNIGHT_VERSION=199c203aa8e4b7917db5a8ca560ad11bda4586f5` | Node bin/knight.js; wrapper ignores both options and program arguments. |
| [`kotlin`](../runners/kotlin) | jvm | P3 candidate | [kotlin](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/kotlin/Dockerfile) — `rolling/unpinned` | Kotlin .kts scripting plus JVM/compiler libraries; package assumes installed Java environment 17 over JDK18 image. |
| [`koka`](../runners/koka) | native-toolchain | P4 candidate | [koka](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/koka/Dockerfile) — `KOKA_VERSION=2.4.2` | 2.4.2 linux-x64 compiler archive; emits/chmods native executable. |
| [`labyrinth`](../runners/labyrinth) | ruby | P2 candidate | [labyrinth](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/labyrinth/Dockerfile) — `LABYRINTH_REV=d3cc04f398594549c1c85c8116ef146d461a5b6f` | Ruby interpreter.rb; preserve bytes and input loop behavior. |
| [`lolcode`](../runners/lolcode) | native-interpreter | P2 candidate | [lolcode](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/lolcode/Dockerfile) — `LOLCODE_VERSION=0.11.2` | lci v0.11.2 source/CMake build is source-port candidate. |
| [`lua`](../runners/lua) | native-interpreter | P2 candidate | [lua](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/lua/Dockerfile) — `rolling/unpinned` | Arch Lua plus lua-filesystem; preserve lua -- separator and filesystem module availability. |
| [`minigolf`](../runners/minigolf) | python3 | P1 candidate | [minigolf](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/minigolf/Dockerfile) — `rolling/unpinned` | Python tag0.6; wrapper forwards options, not program arguments. |
| [`neko`](../runners/neko) | native-interpreter | P2 candidate | [neko](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/neko/Dockerfile) — `rolling/unpinned` | nekoc compilation followed by neko VM; both compiler and bytecode loader needed. |
| [`nekomata`](../runners/nekomata) | haskell-runtime | P3 candidate | [nekomata](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/nekomata/Dockerfile) — `NEKOMATA_VERSION=0.8.0.0` | Cabal interpreter 0.8.0.0; wrapper fixed -s -u flags. |
| [`nibbles`](../runners/nibbles) | haskell-runtime | P3 candidate | [nibbles](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/nibbles/Dockerfile) — `NIBBLES_VERSION=1.01` | GHC8 build explicitly links package ghc; copies source tree at run time, so inspect runtime compiler dependency. |
| [`nim`](../runners/nim) | native-toolchain | P4 candidate | [nim](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/nim/Dockerfile) — `NIM_VERSION=2.2.6` | 2.2.6 linux_x64 compiler; nim r and writable nimcache imply compiler/backend pipeline. |
| [`node`](../runners/node) | javascript | P1 candidate | [node](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/node/Dockerfile) — `NODE_VERSION=v18.8.0` | v18.8.0 native Node CLI; browser JS is a different host, especially fs/modules/child_process. |
| [`objective_c_gcc`](../runners/objective_c_gcc) | c-toolchain | P4 candidate | [gcc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/gcc/Dockerfile) — `rolling/unpinned` | GCC .m compilation; Objective-C runtime and target linking required. |
| [`objective_cplusplus_gcc`](../runners/objective_cplusplus_gcc) | c-toolchain | P4 candidate | [gcc](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/gcc/Dockerfile) — `rolling/unpinned` | gcc invoked on .mm, with Objective-C++/C++ runtime requirements; preserve actual driver selection. |
| [`ocaml`](../runners/ocaml) | native-interpreter | P3 candidate | [ocaml](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/ocaml/Dockerfile) — `rolling/unpinned` | ocaml interpreter/toplevel, not just generated JS via another compiler. |
| [`ooocode`](../runners/ooocode) | shell-c-transpiler | P2 candidate | [tio_brainfuck](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tio_brainfuck/Dockerfile) — `BRAINFUCK_REV=9ef9a92460bae60188ce45a0ac64c8fb8d0898f8` | Bash tr filters letters then case-decodes triples into C; locale LC_ALL=C. |
| [`pari_gp`](../runners/pari_gp) | native-interpreter | P3 candidate | [pari_gp](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/pari_gp/Dockerfile) — `PARIGP_VERSION=2.17.0` | PARI 2.17.0 Configure --mt=pthread; pthread/thread availability and integer backend need review. |
| [`perl`](../runners/perl) | perl | P3 candidate | [perl](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/perl/Dockerfile) — `rolling/unpinned` | Rolling Perl package; user programs may invoke system/process APIs. |
| [`php`](../runners/php) | native-interpreter | P2 candidate | [php](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/php/Dockerfile) — `rolling/unpinned` | Rolling PHP CLI; extension set and CLI flags must be specified. |
| [`picat`](../runners/picat) | native-image | P4 candidate | [picat](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/picat/Dockerfile) — `PICAT_VERSION=368` | 368 linux64 archive; wrapper moves code to code.pi. |
| [`pip`](../runners/pip) | python3 | P1 candidate | [pip](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/pip/Dockerfile) — `PIP_VERSION=v1.3.0` | piplang is Python pip.py symlink, not Python packaging tool pip. |
| [`powershell`](../runners/powershell) | dotnet | P3 candidate | [powershell](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/powershell/Dockerfile) — `POWERSHELL_VERSION=7.4.6` | 7.4.6 Linux x64 package; cmdlets/filesystem/.NET runtime and subprocess semantics. |
| [`prolog_swi`](../runners/prolog_swi) | native-interpreter | P3 candidate | [swi_prolog](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/swi_prolog/Dockerfile) — `rolling/unpinned` | SWI Prolog package; exact wrapper argv order is -q -f OPTIONS ARGUMENTS /ATO/code despite .pl symlink. |
| [`pyth`](../runners/pyth) | python3 | P1 candidate | [pyth](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/pyth/Dockerfile) — `PYTH_REV=bb7c848818caa96932a058ac047ef3b98f3527bf` | ATO fork pinned; wrapper orders options and program arguments before code path. |
| [`python`](../runners/python) | python3 | P1 candidate | [python_with_common_libraries](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/python_with_common_libraries/Dockerfile) — `rolling/unpinned` | Image CPython 3.13.0 plus numpy/sympy/scipy/Pillow/chess/regex; existing Pyodide is a different CPython build/version. |
| [`python2`](../runners/python2) | python2 | P4 candidate | [python2](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/python2/Dockerfile) — `PYTHON_VERSION=2.7.18` | 2.7.18 source build; Python 3 shared runtime cannot silently replace it. |
| [`quipu`](../runners/quipu) | jvm | P3 candidate | [quipu](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/quipu/Dockerfile) — `QUIPU_VERSION=0.1.0` | 0.1.0 assembly JAR can be bundled unchanged only if JVM/class library compatibility is demonstrated. |
| [`r`](../runners/r) | native-interpreter | P3 candidate | [r_but_longer](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/r_but_longer/Dockerfile) — `rolling/unpinned` | Rolling Rscript; source image name r_but_longer inherits Perl; extensions may need native ports. |
| [`raku`](../runners/raku) | native-interpreter | P4 candidate | [raku](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/raku/Dockerfile) — `RAKU_VERSION=2023.12-01` | Rakudo MoarVM 2023.12-01 linux-x86_64-gcc distribution; port VM/backend or disclose backend change. |
| [`random_brainfuck`](../runners/random_brainfuck) | shell-c-transpiler | P2 candidate | [tio_brainfuck](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tio_brainfuck/Dockerfile) — `BRAINFUCK_REV=9ef9a92460bae60188ce45a0ac64c8fb8d0898f8` | Generated C opens /dev/urandom; browser crypto entropy bridge must replace device and preserve failure semantics. |
| [`regenerate`](../runners/regenerate) | python3 | P1 candidate | [regenerate](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/regenerate/Dockerfile) — `REGENERATE_REV=e5f43976c1aa8a1289119bfa00e7ff244c33dc1c` | Single pinned Python script; dependency/regex semantics still need audit. |
| [`retina`](../runners/retina) | dotnet | P3 candidate | [retina](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/retina/Dockerfile) — `RETINA_VERSION=v1.2.1` | v1.2.1 ATO fork; self-contained linux-x64 .NET output, invariant-globalization ENV. |
| [`ruby`](../runners/ruby) | ruby | P2 candidate | [ruby](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/ruby/Dockerfile) — `RUBY_VERSION=3.4.4` | 3.4.4 source build with libyaml; Wasm runtime version must be chosen explicitly. |
| [`rust`](../runners/rust) | native-toolchain | P4 candidate | [rust](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/rust/Dockerfile) — `rolling/unpinned` | Unpinned rustc beta toolchain, no cargo; native compiler run and generated executable. |
| [`sbcl`](../runners/sbcl) | native-interpreter | P4 candidate | [sbcl](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/sbcl/Dockerfile) — `SBCL_VERSION=2.2.8` | 2.2.8 x86-64-linux binary/image installer; native Lisp compiler/GC/OS integration. |
| [`scala2`](../runners/scala2) | jvm | P3 candidate | [scala2](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/scala2/Dockerfile) — `SCALA_VERSION=2.13.8` | 2.13.8 CLI scripting requires JVM plus Scala compiler and writable java.io.tmpdir. |
| [`scala3`](../runners/scala3) | jvm | P3 candidate | [scala3](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/scala3/Dockerfile) — `SCALA_VERSION=3.1.3` | 3.1.3 CLI scripting plus source .scala symlink; separate from Scala.js output compilation. |
| [`sed`](../runners/sed) | native-interpreter | P2 candidate | [base](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/base/Dockerfile) — `rolling/unpinned` | Base Arch sed; GNU extensions and file writes/process execution need explicit scope. |
| [`slashes`](../runners/slashes) | perl | P3 candidate | [slashes](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/slashes/Dockerfile) — `SLASHES_REV=c3c84c8d98f5dbefe7d1b690c728dac3e5db1131` | Pinned Perl-backed script distribution; wrapper executes script from /ATO and passes relative code. |
| [`tcl`](../runners/tcl) | native-interpreter | P2 candidate | [tcl](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tcl/Dockerfile) — `TCL_VERSION=9.0.2` | 9.0.2 source build; wrapper requires tclsh9.0 specifically. |
| [`tex`](../runners/tex) | tex-toolchain | P4 candidate | [texlive](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/texlive/Dockerfile) — `TEXLIVE_VERSION=2024; TEXLIVE_REPOSITORY=http://ftp.cvut.cz/tex-archive/systems/texlive/tlnet/` | TeX Live 2024 installer uses moving repository; concatenates input then code, executes tex then tex4ht, emits HTML, deletes files and returns tex4ht status. |
| [`thunno`](../runners/thunno) | python3 | P1 candidate | [thunno](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/thunno/Dockerfile) — `THUNNO_REV=1.2.1` | Python package thunno==1.2.1; source CLI orders code before options and arguments. |
| [`thunno2`](../runners/thunno2) | python3 | P1 candidate | [thunno2](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/thunno2/Dockerfile) — `THUNNO_REV=2.1.9` | Python package thunno2==2.1.9; not same package/version as thunno. |
| [`tinybf`](../runners/tinybf) | shell-c-transpiler | P2 candidate | [tio_brainfuck](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/tio_brainfuck/Dockerfile) — `BRAINFUCK_REV=9ef9a92460bae60188ce45a0ac64c8fb8d0898f8` | Bash tr plus GNU grep -Po tokenization generates C; preserve direction-toggle rules. |
| [`vyxal`](../runners/vyxal) | python3 | P1 candidate | [vyxal](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/vyxal/Dockerfile) — `VYXAL_REV=v2.21.2` | v2.21.2 explicitly inherits CPython 3.10.12 image, unlike other Python3 recipes. |
| [`whitespace`](../runners/whitespace) | haskell-runtime | P3 candidate | [whitespace](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/whitespace/Dockerfile) — `WSPACE_REV=5eb78c6afae9f5dd2d2012a1784f6483ec824135` | Pinned WSpace Haskell make build; wrapper ignores options and arguments. |
| [`whython`](../runners/whython) | patched-python | P4 candidate | [whython](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/whython/Dockerfile) — `WHYTHON_VERSION=3.10.0y2.1` | 3.10.0y2.1 patched CPython build, not a Python-level interpreter package. |
| [`yq`](../runners/yq) | python-jq | P3 candidate | [jq](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/jq/Dockerfile) — `rolling/unpinned` | Arch Python yq installed with jq; native jq subprocess dependency is a blocker for Python-only reuse. |
| [`zig`](../runners/zig) | native-toolchain | P4 candidate | [zig](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/zig/Dockerfile) — `rolling/unpinned` | Rolling zig compiler executes zig run, uses HOME cache; need browser compiler host plus target execution. |
| [`zsh`](../runners/zsh) | native-shell | P4 candidate | [zsh](https://github.com/attempt-this-online/languages/blob/b3fea0ed663060a3650e152d1d74ccce89f7e5c1/languages/zsh/Dockerfile) — `ZSH_VERSION=5.9` | 5.9 configured with terminal process-group and PCRE support; external commands/process model remain blockers. |

## Verification performed and next acceptance gates

Inventory checks (source/document validation only):

- Parsed `languages.json`: 106 unique IDs; every ID has an inspected runner.
- Classified every ID exactly once: 106 table rows, no missing/extra IDs.
- Resolved 87 distinct image references: 86 recipe files present, one absent (`dyalog`).
- Verified exact brainfuck-family scripts are Bash+C generators by reading all eight;
  verified `slashes` Perl shebang and rpaheui ELF header with `file`.
- No compiler build, browser execution or upstream runtime conformance suite was run for
  this inventory. Existing parent-owned runtime tests are intentionally not represented here.

Before promoting **any** candidate to supported:

1. Lock all archives/packages, transitive dependencies, patches and licenses; include host
   runtime version, build toolchain and source identity. Pin files even behind versioned URLs.
2. Run the catalog hello-world fixture where present, but also stdin byte/NUL/EOF behavior,
   Unicode, empty and reordered argv, options, exceptions/errors/nonzero exits, stderr,
   filesystem/context behavior and worker termination/time/output bounds.
3. Differential-test against the original image, especially esolang numeric widths,
   regex engines, random source, source encodings and golf-specific flags. Preserve version
   differences visibly rather than hiding them behind the existing language ID.
4. Audit subprocess/native-extension/host access paths using real interpreter source and
   dependency metadata, not just Docker inheritance; cross-compilation alone is not evidence
   the compiled artifact can execute code in a browser.
