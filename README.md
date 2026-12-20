# Truss Cargo Optimizer

## Day 002 · How far can the cargo shift?

[Live cargo study](https://truss-cargo-optimizer.vercel.app/#cargo) · [Study](docs/Transfer.md) · [Prior work](NOVELTY.md) · [Offline application](dist/Truss-Cargo-Optimizer.html)

Open **Cargo study** and try a 12 kN movement budget at 13% of yield. The eight stations still carry 40 kN. The study identifies both the worst feasible allocation and the smallest movement that reaches the chosen screen. Replay either distribution on the truss in 3D or download all signed stress bounds. For custom stations run node src/cargo-cli.js scenario.json. The study runs locally in your browser. No account or remote database is required.

On the supplied example, the first threshold occurs after moving 7.2495 kN. The combination of individual station limits, a conserved total, a movement budget and direct replay is the addition to this project. It was compared with 360 independent linear programs. The threshold is illustrative. Attribution remains AI-assisted.

[![Verify](https://github.com/Vishnx18/Truss-Cargo-Optimizer/actions/workflows/verify.yml/badge.svg)](https://github.com/Vishnx18/Truss-Cargo-Optimizer/actions/workflows/verify.yml)

## Computational mechanics · 3D truss analysis

This standalone release includes the solver and cargo analysis from the [original integrated project](https://github.com/Vishnx18/Structural-FEM-Engine/tree/b90af941f7131ae52eda7d6f9477c6eab530d14d). The original Day 001 sections in the guides document the underlying finite element method. No other repository is needed to build or run this application.

A first-principles sparse solver, an interactive offline viewer and an independent SciPy verification path. Vishnu Karthick Pandian C specified the project and scope. The code, documentation, tests and recorded runs were produced by an AI agent. Personal implementation and understanding remain unconfirmed.

![Cargo redistribution study at the maximum movement setting in the original integrated build](assets/Cargo-Study.png)

## Try it

Download [the single-file application](dist/Truss-Cargo-Optimizer.html) and open the saved file in a current browser. No server, sign-in or runtime packages are needed. Append **#cargo** to the application URL to open the study immediately.

1. Choose **Axial bar**. Check that a 10 kN load produces 0.1 mm extension. Double the load and compare the energy.
2. Open **Space cantilever**. Drag to rotate, scroll to zoom and click a bar to read signed axial force, strain, stress and the yield ratio. The yellow outline marks selection. Cyan squares mark restrained nodes. Yellow arrows show projected load direction only. Blue denotes compression and orange denotes tension. The scale adapts to the current peak.
3. Toggle the dashed reference shape. Visual amplification affects drawing only. Set scale to 1 for real displacements. The two lines crossing a side panel do not connect unless they share a node.
4. Choose **Edit model** to paste or change JSON. The editor solves the base case at 1×. When importing an analysis export it uses the embedded base model and resets the multiplier. Export again to save. No data leaves the page.

## Reproduce locally

Use Node 24 (22+ supported by package metadata). Commands run at the repository root.

~~~sh
npm ci --offline --ignore-scripts --no-audit
npm run build
npm test
node src/cargo-cli.js > cargo.json
node benchmarks/transfer.js
node src/cli.js examples/bridge.json bridge > solution.json
node benchmarks/run.js > latest.json
~~~

The CLI accepts a base model and optional output prefix. It writes results to stdout, errors to stderr and two CSVs if a prefix is given. Existing files with the same prefix will be replaced. The browser build bundles the source modules and CSS. For the optional Python reference use Python 3.12, a fresh virtual environment and the commands below.

~~~sh
python -m pip install -r tests/requirements.txt
python tests/reference.py
python tests/transfer_reference.py
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tests/browser.py
~~~

## Model and outputs

See [bar](examples/bar.json), [pyramid](examples/pyramid.json) and [cantilever](examples/bridge.json). All five arrays are required. IDs start at zero.

| Key | Entry | Meaning |
|---|---|---|
| nodes | [x,y,z] | metres |
| bars | [i,j,t] | start, end, material index |
| materials | {E,area,yield} | Young's modulus in Pa, cross section in m², symmetric yield magnitude in Pa |
| fixed | [node,axis] | zero translation along axis 0, 1 or 2 for X, Y or Z |
| loads | [node,Fx,Fy,Fz] | nodal forces in N, repeated entries add |

Import solve from src/solver.js and call solve(model, multiplier=1). Results include displacement (m), reaction and applied vectors (N), member length (m), strain, stress (Pa), force (N), fos, energy (J), force and moment imbalance, free residual and factor diagnostics. Zero stress gives null in JSON, blank in CSV and ∞ on screen. Positive force means tension. Parallel members add stiffness. Repeated restraints are idempotent.

Limits include 1,000 nodes, 8,000 members, 8,000 loads, 3,000 restraints, coordinates up to 10⁸ m in magnitude and member length above 10⁻¹⁰ m. Material values must lie between 10⁻¹⁶ and 10¹⁶ in SI units. The factorization has a fill-work guard. Use local, well-scaled coordinates. The UI runs synchronously.

**Scope** — Linear elasticity, nodal loads and axial bars only. No bending, shear, stability capacity, joint design, fatigue, self-weight generation or geometric nonlinearity. Yield ratios alone cannot establish safety. This educational solver has no certification or claim of commercial FEA equivalence.

[Theory](THEORY.md) · [Architecture](ARCHITECTURE.md) · [Validation](VALIDATION.md) · [Benchmarks](BENCHMARKS.md) · [Technical report](docs/Transfer.md) · [Learn](LEARN.md) · [Interview](INTERVIEW.md) · [Changes](CHANGELOG.md)
