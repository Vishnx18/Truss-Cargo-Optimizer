const steel = {E:200e9,area:0.001,yield:250e6};
const clamp = i=>[0,1,2].map(k=>[i,k]);
export function bridge(n=5) {
  const nodes=[],bars=[];
  const add=(i,j,t=0)=>bars.push([i,j,t]);
  for (let h=0;h<=n;h++) {
    const i=4*h;
    for(const [y,z] of [[-1,0],[1,0],[1,2],[-1,2]]) nodes.push([2*h,y,z]);
    for(let k=0;k<4;k++) {
      const j=(k+1)%4;
      add(i+k,i+j,1);
      if(h) {
        add(i+k-4,i+k);
        add(i+k-4,i+j,1);
        add(i+j-4,i+k,1);
      }
    }
    add(i,i+2,1);
  }
  return {nodes,bars,materials:[{...steel,area:0.002},{...steel}],fixed:[0,1,2,3].flatMap(clamp),
    loads:[[4*n,0,0,-18000],[4*n+1,0,0,-12000]]};
}
export function pyramid() {
  return {nodes:[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[0,0,2]],
    bars:[0,1,2,3].map(i=>[i,4,0]),materials:[{...steel}],
    fixed:[0,1,2,3].flatMap(clamp),loads:[[4,0,0,-60000]]};
}
export function bar() {
  return {nodes:[[0,0,0],[2,0,0]],bars:[[0,1,0]],materials:[{...steel}],
    fixed:[...clamp(0),[1,1],[1,2]],loads:[[1,10000,0,0]]};
}
export function chain(n) {
  const m=bar();
  m.nodes=Array.from({length:n+1},(_,i)=>[2*i/n,0,0]);
  m.fixed=[[0,0],...m.nodes.flatMap((_,i)=>[[i,1],[i,2]])];
  m.bars=m.nodes.slice(1).map((_,i)=>[i,i+1,0]);
  m.loads[0][0]=n;
  return m;
}
