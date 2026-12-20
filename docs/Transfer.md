# Day 002 · Which cargo shift reaches a stress threshold first?

**Technical report · 20 December 2026 · Synthetic loading, linear 3D statics**

## Abstract and scope

The eight loading stations on a five-bay cantilever carry 40 kN. A uniform load multiplier cannot represent relocation at constant payload. We solve for the greatest signed axial stresses at a specified movement budget and invert the same problem for a chosen stress threshold. A 12 kN budget increased the maximum absolute member stress from 27.6495 to 34.9842 MPa. Independent linear programs verified the envelope and inverse. These are calculated results for a bounded example.

## Model and prior approaches

[Prior work](../NOVELTY.md) covers moving-load patterns, load combinations and uncertain loading. Here, each station starts with 5 kN, can unload to 0.5 kN and can hold 14 kN at even nodes or 11 kN at odd nodes. The node sequence is 8, 9, 12, 13, 16, 17, 20, 21. Cargo acts vertically downward. A fixed horizontal load of (2, 1.2, 0) kN acts at node 22. All four root joints are fixed. Static equilibrium needs no time history. Bars, material data, and boundary conditions follow [the axial formulation](../THEORY.md). Changing the location of cargo changes the applied moment. No moment-conservation constraint is imposed.

## Derivation

Let $x$ denote initial weights in N, $w$ the redistributed weights, and $B$ a nonnegative budget in N. The feasible set is

$$l\le w\le h,\qquad {\bf 1}^T(w-x)=0,\qquad \tfrac12\|w-x\|_1\le B.$$

Each transferred newton appears once as a decrease and once as an increase. With free stiffness $K$, constant loads $f_0$, and one downward unit column per station in $P$,

$$u=K^{-1}(f_0+Pw),\qquad \sigma_j=a_j+c_j^T w,\quad
c_j^T=\frac{E_j}{L_j}b_j P_j K^{-1}P.$$

Here $P_j$ extracts the bar coordinates from the free vector and inserts zeros at fixed coordinates. Influence coefficients have units Pa/N. The implementation applies a shared scaled sparse factor to nine right-hand sides, without forming an inverse. Two fresh full solves replay the critical allocations when both exist.

For sign $s\in\{-1,1\}$ sort $s c_j$ in ascending order. Remove from the lowest coefficient with available supply and add to the highest with space. Move the smaller of supply and space until a bound is active. End when marginal gain is nonpositive or no disjoint pair remains. For fixed movement, exchanging any lower-gain receiver with an available higher one can only improve the objective. The symmetric argument applies to donors. Before the pointers meet these optimal sets are disjoint. Since movement is optional, stopping at a nonpositive gain is optimal. Ties can produce multiple witnesses.

The resulting optimum as a function of budget is concave and piecewise linear. A segment of gain $g>0$ starting at signed stress $v$ reaches threshold $T$ after an additional $(T-v)/g$ N when that falls within the segment. We report zero if already reached and null if unreachable. The smallest crossing over all members and both signs is independent of the displayed forward budget. Every member uses its own yield stress. Elementwise extrema generally cannot all occur together. The viewer replays one feasible allocation.

## Computation and failure modes

For $m$ members, $p$ stations and factor size $z$ including diagonals, the additional work after factorization is $O((p+1)(z+m)+mp\log p)$ plus at most two full replays. Influence storage is $O(mp)$. The example uses 60 free coordinates, 90 members and eight stations. Bounds are limited to 64 stations. Factorization retains the original pivot and fill safeguards. Neither a small residual nor agreement with an LP rules out modeling error. Extremely small gain differences can change the selected optimizer. Crossings near a breakpoint are sensitive to the threshold. On a positive segment the derivative of movement with respect to stress is $1/g$. No grid refinement is required for this continuous allocation model.

## Reproduction and results

Run the following commands from the repository root with the locked Node and Python setup in the README.

~~~sh
node src/cargo-cli.js > study.json
node -e "console.log(JSON.stringify(require('./study.json').input))" > scenario.json
node src/cargo-cli.js scenario.json
node benchmarks/transfer.js
python tests/transfer_reference.py
~~~

The CLI accepts a base FEM model, stations with node, min, weight and max in N, budget in N and fraction in (0,1]. Base loads are additional to cargo. The output contains signed ranges in Pa, a worst normalized member allocation under budget and the earliest threshold allocation over all budgets. Replay is at true loads. The 3D display uses the selected visual magnification.

| Quantity | Result |
|---|---:|
| Uniform nominal load, peak magnitude | 27.64947 MPa |
| 12 kN moved, member 18 in tension | 34.98423 MPa |
| First 13% of 250 MPa crossing | 7.2494645 kN |
| Direct replay at crossing | 32.50000 MPa |
| Peak replay free residual | 1.09 × 10⁻⁹ N |
| Maximum difference across 180 signed LP extrema | 3.10 × 10⁻⁷ Pa or less |
| Difference from smallest of 180 inverse LPs | 2.85 × 10⁻¹⁰ N or less |

At the first crossing, move 4.5 kN from node 9 and 2.7494645 kN from node 8 to node 20. Four signed objectives were reachable. The independent Python calculation assembles dense compatibility equations, solves in kN and MPa and introduces auxiliary variables $z_i\ge\pm(w_i-x_i)$ with $\sum z_i/2$ as budget or objective. It uses [SciPy HiGHS](https://docs.scipy.org/doc/scipy/reference/optimize.linprog-highs.html). Separate tests cover a hand-solvable vertical rod, discrete feasible shifts, saturation, infeasibility, mechanisms and invalid inputs. See [raw validation](../benchmarks/transfer-reference.json) and [performance](../BENCHMARKS.md).

## Limitations and next investigation

The selected 13% screen deliberately lies inside the example's response range. It is arbitrary and has no code or operational safety meaning. The model omits buckling, load dynamics, bending, route restrictions and discrete pallets. One station may transfer to any other with no distance penalty. A future experiment could introduce prohibited transfers or distance costs and compare a constrained flow solver with a transport LP. The current greedy proof would no longer apply.

AI-generated design, code, testing and report. No claim of personal implementation, laboratory validation or research priority.
