# Ktye CLI follow-up (private, 2026-12-05)

The exact release asset in [README.md](README.md) was tested unmodified. An explicit `.k` VFS alias alone still falls into the REPL after processing arguments (and hits the output cap until terminated). Appending the CLI's own bare `-e` avoids the REPL after file loading, returning 0, but **does not restore the ATO fixture's stdout**. The unchanged ``0:"Hello, World!"` fixture produced zero stdout/stderr bytes, even though a separate `-e '3+4'` control returned `7\n`.

A native control compiled the same SHA-256-verified `k.c` with `cc -O2 -fno-strict-aliasing -fwrapv -lm`. Both a `.k` file followed by bare `-e` and the fixture as the argument to `-e` produced zero bytes, while `-e '2+3'` printed `5\n`. The fixture mismatch is not fixed by changing the browser filesystem or EOF handling. Try a maintained version that demonstrably retains the historical stdout behavior, or ask upstream which revision the original runner should target; do not special-case the fixture.

Browser receipts: `chromium-ktye-suffix-probe.log` and `chromium-ktye-batch-probe.log` in the private ATO evidence directory. No browser registry or runner change. Permission for redistribution is still unverified.

## Historical exact-fixture search (2026-12-07)

The original catalog source is `` `0:"Hello, World!" `` (no final newline), and expected stdout is `Hello, World!\n`. The original runner invokes `k [options] /ATO/code [arguments]` from `/ATO/context`. The current ATO image recipe depends on the rolling GitHub `latest/k.c` asset, not a pinned revision. Native `cc k.c -lm` as in that recipe confirms the existing release's result: a positional extensionless file enters the REPL, `.k` plus bare `-e` exits 0 with no output, and `-e` with the exact source exits 0 with no output. `-e '2+3'` yields `5\n`. The alternate I/O spelling in this upstream revision uses dyadic `<`; executing the original with that spelling would change the program and was **not** accepted as a pass.

To find the version ATO actually used before the rolling release changed, read the public [ATO `ktye_k` Docker Hub tag inventory](https://hub.docker.com/r/attemptthisonline/ktye_k/tags). The runtime-producing top layer in the tested amd64 manifests preserved the fetched upstream `tmp/k.c` or `tmp/kg.go`. Downloaded only individual small layers with manifest and blob SHA verification; no base-image pull, no upstream binaries in the checkout, and no use of remote evaluation. Native source builds use `cc -O2 -fno-strict-aliasing -fwrapv k.c -lm`, or the unchanged stand-alone Go file with Go 1.24.4; stdout is bounded and wrapped in a short local deadline. These are provenance anchors for private reproducibility, not a distribution grant.

| ATO archive tag date | Upstream source SHA-256 | Untouched text as `.k` + bare `-e` or as `-e` expression |
| --- | --- | --- |
| 2022-06-15 | `acf0e43a672f830fecf55458cc8e63f8ff140f7cc6db1d05cc15b658c296ba01` (`kg.go`) | `Asn` trap, exit 2 |
| 2022-06-25 / 2022-07-16 | `0e4a4a24b892b42f1a37fa39ce93db232beccdf539a0a4a8d3182ff293fbff88` (`kg.go`, byte-identical) | `Asn` trap, exit 2 |
| 2022-09-02 | `df4bb92981c55170395c5d4bdc04695b6804fda0e52770b8c7996b8bdcf40b91` | no output, native signal 11 |
| 2022-10-29 | `fdbced25f6f2b90d3d2c4c3878a3a9f8f9a240b40c34ea89f809f87e564b2684` | no output, native signal 11 |
| 2022-12-03 | `68da8054bf2f3a4558529265d24039690c4a083fc6a9fe71b2e48be9931ba072` | no output, native signal 11 |
| 2023-01-07 | `2f1a6e8ff701eb062e7988a945c11e8bd2f13541f01702d1e3416ba9fe3e56e2` | no output, native signal 11 |
| 2023-06-24 | `2c3fb6001aab171525a8475c251b3919f45ce0fc688aec1b204ab960640eb549` | no output, native signal 11 |
| 2023-10-07 | `8bab97e02e1f090d73fcbba4ec638fc64524f0967055dd667839233ba11daa05` | no output, native signal 11 |
| 2023-12-17 | `a020523f87b62403e27f21af58f70f019c204747bb87f7d15cd28ae43bb4b515` | no output, native signal 11 |

All of these inputs return `5\n` for `-e '2+3'`. The upstream archive `_/i3/k.go` in `d1eaeff`, another historical generation from before the ATO archive samples, also trapped in `asn` with the exact text. Upstream `9173d33`’s reference documents `file.k` as executable, extensionless files as data assignments, and dyadic `<` as file output, consistent with the native controls. Neither historical issue is a browser/VFS bug. No stdout-producing upstream revision for the original fixture was found. Ask upstream or ATO maintainers which exact historical source implements this fixture before attempting any parser or host adaptation. Keep K out of the verified language count. `k_ktye.js` is only a negative diagnostic; the existing browser artifact was reused and rechecked in sandboxed Chromium, not published.
