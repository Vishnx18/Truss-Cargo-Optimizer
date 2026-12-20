import {readFileSync,writeFileSync} from 'node:fs';
import {solve,csv,nodeCSV} from './solver.js';
try {
  const [file,out]=process.argv.slice(2);
  if(!file) throw Error('Usage: node src/cli.js model.json [output-prefix]');
  const model=JSON.parse(readFileSync(file,'utf8'));
  const result=solve(model);
  if(out) {
    writeFileSync(out+'-members.csv',csv(result));
    writeFileSync(out+'-nodes.csv',nodeCSV(result));
  }
  console.log(JSON.stringify(result));
} catch(error) {
  console.error(JSON.stringify({error:error.message}));
  process.exitCode=1;
}
