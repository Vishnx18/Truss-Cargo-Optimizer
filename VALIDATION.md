# Validation record · Day 001

All geometry, loads and material parameters are synthetic. Outputs are calculated. Timings and RSS are measured on a cloud CPU. No measured structural displacements or laboratory calibration are available.

| Case | Independent prediction | Observed |
|---|---|---|
| 2 m bar, 200 GPa, 1,000 mm², 10 kN | 0.100 mm, 10 MPa, 0.500 J | same at shown precision, zero computed tip error |
| Four-bar pyramid, 60 kN downward | apex −0.275568 mm, each reaction +15 kN | same at shown precision |
| Inclined bar, length 3 m, horizontal cosine 2/3 | horizontal motion 0.3375 mm | within test tolerance |
| Cantilever, 24 nodes and 90 bars | independent dense compatibility matrix | peak displacement 6.78453 mm, peak absolute stress 29.6511 MPa |

The cantilever has 10 m span, 2 m square sections, four fully restrained root nodes and 18 plus 12 kN downward loads at the lower tip nodes. Peak yield screening ratio would be misleading, so the viewer reports the minimum, 8.4314. The free residual was 8.95e−10 N. Global force and moment imbalance norms were 3.50e−10 N and 3.52e−9 N·m. Energy was 99.6375 J. Tests compare load work against summed member energy.

Independent Python assembly used Bᵀ diag(EA/L) B and SciPy positive-definite solution. Across bar, pyramid and cantilever, maximum absolute component differences were 4.684e−17 m in translation, 4.802e−10 N in reaction and 4.948e−10 N in member force. Acceptance uses absolute tolerances of 1e−13 m or 1e−7 N plus 1e−9 relative. [Raw results](benchmarks/reference.json) show unrounded values. Both solvers share model assumptions.

## Convergence and sensitivity

| Number of collinear elements | Absolute tip error (m) |
|---:|---:|
|1|0|
|2|2.71e−20|
|8|1.76e−19|
|32|7.05e−19|
|128|1.42e−18|

The chain suppresses intermediate transverse motion. The exact axial field is already linear, so there is no truncation slope to fit. Refinement accumulates roundoff. A −10%, nominal and +10% change in E gives 0.111111, 0.100000 and 0.090909 mm respectively. The exact inverse relation explains the asymmetry.

## Execution boundaries

26 Node tests cover mechanics, rejection of invalid and nearly singular models, regression, CLI and a built-script integration run with a DOM adapter. Reference checks cover all three saved examples. The adapter exercises edit recovery, load scaling, camera changes and three export payloads. The video uses the actual canvas drawing code. [GitHub Actions run 50442884305](https://github.com/Vishnx18/Structural-FEM-Engine/actions/runs/50442884305) passed the real Chromium test after the local browser was unavailable. It exercised the camera, model switching, load control, all three downloads, singular rejection, corrected edits and a 390 px width check. That width assertion does not cover every device. No hardware experiment, design-code check or commercial solver comparison is claimed.

## 002 · Capped transfers

32 Node tests pass. The dense and HiGHS oracle solved 180 signed envelopes and 180 inverse programs and checked both allocations against independent stiffness equations. [Raw results](benchmarks/transfer-reference.json) and [methods](docs/Transfer.md) include tolerances and limitations. The LP comparison concerns the supplied example only.
