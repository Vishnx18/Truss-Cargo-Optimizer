import {cpus,platform} from 'node:os';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {assemble,factorize} from '../src/solver.js';
import {cargoExample,envelope} from '../src/transfer.js';

const mode=process.argv[2];
if(!mode){
  const data={node:process.version,cpu:cpus()[0].model,platform:platform(),
    warmups:10,repetitions:31,rhs:9};
  for(const k of ['refactor','reuse','workflow']){
    data[k]=JSON.parse(execFileSync(process.execPath,[process.argv[1],k]));
  }
  console.log(JSON.stringify(data,null,2));
}else{
  const input=cargoExample();
  const sys=assemble(input.model);
  const loads=[sys.F,...input.stations.map(s=>{
    const f=new Float64Array(sys.F.length);
    f[3*s.node+2]=-1;
    return f;
  })];
  const batch=reuse=>{
    const apply=reuse?factorize(sys):f=>factorize(sys)(f);
    return loads.map(f=>apply(f).u);
  };
  const task=mode==='workflow'?()=>envelope(input):()=>batch(mode==='reuse');
  for(let i=0;i<10;i++)task();
  const times=[];
  for(let i=0;i<31;i++){
    const start=performance.now();
    task();
    times.push(performance.now()-start);
  }
  times.sort((a,b)=>a-b);
  const peak=process.resourceUsage().maxRSS;
  assert.deepEqual(batch(true),batch(false));
  console.log(JSON.stringify({median_ms:times[15],min_ms:times[0],max_ms:times[30],peak_RSS_KiB:peak}));
}
