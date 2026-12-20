# 20 December 2026 · Cargo transfer on a pin-jointed lattice

## Searches before selection

- truss worst case stress uncertain loads fixed total load redistribution robust optimization bounds node forces paper
- site:github.com truss FEM load combinations stress envelope influence lines multiple load cases PyNite
- structural analysis software moving loads influence surfaces worst case forces load distribution envelope RFEM LUSAS
- truss finite element stress "load redistribution" budget uncertainty worst case load transfer fixed sum influence lines linear programming
- site:arxiv.org truss robust optimization uncertain loads worst case stress constraints trusses

## Closest public descriptions

- [PyNite](https://github.com/JWock82/Pynite) supports structural load combinations. A list of combinations alone does not specify how much existing cargo can be moved or give the least movement to a threshold.
- [RF-MOVE Surfaces](https://www.dlubal.com/en/products/older-products/rfem-add-on-modules/others/rf-move-surfaces) generates moving load cases. [LUSAS](https://www.lusas.com/products/civil_tour_loading.html) describes combinations and envelopes. Moving a prescribed pattern differs from allowing divisible cargo to split across independently capped stations while limiting total transferred weight.
- [Design of Trusses Under Uncertain Loads Using Convex Models](https://ascelibrary.org/doi/10.1061/%28ASCE%290733-9445%281998%29124%3A3%28318%29) considers uncertain loads in design. [Distributionally robust compliance optimization](https://arxiv.org/abs/2504.01678) concerns compliance under distribution uncertainty. Our input is a fixed truss and deterministic transfer limits.
- [Day 001](https://github.com/Vishnx18/Structural-FEM-Engine/tree/d03492c18e00ba8d80860b86da697361d100f0e2) has scalar load scaling. Scaling cannot move cargo while keeping total weight fixed.

## Testable difference

One factorization supplies the influence coefficients. A continuous budget, individual floors and ceilings and conserved total yield two signed stress extrema per bar. The solver also computes the least transferred weight that reaches a user-selected yield fraction over all bars and signs. It returns feasible station weights for direct replay. The bundled comparison checks this coupled workflow against independent dense FEM and HiGHS programs, including inaccessible limits. See docs/Transfer.md and benchmarks/transfer-reference.json.

No inspected description established this full workflow. The comparison is limited to visible documentation, abstracts and repository search results. General optimization packages can express the same LP. Neither the numerical primitives nor worldwide priority are claimed.
