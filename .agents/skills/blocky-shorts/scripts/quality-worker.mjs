import fs from 'node:fs';
import path from 'node:path';
import {openDraft} from './draft-engine.mjs';
let ENGINE;
process.on('disconnect', () => process.exit(0));
process.on('message', async ({id, project, options, expr}) => {
  try {
    if (project) {
      const story = JSON.parse(fs.readFileSync(path.join(project,'story.json'),'utf8'));
      ENGINE = await openDraft(project, options.fps || story.fps || 30, options.scale || 1, options.opening, 'quality');
      process.send({id, value:true});
    } else {
      // Expressions supplied only by the local driver, identical to browser evaluation.
      process.send({id, value:eval(expr)});
    }
  } catch (error) { process.send({id,error:error.stack || String(error)}); }
});
