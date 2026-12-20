// Orthographic orbit camera. Only the drawn geometry uses the amplification.
export function viewer(canvas,select) {
  const ctx=canvas.getContext('2d');
  let yaw,pitch,zoom,state,drag,edges;
  function reset(){yaw=0.51;pitch=0.43;zoom=1;}
  function draw(s=state){
    if(!s)return;
    state=s;
    const {model:m,result:r,amp,i:chosen,ghost,ids}=s;
    const w=canvas.clientWidth,h=canvas.clientHeight,q=window.devicePixelRatio||1;
    canvas.width=w*q;canvas.height=h*q;ctx.scale(q,q);
    const c=Math.cos(yaw),d=Math.sin(yaw),p=Math.sin(pitch),t=Math.cos(pitch);
    function rotate([x,y,z]){
      const a=d*x-c*y;
      return [c*x+d*y,p*a-t*z,t*a+p*z];
    }
    const base=m.nodes.map(rotate);
    const moved=m.nodes.map((v,j)=>rotate(v.map((x,k)=>x+amp*r.displacement[j][k])));
    const points=base.concat(moved);
    const bounds=k=>[Math.min(...points.map(v=>v[k])),Math.max(...points.map(v=>v[k]))];
    const [l,u]=bounds(0),[a,b]=bounds(1);
    const scale=zoom*Math.min((w-80)/Math.max(1e-12,u-l),(h-220)/Math.max(1e-12,b-a));
    const project=([x,y,z])=>[w/2+scale*(x-(l+u)/2),h/2+10+scale*(y-(a+b)/2),z];
    const pos=moved.map(project),orig=base.map(project);
    function line([x,y],[X,Y],color,width){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function circle([x,y],size,color){
      ctx.beginPath();ctx.arc(x,y,size,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
    }
    for(let x=8;x<w;x+=24) for(let y=8;y<h;y+=24) circle([x,y],0.75,'#98bfd327');
    const peak=Math.max(...r.members.map(e=>Math.abs(e.stress)))||1;
    function color(stress){
      const end=stress<0?[56,154,255]:[255,130,84];
      return 'rgb('+[219,229,236].map((x,k)=>Math.round(x+Math.abs(stress)/peak*(end[k]-x))).join(',')+')';
    }
    if(ghost){
      ctx.setLineDash([4,5]);
      m.bars.forEach(([i,j])=>line(orig[i],orig[j],'#a5bec488',1.3));
      ctx.setLineDash([]);
    }
    edges=m.bars.map(([i,j],k)=>({x:pos[i],y:pos[j],k})).sort((a,b)=>a.x[2]+a.y[2]-b.x[2]-b.y[2]);
    ctx.lineCap='round';
    for(const {x,y,k} of edges){
      line(x,y,k===chosen?'#fcd969':'#0b1726',k===chosen?8:5);
      line(x,y,color(r.members[k].stress),k===chosen?4:w<600?2:3.5);
    }
    ctx.font='12px monospace';
    const fixed=new Set(m.fixed.map(x=>x[0]));
    pos.forEach(([x,y],j)=>{
      if(fixed.has(j))ctx.strokeStyle='#65ecd3',ctx.lineWidth=2,ctx.strokeRect(x-6,y-6,12,12);
      circle([x,y],4.5,'#0b2135');circle([x,y],2.7,'white');
      if(ids){ctx.fillStyle='#fff';ctx.fillText(j,x+7,y-7);}
      const [dx,dy]=rotate(r.applied[j]),len=Math.hypot(dx,dy);
      if(len){
        const X=dx/len,Y=dy/len;
        const end=[x+X*36,y+Y*36];
        line([x,y],end,'#ffdc64',2);
        for(const sign of [-1,1])line(end,[x+X*28+sign*Y*4,y+Y*28-sign*X*4],'#ffdc64',2);
      }
    });
    const center=[45,h-111];
    ['X','Y','Z'].forEach((axis,k)=>{
      const [x,y]=rotate([0,1,2].map(j=>+(j===k)));
      const col=['#ff906b','#5ae4b2','#7fc1ff'][k];
      line(center,[center[0]+x*22,center[1]+y*22],col,1.6);
      ctx.fillStyle=col;ctx.fillText(axis,center[0]+x*32-3,center[1]+y*32+4);
    });
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,pitch};
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    yaw=drag.yaw+(e.clientX-drag.x)*.008;
    pitch=Math.max(-1.57,Math.min(1.57,drag.pitch+(e.clientY-drag.y)*.008));
    draw();
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerup=e=>{
    if(!drag)return;
    const click=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5;
    drag=null;
    if(!click)return;
    let best=12,index=-1;
    for(const {x:[x,y],y:[X,Y],k} of edges){
      const u=X-x,v=Y-y,a=e.offsetX-x,b=e.offsetY-y;
      const s=Math.min(1,Math.max(0,(u*a+v*b)/(u*u+v*v||1)));
      const dist=Math.hypot(a-u*s,b-v*s);
      if(dist<=best){best=dist;index=k;}
    }
    if(index>=0)select(index);
  };
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.min(5,Math.max(.35,zoom*Math.exp(-e.deltaY*.001)));draw();};
  new ResizeObserver(()=>draw()).observe(canvas);
  return {draw,reset};
}
