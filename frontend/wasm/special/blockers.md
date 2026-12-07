# Special browser runtime release blockers

These IDs remain unregistered. The catalog names particular upstream runtimes, not only language syntax.

## `factor` — Factor 0.100

The [0.100 source release](https://codeload.github.com/factor/factor/tar.gz/refs/tags/0.100)
(SHA-256 `9548a0172b7e961eaf6c93a5267390d4059ec361b58be39cced846fa03786b3f`)
does not supply a Wasm execution backend. `vm/image.cpp::load_code_heap` loads
machine code from the image, and `vm/quotations.cpp` emits machine-code JIT
sequences even for ordinary quotations. The VM's CPU headers and native
trampolines do not cover Wasm. Compiling just its C++ VM cannot execute the
x86-64 image. A genuine port needs a Wasm-compatible code generation or
interpreter backend and corresponding bootstrap image, then call, stack,
GC, exception, FFI and virtual-file-I/O integration. The [0.102 official
release list](https://re.factorcode.org/2026/10/factor-0-102-now-available.html)
still does not publish a browser build. An x86 emulator or toy interpreter
would not be a source port of this runtime.

## `sbcl` — Steel Bank Common Lisp 2.2.8

The [2.2.8 source release](https://codeload.github.com/sbcl/sbcl/tar.gz/refs/tags/sbcl-2.2.8)
(SHA-256 `c8035a461205259775e25e244111567c69050998c2804799966c42e55fdf234d`)
has no Wasm backend in `src/compiler/` or runtime target in `make-config.sh`.
Even its interpreter modes depend on an already booted native SBCL core,
including compiled standard library code. A genuine port needs a target
backend, cross-bootstrap core, signal/stack/GC and code allocation adaptations,
plus evaluation and file/argv integration. ECL/WECL is an actual browser
Common Lisp alternative but not SBCL; choosing it would need a separate
implementation identity rather than changing the `sbcl` runner silently.

## `dyalog_apl` — Dyalog APL

The current [`dyalogscript` runner](../../../runners/dyalog_apl) appends a newline
to the input source file and invokes a proprietary native interpreter.
[Dyalog v21.0](https://dyalog.com/dyalog/dyalog-versions/210.htm) lists native
platforms but no browser artifact. The official [TryAPL](https://tryapl.org/)
website uses a Dyalog/Jarvis server; its [MIT application source](https://github.com/Dyalog/TryAPL)
does not grant rights over the interpreter. Dyalog's [licensing page](https://www.dyalog.com/prices-and-licences.htm)
requires appropriate distribution rights; the [published terms](https://www.dyalog.com/uploads/documents/Terms_and_Conditions_20240101.pdf)
also restrict adaptation without written permission, subject to applicable law.

Ask Dyalog for an actual browser build and written permission to publicly
redistribute the exact package as static assets, or a supported porting and
redistribution agreement. Check the supplied artifact's version, checksum,
license notices, local execution, script/argv/stdin semantics and Worker
isolation before enabling. Do not copy the Docker binary or send runs to TryAPL;
other APL dialects cannot stand in for the named implementation.
