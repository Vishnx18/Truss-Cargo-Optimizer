import {assemble,factorSolve,solve} from '../src/solver.js';
import {bridge,chain,bar} from '../src/models.js';
import {cpus,arch,platform} from 'node:os';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

// Dense lower Cholesky. Uses the same assembled operator and includes extraction.
function dense({K,F,free}) {
  const n=free.length;
  const L=free.map(i=>Float64Array.from(free,j=>K[i].get(j)??0));
  const x=free.map(i=>F[i]);
  for(let i=0;i<n;i++) {
    for(let j=0;j<=i;j++) {
      let v=L[i][j];
      for(let k=0;k<j;k++) v-=L[i][k]*L[j][k];
      L[i][j]=i===j?Math.sqrt(v):v/L[j][j];
    }
    for(let j=0;j<i;j++) x[i]-=L[i][j]*x[j];
    x[i]/=L[i][i];
  }
  const u=new Float64Array(F.length);
  for(let i=n-1;i>=0;i--) {
    for(let j=i+1;j<n;j++) x[i]-=L[j][i]*x[j];
    u[free[i]]=x[i]/=L[i][i];
  }
  return u;
}

const [method,count]=process.argv.slice(2);
if(method){
  const m=bridge(Number(count)), system=assemble(m);
  const fn=method==='dense'?()=>dense(system):method==='sparse'?
    ()=>factorSolve(system).u:()=>solve(m).displacement.flat();
  for(let i=0;i<4;i++) fn();
  const times=[];
  let result;
  for(let i=0;i<15;i++){
    const t=performance.now();
    result=fn();
    times.push(performance.now()-t);
  }
  times.sort((a,b)=>a-b);
  console.log(JSON.stringify({median_ms:times[7],min_ms:times[0],max_ms:times[14],
    peak_RSS_KiB:process.resourceUsage().maxRSS,solution:Array.from(result)}));
} else {
  const cases=[];
  for(const bays of [5,15,40]) {
    const m=bridge(bays),r=solve(m);
    const data={bays,nodes:m.nodes.length,bars:m.bars.length,free:r.freeDOF,
      nnz:r.nnz,fill:r.fill,residual_N:r.residual,force_error_N:Math.hypot(...r.balance),
      moment_error_Nm:Math.hypot(...r.moment),minPivot:r.minPivot};
    for(const name of ['sparse','dense','full']){
      const {solution,...stats}=JSON.parse(execFileSync(process.execPath,[process.argv[1],name,String(bays)]));
      const err=Math.max(...r.displacement.flat().map((u,i)=>Math.abs(u-solution[i])));
      assert.ok(err<=1e-8*Math.max(...solution.map(Math.abs)));
      data[name]={...stats,max_abs_diff_m:err};
    }
    cases.push(data);
  }
  const refinement=[1,2,8,32,128].map(n=>({n,error_m:Math.abs(solve(chain(n)).displacement[n][0]-1e-4)}));
  const sensitivity=[0.9,1,1.1].map(s=>{const m=bar();m.materials[0].E*=s;
    return {modulus_factor:s,tip_m:solve(m).displacement[1][0]};});
  console.log(JSON.stringify({node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0].model,
    warmups:4,repetitions:15,cases,refinement,sensitivity},null,2));
}
