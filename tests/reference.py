"""Independent compatibility-matrix reference with SciPy dense Cholesky."""
from pathlib import Path
import json
import subprocess
import scipy
import scipy.linalg as la
import numpy as np


def compare(path):
    m = json.loads(path.read_text())
    pos = np.array(m['nodes'], dtype=float)
    B = np.zeros((len(m['bars']), pos.size))
    stiffness = []
    for row, (i, j, t) in zip(B, m['bars']):
        delta = pos[j] - pos[i]
        L = la.norm(delta)
        mat = m['materials'][t]
        stiffness.append(mat['E'] * mat['area'] / L)
        row[3*i:3*i+3], row[3*j:3*j+3] = -delta / L, delta / L
    K = B.T @ np.diag(stiffness) @ B
    active = np.ones(pos.size, bool)
    for i, k in m['fixed']:
        active[3*i+k] = False
    F = np.zeros_like(pos)
    for i, *values in m['loads']:
        F[i] += values
    u = np.zeros(pos.size)
    u[active] = la.solve(K[np.ix_(active, active)], F.ravel()[active], assume_a='pos')
    R = K @ u - F.ravel()
    N = stiffness * (B @ u)
    r = json.loads(subprocess.check_output(['node','src/cli.js',str(path)]))
    errors = {}
    for label, actual, expected, atol in [
        ('u_m',np.ravel(r['displacement']),u,1e-13),
        ('reaction_N',np.ravel(r['reaction']),R,1e-7),
        ('force_N',np.array([e['force'] for e in r['members']]),N,1e-7)
    ]:
        np.testing.assert_allclose(actual,expected,atol=atol,rtol=1e-9)
        errors[label] = float(np.max(np.abs(actual-expected)))
    return errors


if __name__ == '__main__':
    print(json.dumps(dict(numpy=np.__version__,scipy=scipy.__version__,
        max_abs={p.stem:compare(p) for p in sorted(Path('examples').glob('*.json'))}),indent=2))
