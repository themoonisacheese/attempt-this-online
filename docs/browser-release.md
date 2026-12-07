# Publishing a browser release

Work from the [96-ID fixture checkpoint](browser-runtime-coverage.json). It is
not a distribution allowlist. Do not copy the historical export or use the
experimental switch as permission to publish. The 10 missing entries are outside
this release's scope. Use a clean checkout and build only the profiles under
review. Publish only to a static origin separate from authenticated services;
there is no server execution API. Treat the whole export as downloadable.

## Review one exact candidate

1. Record the app Git revision, Node/Python and toolchain pins, input hashes and
   enabled profiles. Build in a private workspace with `npm ci` and
   `NEXT_PUBLIC_LICENSE_INDEX=1 npm run build`. Use the intended base path, if
   any. Archive `lib/wasm-runtimes.generated.json` with the build receipt.
2. Review the complete asset tree, not just registry entries. Check grants for
   every shipped component, including linked libraries and files not referenced
   by any entry. Provide exact versioned app and runtime source, modifications,
   notices and working rebuild/relink materials where required. Build the public
   layout from reviewed leaves only. Do not let an inventory command approve
   its own input. The seven grant holds and separate JVM, Julia, GNU, WebR, SWI,
   Haskell and Raku gates are tracked in the upstream [permission question](https://github.com/attempt-this-online/attempt-this-online/issues/178)
   and the [corresponding-source audit](browser-runtime-source-compliance.md).
3. Prepare the version-specific `review.json` using this shape (illustrative, not
   a grant or an allowlist):

   ```json
   {
     "app": {"source": ["https://example.org/ato/v1/source.tar.gz"], "notices": ["notices/ATO.txt"]},
     "languages": {
       "python": {"source": ["https://example.org/python/exact/source.tar.gz"], "notices": ["notices/Python.txt"]}
     },
     "files": {}
   }
   ```

   Lists can include multiple source/notice links. Use source packages and
   direct versioned HTTPS links; any relative link must name a real export file.
   Publish the index and verify the completed release tree from the frontend:

   ```sh
   mkdir -p out/licenses
   python3 scripts/check-browser-release.py index out --review review.json > out/licenses/index.html
   python3 scripts/check-browser-release.py inventory out > candidate-inventory.json
   # Compare every leaf against the release inputs; approve the exact map as review.json's `files`.
   python3 scripts/check-browser-release.py verify out --review review.json \
     --registry lib/wasm-runtimes.generated.json
   ```

   The verifier checks the approved path+hash map, exact reviewed registry IDs,
   referential integrity of local links, and index content. It does **not** make
   a legal determination, prove external links provide complete source, or
   prove an arbitrary registry receipt was the one compiled into the app. Keep
   the receipt from that build and verify the editor on the intended host.
4. On loopback, `python3 scripts/serve-browser-preview.py out --base-path /ato`
   provides the expected JVM/BEAM isolation and Julia Worker-only CSP for
   a `/ato` export. The helper is deliberately not a production server.
   Set `ATO_TEST_URL` to its printed URL and run the
   exact enabled suite in sandboxed Chromium using the editor’s 60-second run
   budget. Test malformed input, diagnostics,
   byte intake/output, output bounds, Stop and fresh-run recovery. For threaded
   runtimes verify actual worker shutdown; for Julia test Worker CSP and memory.
   Inventory the deployed files again before making the host public. Serve
   source and notices with the binaries. Do not deploy a failed or partial tree.

The 87-ID historical checkpoint was 1.61 GB, above GitHub Pages’ published site
limit. JVM and BEAM require cross-origin isolation headers; Julia also needs its
Worker-specific CSP. Use a host that can preserve those rules as coverage grows.

## GNU release rehearsal

The five GNU C, C++, Objective-C, Objective-C++, and Fortran entries were
restaged using the branch's **external** `ATO_WASM_PREBUILT_ROOT` layout and
pinned offline source caches. All four stagers completed. Compared with
the prior browser-tested copies, all 32 checked runtime JS/Wasm/archive/header
assets were byte-identical. The Fortran `ATO_FORTRAN_SOURCE_CACHE` also produced
a 193,064,960-byte source rehearsal tar. This verified packaging, **not** a
clean compiler reconstruction or license clearance.

For the release, place one digest-addressed copy of the ten common source
inputs alongside the family-specific source/patch/notices and recipes. All
four source deliveries currently contain that same 189,510,789-byte set
(including the embedded copy in the Fortran source tar). Deduplication could
avoid about 569 MB without removing any distributed source obligation. Keep
per-profile runtime locks intact; JVM and other profiles are not covered by
this GNU receipt. Verify exact LLD, SDK and linked Emscripten inputs and run the
clean reconstruction/relink recipe before approving these leaves.
