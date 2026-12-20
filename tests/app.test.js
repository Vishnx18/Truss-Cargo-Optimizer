import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';

// Test the built script in a minimal DOM adapter. Browser layout needs a real browser.
test('built UI events, file contents, editor error recovery and view state',async()=>{
  execFileSync(process.execPath,['scripts/build.js']);
  const html=readFileSync('dist/Truss-Cargo-Optimizer.html','utf8');
  const ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(x=>[x[1],{}]));
  const modelField={}, links=[];
  const calls=[];
  const ctx=new Proxy({},{get:(_,name)=>(...args)=>{calls.push([name,...args]);}});
  const canvas={clientWidth:840,clientHeight:550,getContext:()=>ctx,setPointerCapture(){}};
  Object.assign(ids.example,{selectedIndex:0,selectedOptions:[{textContent:'Space cantilever'}]});
  ids.member={replaceChildren(...items){this.items=items;},
    set selectedIndex(i){this.value=this.items[i].value;}};
  ids.amp.value=85;ids.ghost.checked=true;
  Object.assign(ids.editor,{showModal(){this.open=true;},close(){this.open=false;}});
  const document={getElementById:k=>ids[k],querySelector:k=>k==='canvas'?canvas:modelField,
    createElement:()=>({click(){links.push(this);}})};
  runInNewContext('"use strict";\n'+html.split('<script type="module">')[1].split('</script>')[0],{
    document,window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},
    Option:class{constructor(text,value){this.value=value;}},
    URL:{createObjectURL:b=>b,revokeObjectURL(){}},Blob,setTimeout:fn=>fn()
  });
  assert.match(ids.metrics.innerHTML,/6.7845/);
  const first=calls.filter(r=>r[0]==='lineTo');
  calls.length=0;
  canvas.onpointerdown({clientX:0,clientY:0,pointerId:1});
  canvas.onpointermove({clientX:60,clientY:80});
  assert.notDeepEqual(first,calls.filter(r=>r[0]==='lineTo'));
  ids.example.selectedIndex=2;ids.example.onchange();
  ids.load.value=2;ids.load.oninput();
  assert.match(ids.metrics.innerHTML,/0\.2</);
  for(const k of ['json','csv','nodal']) ids[k].onclick();
  assert.equal(JSON.parse(await links[0].href.text()).result.members[0].force,20000);
  assert.match(await links[1].href.text(),/20000000,20000/);
  assert.match(await links[2].href.text(),/0.0002/);
  ids.edit.onclick();
  const bad=JSON.parse(modelField.value);bad.fixed.pop();
  modelField.value=JSON.stringify(bad);ids.apply.onclick();
  assert.equal(ids.editor.open,true);assert.match(ids.error.textContent,/Singular/);
  modelField.value=readFileSync('examples/pyramid.json','utf8');ids.apply.onclick();
  assert.equal(ids.editor.open,false);assert.match(ids.metrics.innerHTML,/0\.27557/);
  Object.assign(ids.study,{showModal(){this.open=true;},close(){this.open=false;}});
  ids.threshold.value=13;ids.budget.value=12;ids.cargo.onclick();
  assert.match(ids.limit.textContent,/7.2495/);
  ids.cross.onclick();assert.match(ids.detail.innerHTML,/32.5 MPa/);
  ids.cargo.onclick();ids.replay.onclick();assert.match(ids.detail.innerHTML,/34.984 MPa/);
});
