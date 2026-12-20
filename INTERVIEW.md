# Interview preparation · Day 001

**Ownership** — Vishnu specified the project and its acceptance criteria. An AI agent implemented the solver, ran the checks and prepared the materials. Use these prompts for practice. Describe any personal changes only after you have made and verified them.

## 30 seconds

“This is an AI-assisted solver for 3D pin-jointed trusses. It converts bar geometry and material properties into a sparse stiffness system, solves for joint motion, then reports stress and support reactions. A 2 m reference bar extended 0.1 mm under 10 kN. An independent SciPy calculation checked three models. Its most important limitation is that axial yield checks cannot predict buckling.”

## Two minutes

Start with the hand calculation in LEARN.md. Explain that each bar resists only extension along its own axis. A joint has three translations. Project the difference between end translations onto the unit direction, then multiply the extension by EA/L. Differentiate the energy twice to obtain the six-coordinate stiffness. Shared joints add contributions at common matrix indices.

Explain why a fully assembled matrix can still translate or rotate. Eliminate restrained coordinates. Scale the remaining diagonal and use sparse LDLᵀ. Reject vanished pivots. Recover support reactions from the full matrix. Check equilibrium and compare with a separately assembled dense reference.

Show the five-bay cantilever. Point out the dashed geometry and change the drawing scale without changing the computed stress. Explain that the largest measured case favored sparse factorization in time but used more process memory. End by identifying one test you would add personally.

## Five-minute whiteboard walkthrough

| Minute | What to demonstrate |
|---|---|
|0–1|Sketch a 2 m axial member. Convert 1,000 mm². Calculate stress, strain, extension, and half the final load times displacement. Explain the 0.5 J result.|
|1–2|Write δ=n·(uⱼ−uᵢ). Expand EAδ²/(2L). Differentiate once for nodal force and twice for the stiffness. Identify the four signed 3×3 blocks. Translate the member without stretching it to exhibit a null mode.|
|2–3|Draw two bars sharing a joint. Write the constrained block equation from THEORY.md. Explain that omitting constrained rows from the solve still requires retaining them for reactions. Demonstrate one Schur update on a 2×2 matrix.|
|3–4|Use the pyramid to derive four identical vertical stiffness contributions. Compare with the independent compatibility-matrix assembly. Show the maximum absolute displacement difference across three fixtures and explain why this cannot validate a real joint.|
|4–5|Compare the small and large benchmarks. Explain map overhead, fill, and the effect of ordering. Identify a compression member and explain the separate need for section inertia and effective length in buckling. Close with the exact extent of your contribution.|

## 15 technical questions and answers

1. **Why three DOF per joint?** Ideal pins transmit no bending moments. Only translations enter the axial extension.
2. **Why use a unit vector?** Its dot product projects displacement without scaling it by member length.
3. **What is local stiffness?** EA/L times the two-by-two matrix with diagonal 1 and off-diagonal −1.
4. **Why transpose the transformation?** Virtual work must be invariant. Projecting displacement by T maps local forces back by Tᵀ.
5. **Why is stiffness symmetric?** It is the Hessian of a scalar quadratic energy.
6. **Why can an unconstrained model fail?** Rigid motions and internal mechanisms stretch no bars, giving a nullspace.
7. **How are reactions obtained?** Evaluate Ku−F at prescribed coordinates, including any external support load.
8. **Why LDLᵀ?** A stable restrained elastic matrix is symmetric positive definite. One triangle suffices and pivot signs are informative.
9. **Why scale first?** It reduces disparities between coordinate stiffness scales. It cannot fix missing restraints.
10. **What is fill?** Eliminating one coordinate couples neighbors that may have had no direct stiffness entry.
11. **What is the time cost?** Expected linear assembly for fixed-size elements, then order of the sum of squared active neighbor counts plus the coordinate count. Worst case is cubic.
12. **What is the memory cost?** Assembled entries plus factors, vectors and element data. Fill can make storage quadratic.
13. **What is an alternative?** Preconditioned conjugate gradients can reduce factor storage on large positive-definite systems. Convergence depends on conditioning.
14. **What did timing show?** At 480 free DOF the medians were 8.75 ms sparse and 35.83 ms dense. Dense won at 60 DOF. The baseline was JavaScript.
15. **What does the yield factor omit?** Buckling, load factors, fatigue, joint failure, imperfections and uncertainty.

