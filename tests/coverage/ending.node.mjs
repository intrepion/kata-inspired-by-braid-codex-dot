import test from 'node:test';
import assert from 'node:assert/strict';
import {Engine,LEVELS} from '../../src/engine.ts';

test('a restored completed final hour can show the ending and start a fresh saved journey',async()=>{
 const last=new Engine(LEVELS.length-1);
 for(const m of last.level.memories)last.memories.add(m.id);
 last.bell=!!last.level.bell;
 last.state.player.x=922;
 last.tick({});
 assert.equal(last.complete,true);
 let raw=last.serialize();
 const elements=new Map(),make=()=>({children:[],classList:{remove(){},add(){}},
   replaceChildren(){this.children=[];},append(...c){this.children.push(...c);},
   addEventListener(n,f){this[n]=f;},getContext:()=>({})});
 const document={getElementById(id){if(!elements.has(id))elements.set(id,make());return elements.get(id);},
   createElement:make, querySelectorAll:()=>[],addEventListener(){}};
 Object.assign(globalThis,{document,window:{addEventListener(){}},requestAnimationFrame(){},
   localStorage:{getItem:()=>raw,setItem(_,v){raw=v;}}});
 await import('../../src/main.ts');
 const panel=document.getElementById('overlay');
 const next=()=>panel.children.at(-1);
 assert.equal(next().textContent,'Continue journey');
 next().click();assert.equal(next().textContent,'Light the observatory');
 next().click();assert.match(panel.children[1].textContent,/You kept the light/);
 assert.equal(Engine.restore(raw).complete,true);
 next().click();assert.equal(next().textContent,'Enter the garden');
 const fresh=Engine.restore(raw);
 assert.equal(fresh.index,0);assert.equal(fresh.complete,false);assert.equal(fresh.memories.size,0);
});
