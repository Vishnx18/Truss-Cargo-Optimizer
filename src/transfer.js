import {assemble,factorize,solve} from './solver.js';
import {bridge} from './models.js';

/** @typedef {{node:number,min:number,weight:number,max:number}} Station */
export function cargoExample() {
  const model=bridge();
  model.loads=[[22,2000,1200,0]];
  const stations=[8,9,12,13,16,17,20,21].map((node,i)=>({
    node,min:500,weight:5000,max:i%2?11000:14000
  }));
  return {model,stations,budget:12000,fraction:0.13};
}

function requireCargo(test,message) {
  if (!test) throw new RangeError(message);
}

/** Construct a conventional FEM input. Positive cargo acts along negative Z. */
export function loaded(model,stations,weights) {
  return {...model,loads:[...model.loads,...stations.map(({node},i)=>[node,0,0,-weights[i]])]};
}

// Traverse the piecewise linear optimum for one signed objective.
// Donors are exhausted in increasing order, receivers in decreasing order.
function extreme(start,coeff,stations,budget,threshold) {
  const order=stations.map((_,i)=>i).sort((a,b)=>coeff[a]-coeff[b] || a-b);
  const weights=stations.map(s=>s.weight);
  let lo=0,hi=order.length-1,moved=0,value=start;
  let crossing=start>=threshold?{moved,weights:weights.slice()}:null;
  let capped=null;
  while(lo<hi){
    const a=order[lo], b=order[hi], gain=coeff[b]-coeff[a];
    if(gain<=0)break;
    const supply=weights[a]-stations[a].min, room=stations[b].max-weights[b];
    const step=Math.min(supply,room);
    function at(amount) {
      const w=weights.slice();
      w[a]-=amount;
      w[b]+=amount;
      return {moved:moved+amount,weights:w,value:value+gain*amount};
    }
    if(!capped && moved+step>=budget)capped=at(Math.max(0,budget-moved));
    if(!crossing && value+gain*step>=threshold){
      crossing=at(Math.min(step,Math.max(0,(threshold-value)/gain)));
    }
    if(crossing && capped)break;
    value+=gain*step;
    moved+=step;
    weights[a]-=step;
    weights[b]+=step;
    if(supply<=room)lo++;
    if(room<=supply)hi--;
  }
  return {limit:capped??{moved,weights,value},crossing};
}

/** @param {{model:object,stations:Station[],budget:number,fraction:number}} input */
export function envelope({model,stations,budget,fraction}) {
  requireCargo(Array.isArray(stations)&&stations.length>=2&&stations.length<=64,'Choose 2–64 stations');
  requireCargo(Number.isFinite(budget)&&budget>=0&&budget<=1e12,'Invalid transfer budget');
  requireCargo(Number.isFinite(fraction)&&fraction>0&&fraction<=1,'Invalid yield fraction');
  const system=assemble(model);
  requireCargo(model.loads.length+stations.length<=8000,'Too many loads for replay');
  const used=new Set();
  for(const s of stations){
    requireCargo(s && Number.isInteger(s.node)&&s.node>=0&&s.node<model.nodes.length&&
      !used.has(s.node),'Invalid or duplicate station');
    used.add(s.node);
    requireCargo([s.min,s.weight,s.max].every(Number.isFinite)&&0<=s.min&&s.min<=s.weight&&
      s.weight<=s.max&&s.max<=1e10,'Invalid cargo bounds');
  }
  const apply=factorize(system);
  const {F,elements}=system;
  function stresses(rhs) {
    const {u}=apply(rhs);
    return elements.map(({mat,b,dof,length})=>{
      const stress=mat.E*b.reduce((sum,x,j)=>sum+x*u[dof[j]],0)/length;
      requireCargo(Number.isFinite(stress),'Nonfinite influence');
      return stress;
    });
  }
  const fixed=stresses(F);
  const columns=stations.map(({node})=>{
    const unit=new Float64Array(F.length);
    unit[3*node+2]=-1;
    return stresses(unit);
  });
  let peak=null,first=null;
  const ranges=elements.map(({mat},member)=>{
    const c=columns.map(col=>col[member]);
    const nominal=c.reduce((v,x,i)=>v+x*stations[i].weight,fixed[member]);
    const row={member,nominal};
    for(const sign of [-1,1]){
      const {limit,crossing}=extreme(sign*nominal,c.map(x=>sign*x),stations,budget,fraction*mat.yield);
      const ratio=limit.value/mat.yield;
      row[sign===1?'max':'min']=sign*limit.value;
      if(!peak||ratio>peak.ratio)peak={member,sign,ratio,stress:sign*limit.value,
        weights:limit.weights,moved:limit.moved};
      if(crossing && (!first||crossing.moved<first.moved)){
        first={member,sign,moved:crossing.moved,weights:crossing.weights};
      }
    }
    return row;
  });
  // Rebuild and solve independently of the influence prediction for each critical allocation.
  for(const witness of [peak,first].filter(Boolean)){
    const replay=solve(loaded(model,stations,witness.weights));
    const stress=replay.members[witness.member].stress;
    const target=elements[witness.member].mat.yield*fraction;
    const predicted=witness===peak?peak.stress:
      witness.moved===0?ranges[witness.member].nominal:witness.sign*target;
    requireCargo(Math.abs(stress-predicted)<=1e-3+1e-7*Math.abs(predicted),'Replay disagreement');
    witness.replayStress=stress;
    witness.residual=replay.residual;
  }
  return {ranges,peak,first};
}
