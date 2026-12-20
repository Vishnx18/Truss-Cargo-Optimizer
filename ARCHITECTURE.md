# Architecture and interfaces

~~~mermaid
flowchart TD
  UI["Editor and example presets"] --> V["Validate SI input"]
  CLI["Node CLI"] --> V
  V --> K["Assemble sparse stiffness and loads"]
  K --> A["Restrict and equilibrate"]
  A --> L["Sparse LDLᵀ"]
  L --> R["Recover reactions, stress and energy"]
  R --> D["Orthographic canvas"]
  R --> E["JSON and CSV"]
  E --> T["Compare with independent SciPy run"]
  V --> B["Independent dense compatibility matrix"]
  B --> T
~~~

The pure solver has no DOM, network, storage or dependency imports. Node and the browser run the same source. A small deterministic build combines modules into one HTML file. This avoids a server dependency when reviewing a project offline. The build expects named exports and single-line imports. Changing that convention requires updating the bundler and running its integration test.

- src/models.js creates reproducible synthetic inputs. The bridge function creates a four-chord cantilever with braced faces.
- src/solver.js separates validation, rank-one assembly, factorization, result recovery and serialization. A fresh factorization on each solve simplifies state handling but wastes work for repeated load cases.
- src/app.js commits a new model only after a successful solve. Invalid edits stay in the modal. Entries are numerical. Display labels use textContent and downloadable files are local blobs.
- src/viewer.js projects 3D coordinates, sorts by midpoint depth and computes the nearest segment for selection. At intersections this approximation can obscure a member. Use its indexed selector for certainty.
- tests/reference.py independently constructs a dense compatibility matrix. benchmarks/run.js shares assembly for the timed comparison, isolating solver costs.

The UI has no accounts, persistent server or multi-user concurrency. For larger models, move factorization to a worker, add ordering and cache factors by geometry, properties and restraints. Preserve the reference tests before changing storage.

## 002 · Fixed-payload extension

~~~mermaid
flowchart TD
 A["Base loads and station bounds"] --> B["Assemble and factor once"]
 B --> C["Static and unit load responses"]
 C --> D["Sort each signed stress influence"]
 D --> E["Budgeted peak"]
 D --> F["Least transfer to threshold"]
 E --> G["Replay actual loads with fresh FEM"]
 F --> G
 G --> H["3D view and JSON export"]
~~~

The factor closure is local to one fixed stiffness matrix. Each solve allocates its own work vector. Geometry, restraint or property edits require a new factorization. The example dialog is independent of custom model edits. The CLI accepts arbitrary valid station layouts.
