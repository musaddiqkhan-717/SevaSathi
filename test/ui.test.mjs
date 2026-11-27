import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {getUI} from '../public/locales/ui.mjs';
import {enabledLanguages,languages} from '../public/locales/registry.mjs';
test('all enabled conversation packs have complete interface copy',()=>{
 const keys=Object.keys(getUI('en')).sort();
 for(const l of enabledLanguages()){
  const ui=getUI(l.id);assert.deepEqual(Object.keys(ui).sort(),keys);
  for(const k of keys)assert.ok(typeof ui[k]==='function'||(typeof ui[k]==='string'&&ui[k].trim()),`${l.id}:${k}`);
  assert.match(ui.languageHelp(enabledLanguages().length,languages.length),/23/);
 }
});
test('UI anchors are unique and controller ID lookups resolve',async()=>{
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 const app=await readFile(new URL('../public/app.mjs',import.meta.url),'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(new Set(ids).size,ids.length);
 for(const m of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(m[1]),m[1]);
 assert.match(html,/id="mic"[^>]*aria-describedby="hint"/);
 assert.match(html,/role="progressbar"[^>]*aria-valuemin="0"[^>]*aria-valuemax="100"/);
 assert.match(html,/id="languageCatalog"/);
});