## Ten difficult follow-ups

1. Construct a mechanism with positive diagonal entries. Why does elimination still fail?
2. How can a small residual coexist with a large forward error?
3. Derive the change in the right-hand side for a settling support.
4. How would you recover load-case sensitivities from one factorization?
5. Could ordering alter a pivot threshold decision in floating-point arithmetic?
6. What would a consistent thermal initial strain add to element forces?
7. Which test distinguishes a projection bug from a support sign bug?
8. Why can an exact patch test yield no measurable convergence order?
9. How would you compare against native BLAS without mixing assembly costs?
10. Why might a tension-only cable need an active-set method?

## Five coding exercises

1. Implement a node permutation and prove invariance by unpermuting results.
2. Add a manufactured solution test using known displacements and generated forces.
3. Implement a second load vector using cached triangular factors.
4. Compute a finite-difference compliance sensitivity to one area.
5. Implement a relative energy error check and handle the unloaded case.

## Five viva prompts

1. State the units of every term in Ku=F.
2. Explain the sign of a compression reaction at a support.
3. Sketch the deformation of a symmetric pyramid under a centered vertical force.
4. Explain why a truss member cannot carry a transverse point load internally.
5. Identify one reason for high apparent safety and low real capacity.

## Three possible résumé lines

Use only if you can explain the evidence. These describe the specification and AI-generated output. They do not claim personal coding.

- Specified an AI-assisted 3D truss project whose generated solver passed 26 local Node tests, including singularity and equilibrium checks.
- Defined analytical validation requirements for an AI-assisted solver with a measured maximum displacement difference of 4.69 × 10⁻¹⁷ m or less against SciPy on three examples.
- Requested sparse and dense performance comparisons for an AI-assisted FEM project. Recorded medians were 8.75 and 35.83 ms at 480 free degrees of freedom.

## Day 002 additions · AI-assisted cargo study

**30 seconds.** A load multiplier changes the total weight. This study preserves 40 kN and redistributes it within station limits. The inverse calculation identifies a 7.2495 kN shift to an illustrative 32.5 MPa screen. A separate LP and fresh FEM solve check the allocation.

**Two minutes.** Explain why linear elasticity permits adding unit responses. Describe the sorted donors and receivers, the factor of one half in movement cost, the two signs of stress and the difference between an envelope and a realizable allocation. Quote the measured nine-vector comparison and its limited scope.

**Five minutes.** Spend one minute each on geometry, sparse factor reuse, the exchange argument, inversion on a constant-slope segment and validation against dense FEM plus HiGHS. Finish by explaining how restricted transfer paths would invalidate the greedy proof.

1. **Why nine vectors?** One constant load plus eight independent stations.
2. **Does total force conservation preserve moment?** No. The application points change.
3. **Why take both signs?** A critical bar may be compressed or extended.
4. **Can the crossing exceed the current budget?** Yes. The inverse ignores that budget.
5. **Why independently replay?** It checks the predicted critical member against direct equilibrium.

Difficult follow-ups — derive a dual bound, handle ties without claiming uniqueness, and model discrete cargo. Coding and viva practice — implement a lock by equating a station's bounds and explain why the feasible set shrinks.

Evidence-based résumé option — Specified an AI-assisted engineering portfolio whose truss solver checked 180 signed stress bounds and 180 inverse programs against SciPy HiGHS. Do not attribute the implementation to yourself without personal work.
