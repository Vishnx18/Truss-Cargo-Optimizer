/** @typedef {{nodes:number[][],bars:number[][],materials:{E:number,area:number,yield:number}[],fixed:number[][],loads:number[][]}} Model */
const check = (condition, message) => {
  if (!condition) throw new RangeError(message);
};
const finite = Number.isFinite;
const indexIn = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
const vector = n => new Float64Array(n);
const norm = a => Math.hypot(...a);
const dot = (a,b) => a.reduce((s,x,i) => s + x*b[i], 0);

function validate(m) {
  for (const [key,min,max] of [
    ['nodes',2,1000], ['bars',1,8000], ['materials',1,8000],
    ['loads',0,8000], ['fixed',0,3000]
  ]) {
    const list = m?.[key];
    check(Array.isArray(list) && list.length>=min && list.length<=max,
          key+' requires '+min+' to '+max+' entries');
  }
  const id = i => indexIn(i,m.nodes.length);
  const tuple = (a,n) => Array.isArray(a) && a.length===n && a.every(finite);
  m.nodes.forEach((a,i) => check(tuple(a,3) && a.every(x=>Math.abs(x)<=1e8),'Invalid XYZ at node '+i));
  m.materials.forEach((a,i) => check(a && [a.E,a.area,a.yield].every(v =>
    finite(v) && v>=1e-16 && v<=1e16),'Invalid E, area or yield at material '+i));
  m.fixed.forEach(a=>check(tuple(a,2) && id(a[0]) && indexIn(a[1],3),'Invalid restraint [node,axis]'));
  m.loads.forEach(a=>check(tuple(a,4) && id(a[0]) && a.every(x=>Math.abs(x)<=1e18),'Invalid load [node,Fx,Fy,Fz]'));
  m.bars.forEach((a,i)=>check(tuple(a,3) && id(a[0]) && id(a[1]) &&
    indexIn(a[2],m.materials.length),'Invalid connectivity at member '+i));
}

/** Rank-one representation of T^T k_local T. */
export function element(m,[i,j,t]) {
  const delta = m.nodes[j].map((x,k)=>x-m.nodes[i][k]);
  const length = norm(delta);
  check(length>1e-10,'Zero or very short member '+i+'–'+j);
  const n = delta.map(v=>v/length);
  const mat = m.materials[t];
  return {length,mat, k:mat.E*mat.area/length,
    b:[...n.map(v=>-v),...n], dof:[3*i,3*i+1,3*i+2,3*j,3*j+1,3*j+2]};
}

/** @param {Model} m */
export function assemble(m) {
  validate(m);
  const size = 3*m.nodes.length;
  const K = Array.from({length:size},()=>new Map());
  const F = vector(size);
  for (const [i,...f] of m.loads) f.forEach((v,k)=>F[3*i+k]+=v);
  const locked = new Set(m.fixed.map(([i,k])=>3*i+k));
  const free = K.map((_,i)=>i).filter(i=>!locked.has(i));
  const elements = m.bars.map(bar=>element(m,bar));
  for (const {k,b,dof} of elements) {
    for (let a=0;a<6;a++) for (let c=a;c<6;c++) {
      const i=dof[a], j=dof[c], v=k*b[a]*b[c];
      if (!v) continue;
      const sum=(K[i].get(j)??0)+v;
      K[i].set(j,sum);
      if (i!==j) K[j].set(i,sum);
    }
  }
  return {K,F,free,elements};
}

// Symmetric diagonal equilibration followed by sparse LDLᵀ elimination.
// Each map stores the active upper row, then the corresponding column of L.
export function factorSolve(system) {
  return factorize(system)(system.F);
}

