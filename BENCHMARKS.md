# Measured performance

[Raw data](benchmarks/results.json) · Run node benchmarks/run.js from the project root. Synthetic braced cantilevers on a shared Linux x64 AMD EPYC 9V74 CPU, Node v24.24.0, single JavaScript thread. Each method and size runs in a fresh process. Four warmups precede 15 timed samples. No timing thresholds gate correctness.

| Bays | Free DOF | Sparse median ms | Dense median ms | Full median ms | Sparse / dense / full peak RSS KiB |
|---:|---:|---:|---:|---:|---:|
|5|60|1.531|0.513|0.871|53,448 / 47,688 / 55,624|
|15|180|3.263|3.838|2.783|72,704 / 51,528 / 68,360|
|40|480|8.750|35.832|9.534|95,092 / 80,964 / 117,192|

The first two timings start from identical assembled stiffness maps. Both include restriction, factorization and solution. The dense baseline uses JavaScript Cholesky without scaling. Full includes validation, assembly, sparse solve, recovery and flattening, excluding rendering and serialization. Separate processes have different JIT and scheduling behavior. Their medians cannot be subtracted to estimate assembly time. For example, the small full run happened to beat its isolated solve. Raw minimum and maximum values show substantial variation.

At 480 free coordinates the observed median ratio was 4.10 in favor of sparse elimination. Dense won at 60. Sparse maps used higher process peak RSS at every size. RSS includes the runtime, warmup allocations, retained baseline inputs and garbage collection. It does not isolate matrix memory. The largest dense versus sparse difference was 4.64e−11 m. The 40-bay case is a scaling stress test, not a physically qualified design. These observations do not predict other machines, orderings or optimized native libraries.

## 002 · Nine right-hand sides on one stiffness matrix

[Recorded run](benchmarks/transfer.json) on Linux x64, AMD EPYC 9V74, Node 24.24.0. Each method ran in a separate process with 10 warmups and 31 samples. Run node benchmarks/transfer.js.

| Method | Median ms | Peak process RSS KiB |
|---|---:|---:|
| Refactor for each of nine vectors | 3.2173 | 67,212 |
| One factor and nine substitutions | 1.0104 | 61,760 |
| Complete envelope including assembly and two replays | 3.4398 | 79,768 |

Both substitution comparisons start after assembly, include factorization and return identical displacement arrays. The observed median ratio was 3.18× for that batch. The full workflow includes additional computation and excludes UI. Process RSS includes runtime and GC. Timing ranges overlap. No guaranteed speedup or portable memory saving is implied.
