import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {solve,assemble,csv,nodeCSV} from '../src/solver.js';
import {bridge,bar,pyramid,chain} from '../src/models.js';

function near(a,b,abs=1e-10,rel=1e-10) {
  assert.ok(Math.abs(a-b)<=abs+rel*Math.abs(b),a+' differs from '+b);
}
test('EA/L, reaction, energy, strain and yield ratio',()=>{
  const r=solve(bar()), e=r.members[0];
  near(r.displacement[1][0],1e-4,1e-16);
  near(e.strain,5e-5); near(e.stress,1e7); near(e.fos,25);
  near(r.reaction[0][0],-1e4); near(r.energy,0.5);
});
test('symmetric space pyramid, vertical load',()=>{
  const r=solve(pyramid()), L=Math.sqrt(6);
  near(r.displacement[4][2],-60000*L**3/(16*2e8),1e-15);
  for(let i=0;i<4;i++){
    near(r.members[i].force,-60000*L/8);
    near(r.reaction[i][2],15000);
  }
});
test('inclined bar loaded in a single free direction',()=>{
  const m=bar(); m.nodes[1]=[2,1,2];
  near(solve(m).displacement[1][0],1e4*3/(2e8*(2/3)**2),1e-15);
});
test('force, moment and strain energy closure',()=>{
  const r=solve(bridge());
  near(Math.hypot(...r.balance),0,1e-7); near(Math.hypot(...r.moment),0,1e-6);
  near(r.energy,r.members.reduce((s,e)=>s+e.force*e.strain*e.length/2,0));
  assert.ok(r.residual<1e-7);
});
test('reversing connectivity leaves stresses invariant',()=>{
  const m=bridge(2),r=solve(m);
  m.bars=m.bars.map(([i,j,t])=>[j,i,t]);
  solve(m).members.forEach((e,i)=>near(e.stress,r.members[i].stress,1e-6));
});
test('global symmetry and rigid translations',()=>{
  const {K}=assemble(bridge());
  K.forEach((row,i)=>{
    const sums=[0,0,0];
    for(const [j,v] of row){assert.equal(v,K[j].get(i)); sums[j%3]+=v;}
    near(Math.hypot(...sums),0,1e-6);
  });
});
test('load reversal, superposition and linearity',()=>{
  const m=bar(); m.loads.push([1,10000,0,0]);
  near(solve(m,-2).members[0].force,-40000);
});
test('restrained load and no free coordinates',()=>{
  const m=bar(); m.fixed.push([1,0]);
  const r=solve(m); near(r.reaction[1][0],-1e4);
  assert.equal(r.members[0].fos,null); near(r.energy,0);
});
test('refinement preserves constant strain',()=>{
  for(const n of [1,2,8,32,128]) near(solve(chain(n)).displacement[n][0],1e-4,1e-14);
});
test('inverse stiffness sensitivity',()=>{
  const m=bar(); m.materials[0].area*=2;
  near(solve(m).displacement[1][0],5e-5,1e-16);
});
test('unloaded mechanism detected',()=>{
  const m=bar();m.fixed.pop();m.loads=[];
  assert.throws(()=>solve(m),/Singular/);
});
test('dependent directions despite nonzero diagonal',()=>{
  const m=bar();m.nodes[1]=[2,1,1];m.fixed.pop();
  assert.throws(()=>solve(m),/Singular/);
});
test('near mechanism fails safely',()=>{
  const m=pyramid();m.nodes[4]=[2e7,2e7,1];
  assert.throws(()=>solve(m),/singular/i);
});
for (const [name,mutate] of Object.entries({
  coincident:m=>m.nodes[1]=m.nodes[0],
  connectivity:m=>m.bars[0][1]=5,
  type:m=>m.bars[0][2]='0',
  modulus:m=>m.materials[0].E=-1,
  area:m=>m.materials[0].area=0,
  yield:m=>m.materials[0].yield=NaN,
  force:m=>m.loads[0][1]=Infinity,
  coordinate:m=>m.nodes[1].pop(),
  restraint:m=>m.fixed[0][1]=3,
  incomplete:m=>delete m.bars
})) test('reject '+name,()=>{const m=bar();mutate(m);assert.throws(()=>solve(m),RangeError);});
test('CSV fields and row counts',()=>{
  const r=solve(bar());assert.equal(csv(r).trim().split('\n').length,2);
  assert.match(nodeCSV(r),/0.0001/);
});
test('CLI returns parseable JSON and fails on missing input',()=>{
  const run=execFileSync(process.execPath,['src/cli.js','examples/bar.json']);
  near(JSON.parse(run).energy,0.5);
  assert.equal(spawnSync(process.execPath,['src/cli.js']).status,1);
});