export function factorize({K,free}) {
  const idx = new Map(free.map((v,i)=>[v,i]));
  const singular = i=>'Singular or nearly singular model near node '+
    Math.floor(free[i]/3)+' axis '+'XYZ'[free[i]%3]+'. Check bracing and restraints.';
  const d = free.map((v,i)=>{
    const a=K[v].get(v);
    check(a>0,singular(i));
    return Math.sqrt(a);
  });
  const A = free.map((v,i)=>{
    const row=new Map();
    for (const [w,val] of K[v]) {
      const j=idx.get(w);
      if (j>=i && val) row.set(j,val/d[i]/d[j]);
    }
    return row;
  });
  const pivots=vector(free.length);
  let minPivot=1, fill=0, work=0;
  for (let i=0;i<A.length;i++) {
    const row=A[i], p=row.get(i);
    check(p>1e-12 && finite(p),singular(i));
    minPivot=Math.min(minPivot,p);
    row.delete(i);
    fill+=row.size;
    work+=row.size**2;
    check(work<=4e7,'Excessive factor fill. Reorder nodes or use a smaller model.');
    for (const [j,a] of row) {
      const l=a/p;

      for (const [k,b] of row) if (k>=j) A[j].set(k,(A[j].get(k)??0)-l*b);
    }
    pivots[i]=p;
    for (const [j,a] of row) row.set(j,a/p);
  }
  return function substitute(F) {
    check(F?.length===K.length && F.every(finite),'Invalid right-hand side');
    const y=free.map((v,i)=>F[v]/d[i]);
    for (let i=0;i<A.length;i++) {
      for (const [j,l] of A[i]) y[j]-=l*y[i];
      y[i]/=pivots[i];
    }
    const u=vector(F.length);
    for (let i=A.length-1;i>=0;i--) {
      for (const [j,l] of A[i]) y[i]-=l*y[j];
      u[free[i]]=y[i]/d[i];
    }
    return {u,minPivot:free.length?minPivot:null,fill};
  };
}

const triples = a=>Array.from({length:a.length/3},(_,i)=>Array.from(a.slice(3*i,3*i+3)));
/** @param {Model} model @param {number} scale */
export function solve(model, scale=1) {
  check(finite(scale) && Math.abs(scale)<=1e6,'Invalid load multiplier');
  const system=assemble(model);
  const {K,F,free,elements}=system;
  F.forEach((x,i)=>F[i]=x*scale);
  const {u,minPivot,fill}=factorSolve(system);
  const r=vector(F.length);
  K.forEach((row,i)=>{
    r[i]=-F[i];
    for (const [j,v] of row) r[i]+=v*u[j];
  });
  const residual=norm(free.map(i=>r[i]));
  check(finite(residual) && residual<=1e-7*Math.max(norm(F),1e-12),
    'Large residual. Check conditioning, geometry and units.');
  free.forEach(i=>r[i]=0);
  const members=elements.map(({b,dof,length,mat})=>{
    const strain=dot(b,dof.map(i=>u[i]))/length;
    const stress=mat.E*strain;
    const force=stress*mat.area;
    const fos=stress===0?null:mat.yield/Math.abs(stress);
    check([strain,stress,force,fos??0].every(finite),'Numerical range exceeded');
    return {length,strain,stress,force,fos};
  });
  const balance=[0,0,0], moment=[0,0,0];
  model.nodes.forEach((x,i)=>{
    const f=x.map((_,k)=>F[3*i+k]+r[3*i+k]);
    for (let k=0;k<3;k++) {
      const a=(k+1)%3,b=(k+2)%3;
      balance[k]+=f[k];
      moment[k]+=x[a]*f[b]-x[b]*f[a];
    }
  });
  const displacement=triples(u), reaction=triples(r);
  const energy=dot(u,F)/2;
  check([...r,...u,...balance,...moment,energy].every(finite),'Nonfinite result');
  return {displacement,reaction,applied:triples(F),members,energy,balance,moment,residual,
    freeDOF:free.length,minPivot,fill,nnz:K.reduce((n,row)=>n+row.size,0)};
}

export function csv(result) {
  const rows=[['member','length_m','strain','stress_Pa','axial_N','yield_ratio']];
  result.members.forEach(({length,strain,stress,force,fos},i)=>rows.push([i,length,strain,stress,force,fos]));
  return rows.map(a=>a.join(',')).join('\r\n')+'\r\n';
}
export function nodeCSV(result) {
  const rows=[['node','ux_m','uy_m','uz_m','Rx_N','Ry_N','Rz_N','Fx_N','Fy_N','Fz_N']];
  result.displacement.forEach((u,i)=>rows.push([i,...u,...result.reaction[i],...result.applied[i]]));
  return rows.map(a=>a.join(',')).join('\r\n')+'\r\n';
}
