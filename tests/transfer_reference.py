"""Dense compatibility reference plus independent HiGHS linear programs."""
import json
import subprocess
import numpy as np
import scipy.linalg as la
from scipy.optimize import linprog

def check():
    response = json.loads(subprocess.check_output(['node','src/cargo-cli.js']))
    config = response['input']
    model, stations = config['model'],config['stations']
    pos = np.array(model['nodes'],float)
    n = len(stations)
    bars = model['bars']
    B = np.zeros((len(bars),pos.size))
    k, area, strength = [], [], []
    for row,(i,j,t) in zip(B,bars):
        mat = model['materials'][t]
        d = pos[j]-pos[i]
        length = la.norm(d)
        row[3*j:3*j+3],row[3*i:3*i+3] = d/length,-d/length
        k.append(mat['E']*mat['area']/length)
        area.append(mat['area'])
        strength.append(mat['yield']/1e6)
    free = np.ones(pos.size,bool)
    for i,a in model['fixed']:
        free[3*i+a]=False
    B=B[:,free]
    rhs=np.zeros((pos.size,n+1))
    for i,*v in model['loads']:
        rhs[3*i:3*i+3,0]+=v
    for i,s in enumerate(stations):
        rhs[3*s['node']+2,i+1]=-1000
    # Use kN and MPa to keep LP entries well scaled.
    u=la.solve(B.T @ np.diag(k) @ B,rhs[free],assume_a='pos')
    H=np.diag(np.array(k)/area/1e6) @ B @ u
    x=np.array([s['weight'] for s in stations])/1000
    bounds=[(s['min']/1000,s['max']/1000) for s in stations]+[(0,None)]*n
    # z >= |w-x| with equality on total weight.
    C=np.block([[np.eye(n),-np.eye(n)],[-np.eye(n),-np.eye(n)]])
    d=np.r_[x,-x]
    budget=np.r_[np.zeros(n),0.5*np.ones(n)]
    eq=np.r_[np.ones(n),np.zeros(n)]
    options=dict(A_eq=[eq],b_eq=[x.sum()],bounds=bounds,method="highs")
    errors,reachable=[],[]
    for j,row in enumerate(H):
        for sign,key in [(1,'max'),(-1,'min')]:
            cost=np.r_[-sign*row[1:],np.zeros(n)]
            r=linprog(cost,A_ub=np.vstack((C,budget)),b_ub=np.r_[d,config['budget']/1000],**options)
            assert r.success,r.message
            errors.append(abs(response['ranges'][j][key]-(row[0]-sign*r.fun)*1e6))
            target=config['fraction']*strength[j]
            inv=linprog(budget,A_ub=np.vstack((C,cost)),b_ub=np.r_[d,sign*row[0]-target],**options)
            assert inv.status in (0,2),inv.message
            if inv.success:
                reachable.append(inv.fun*1000)
    difference=abs(min(reachable)-response['first']['moved'])
    assert max(errors)<0.1 and difference<1e-4,(max(errors),difference)
    for name in ('first','peak'):
        w=response[name]
        weights=np.array(w['weights'])/1000
        np.testing.assert_allclose(weights.sum(),x.sum(),rtol=0,atol=1e-10)
        assert all(lo-1e-10<=v<=hi+1e-10 for v,(lo,hi) in zip(weights,bounds))
        assert abs(la.norm(weights-x,1)*500-w['moved'])<1e-6
        assert abs(H[w['member']] @ np.r_[1,weights]*1e6-w['replayStress'])<0.1
    return dict(signed_extrema=len(errors),inverse_programs=len(errors),reachable=len(reachable),
                max_error_Pa=float(max(errors)),first_transfer_error_N=difference,
                first=response['first'],peak=response['peak'],
                nominal_abs_peak_Pa=max(abs(r['nominal']) for r in response['ranges']))

if __name__=='__main__':
    print(json.dumps(check(),indent=2))
