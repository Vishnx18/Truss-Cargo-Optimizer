import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=name=>readFileSync('src/'+name,'utf8');
const source=['solver','models','transfer','viewer','app'].map(name=>read(name+'.js')
  .replace(/^import .*;$/gm,'').replace(/^export /gm,'')).join('\n');
const html=read('index.html')
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace('<script type="module" src="./app.js"></script>',()=>'<script type="module">'+source+'</script>');
mkdirSync('dist',{recursive:true});
writeFileSync('dist/Truss-Cargo-Optimizer.html',html);
