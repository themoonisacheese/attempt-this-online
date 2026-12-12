# Extended browser profiles

The [coverage ledger](browser-runtime-coverage.json) counts exact catalog fixture
results across separate browser runs. It is not a registry, an assertion that
one clean build enables the full set, or permission to serve runtime files.

| Profile | Private browser evidence | Important limitations |
| --- | --- | --- |
| Scala 3 | Scala 3.8.3 on Scala.js 1.20.2: original catalog fixture and typed I/O, diagnostics, output cap, existing permalink, and finite editor Stop/recovery | JavaScript target, not Scala/JVM. Optional, locked inputs; no default/public registration. |
| Node, Deno, SBCL, Factor | Genuine runtimes in an ARM64 Linux guest under Unkernel; Factor uses Box64. Exact fixtures and separate tested byte I/O and diagnostics. | The privately tested Node release is archived. Guest ABI, Stop, source/notice and release checks are separate. |
| GNU D, GNAT, GCC Go | Debian Bookworm AArch64 GCC 11.3.0-12 inside the browser, original Bash and `yargs` launch; genuine fresh ARM64 executables and exact output. | Not the historical Arch/x86-64 image. The test images were independently sealed, not rebuilt by the frontend build. |
| Chapel | Original 2.8 source compiled and linked to fresh Wasm in Chromium, exact output and exit 0 in 20.824 s in the retained probe. | Do not enable this profile: active Stop did not quiesce the actual pthread group. The separate Linux candidate timed out. |

Dyalog has no local pass. Excluding Dyalog and unregistered Chapel gives the
**104-ID integration target**, not the number currently ready to ship. A
maintainer build is ready only when it stages those exact IDs from documented,
verified inputs in one clean checkout and passes cold fixtures against that
one export. In particular Kotlin still fails the 60 s combined check on the
previous JVM profile; its separate CheerpJ catalog pass is not an integrated
result. Previously separate Husk and J-uby builds also need integrated inputs.

## Combined Linux preview

All seven Linux guests above were staged together in one `/ato` Next export and
passed their unchanged catalog fixtures in Chromium at the 60-second limit.
The following uses the existing checksum-verified external caches; see the
[interpreter inputs](../frontend/wasm/unkernel/README.md) and
[GNU inputs](../frontend/wasm/unkernel-gcc/README.md) before building.

```sh
cd frontend
npm ci
ATO_WASM_PYTHON=0 ATO_WASM_NATIVE=0 ATO_WASM_EXPERIMENTAL=1 \
ATO_WASM_PORTS=unkernel,unkernel-gcc \
ATO_UNKERNEL_LOCAL_REVIEW=1 ATO_UNKERNEL_LANGUAGES=node,deno,sbcl,factor \
ATO_UNKERNEL_INPUTS=/path/to/verified/interpreter-inputs \
ATO_PRIVATE_UNKERNEL_GCC=1 ATO_UNKERNEL_GCC_INPUTS=/path/to/verified/gnu-inputs \
NEXT_PUBLIC_BASE_PATH=/ato npm run build
python3 scripts/serve-browser-preview.py out --base-path /ato
# In a separate terminal with ATO_TEST_URL and sandboxed Chromium configured:
node scripts/smoke-browser.mjs deno factor gdc gnat go_gcc node sbcl
```

This confirms the two profiles can coexist in one static build, not a
source-only reconstruction of the GNU guest image. The combined build remains
private: the source, notice and maintenance holds still apply.

For a public build, review the actual assets rather than enabling all profiles,
then follow the [release checklist](browser-release.md).
