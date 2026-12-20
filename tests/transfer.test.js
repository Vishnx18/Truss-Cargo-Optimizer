import test from 'node:test';
import assert from 'node:assert/strict';
import {envelope,cargoExample,loaded} from '../src/transfer.js';
import {assemble,factorize,solve} from '../src/solver.js';
import {bar} from '../src/models.js';

test('reuse across unrelated RHS without mutation',()=>{
  const a=assemble(cargoExample().model);
  const copy=a.F.slice(),f=factorize(a), u=f(a.F).u;
  assert.deepEqual(f(a.F.map(x=>-x)).u.map(x=>x||0),u.map(x=>-x||0));
  assert.deepEqual(f(a.F).u,u);
  assert.deepEqual(a.F,copy);
  assert.throws(()=>f([1]));
});
test('analytical vertical bar with fixed ballast and asymmetric receiving limit',()=>{
  const model=bar();
  model.nodes[1]=[0,0,2];model.fixed[4]=[1,0];model.loads=[];
  const input={model,stations:[{node:0,min:100,weight:5000,max:6000},
    {node:1,min:0,weight:2000,max:5500}],budget:1900,fraction:0.02};
  const {peak,first}=envelope(input);
  assert.ok(Math.abs(peak.stress+3.9e6)<1e-6);
  assert.ok(Math.abs(first.moved-3000)<1e-8);
  assert.equal(envelope({...input,fraction:0.03}).first,null);
});
test('peak witness conserves weight and agrees with direct FEM',()=>{
  const a=cargoExample(),r=envelope(a);
  assert.equal(r.peak.weights.reduce((x,y)=>x+y),40000);
  const replay=solve(loaded(a.model,a.stations,r.peak.weights));
  assert.ok(Math.abs(replay.members[r.peak.member].stress-r.peak.stress)<1e-4);
  assert.ok(Math.abs(r.first.moved-7249.46450845)<1e-5);
});
test('zero and saturated budgets, already past limit and unattainable limit',()=>{
  const a=cargoExample();
  const r=envelope({...a,budget:0,fraction:0.05});
  assert.equal(r.first.moved,0);
  r.ranges.forEach(e=>assert.ok(e.min===e.nominal && e.max===e.nominal));
  assert.equal(envelope({...a,budget:1e6,fraction:1}).first,null);
  assert.deepEqual(envelope({...a,budget:36000}),envelope({...a,budget:1e6}));
});
test('every discrete allocation in a three-station grid lies inside the signed bounds',()=>{
  const a=cargoExample();a.stations=a.stations.slice(0,3);a.budget=2000;
  const {ranges}=envelope(a);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(Math.abs(i+j)>2)continue;
    const w=[5+i,5+j,5-i-j].map(x=>1000*x);
    solve(loaded(a.model,a.stations,w)).members.forEach(({stress},k)=>{
      assert.ok(stress>=ranges[k].min-1e-4 && stress<=ranges[k].max+1e-4);
    });
  }
});
test('invalid cargo inputs and mechanisms rejected',()=>{
  for(const mutate of [a=>a.stations[1].node=8,a=>a.stations[1].max=200,
    a=>a.stations[0].min=-2,a=>a.fraction=NaN,a=>a.budget=-1,a=>a.model.fixed=[]]){
    const a=cargoExample();mutate(a);assert.throws(()=>envelope(a),RangeError);
  }
});
