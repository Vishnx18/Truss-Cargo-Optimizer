# From axial equilibrium to sparse factorization

## Idealization

Nodes carry three translations and no rotations. Each straight bar has constant cross section $A>0$, Young's modulus $E>0$, and frictionless pins. Loads are static and applied only at joints. The reference state is stress free. The static system needs no time initial conditions. Restraints prescribe zero displacement in individual global directions. Other directions have specified force, defaulting to zero. No support motion, distributed loads, thermal strain or material history enter the model.

## Local formulation

With coordinate $s\in[0,L]$, the axial force satisfies $dN/ds=0$. Let $v_1,v_2$ be end displacements along the bar. Linear interpolation gives

$$v(s)=(1-s/L)v_1+(s/L)v_2,\qquad
\epsilon=dv/ds=(v_2-v_1)/L,\qquad N=EA\epsilon.$$

The strain energy is $U_e=\int_0^L EA\epsilon^2/2\,ds=EA(v_2-v_1)^2/(2L)$. Its gradient gives end forces and its Hessian gives

$$k_\ell=\frac{EA}{L}\begin{bmatrix}1&-1\\-1&1\end{bmatrix}.$$

The rank is one. An equal translation of both ends costs no energy.

## Projection and assembly

Set $\mathbf n=(\mathbf x_j-\mathbf x_i)/L$ with $L=\|\mathbf x_j-\mathbf x_i\|_2$. Collect six displacements in $q_e=[u_i^T,u_j^T]^T=P_e u$. With $T=\operatorname{diag}(\mathbf n^T,\mathbf n^T)$, a rectangular $2\times6$ map, and $b=[-\mathbf n^T,\mathbf n^T]$,

$$v=Tq_e,\quad \delta=bq_e,\quad K_e=T^T k_\ell T=(EA/L)b^Tb,\quad K=\sum_e P_e^TK_eP_e.$$

The code directly accumulates this outer product into sparse row maps. Each diagonal block reinforces its node and the opposite blocks couple the ends. $E$ has units N/m², $EA/L$ has units N/m, so $Ku$ is in N. Stationarity of $\Pi=u^TKu/2-u^TF$ in free directions gives

$$K_{ff}u_f=F_f-K_{fc}u_c,\qquad u_c=0,\qquad R_c=(Ku-F)_c.$$

The unconstrained matrix is semidefinite. After restraint it is positive definite exactly when no nonzero admissible displacement has zero extension in every bar. Counting restraints alone cannot detect an internal mechanism.

## Solver and stability

Let $D_{ii}=\sqrt{(K_{ff})_{ii}}$. Solve $Hy=g$ with $H=D^{-1}K_{ff}D^{-1}$, $g=D^{-1}F_f$, $u_f=D^{-1}y$. Reject nonpositive original diagonals. For each pivot $p=H_{ii}$ store $\ell_{ji}=H_{ij}/p$, subtract $\ell_{ji}g_i$ from each active right-hand side, then divide the current right-hand side by $p$. Update the upper triangle via

$$H_{jk}\gets H_{jk}-H_{ij}H_{ik}/p\quad (i<j\le k).$$

Back substitution in the transpose of the unit lower factor completes the solve. The implementation rejects a scaled pivot at or below $10^{-12}$ and a free residual above $10^{-7}\max(\|F\|_2,10^{-12}\,\mathrm N)$. Thresholds are engineering heuristics. Scaling can hide physical softness. A small residual need not imply small forward error when the condition number is large. The minimum pivot is order dependent and is no condition estimate. There is no time step or CFL limit. Mechanism detection tests stiffness rank, not buckling under load.

With $m$ members, $n$ coordinates and $d_i$ remaining neighbors at pivot $i$, assembly costs $O(36m+n)$ expected operations. Factorization costs $O(n+\sum_i d_i^2)$ with expected constant-time map access. Storage is $O(n+\mathrm{nnz}(K)+\sum_i d_i+m)$. Dense worst cases approach cubic time and quadratic space. The implementation stops when accumulated squared neighbor counts exceed 40 million. Natural order can cause unnecessary fill.

## Recovery and verification

For each member $\epsilon=\delta/L$, $\sigma=E\epsilon$, $N=A\sigma$, $f_y=\sigma_y/|\sigma|$. At zero stress the last ratio is unbounded. It does not model column instability. Check

$$\sum_i(F_i+R_i)=0,\qquad\sum_i x_i\times(F_i+R_i)=0,\qquad
\tfrac12 F^T u=\sum_e\tfrac12N_e\delta_e.$$

The moment uses the original coordinates. Energy is in joules. For a constant-section bar under end load $P$, $u=PL/(EA)$, hence the log sensitivities to $P,L,E,A$ are $+1,+1,-1,-1$. In a redundant truss, changing one area redistributes force.

For the example pyramid, four identical bars run from $(\pm1,\pm1,0)$ to $(0,0,h)$ with $h=2$ m. Each has $L=\sqrt{6}$ m. Horizontal terms cancel by symmetry. Each contributes $EA h^2/L^3$ vertical stiffness. A downward load of magnitude $P$ produces $u_z=-PL^3/(4EAh^2)$ and $N=-PL/(4h)$. Each vertical support reaction is $P/4$.

## References

- University of Wuppertal, [Analytical stiffness matrices](https://cam.uni-wuppertal.de/fileadmin/bauing/baumechanik/FEM_1/Vorlesungen/L04_Analytical_Stiffness_Matrices.pdf), truss interpolation and displacement transformation. The three-direction formulation above extends the planar projection.
- [3D truss element notes](https://www1.aucegypt.edu/faculty/myounan/meng453/ps/me453h1.pdf#page=9), direction cosines and global stiffness.
- SciPy, [scipy.linalg.solve](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.solve.html), positive-definite reference solve.

## 002 · Load uncertainty

See [the constrained-transfer derivation](docs/Transfer.md) for the response operator, weight conservation, optimality proof, threshold inversion, computational cost and sensitivity.
