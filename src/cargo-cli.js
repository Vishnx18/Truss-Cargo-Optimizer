import {readFileSync} from 'node:fs';
import {envelope,cargoExample} from './transfer.js';
try {
  const path=process.argv[2];
  const input=path?JSON.parse(readFileSync(path,'utf8')):cargoExample();
  console.log(JSON.stringify({input,...envelope(input)}));
} catch(error) {
  console.error(JSON.stringify({error:error.message}));
  process.exitCode=1;
}
