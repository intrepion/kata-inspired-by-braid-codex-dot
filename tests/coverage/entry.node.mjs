import test from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../../src/engine.ts';

test('actual entry focus pause clears held movement, rewind restores prior time, and autosave survives failed writes',async()=>{
 const events={},docEvents={},nodes=new Map(),frames=[],audioEvents=[];
 let stored, writesDenied=false, audio;
 const noop=()=>{};
 const gradient={addColorStop:noop};
 const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>o[k]??noop});
 const make=()=>{const classes=new Set();return {children:[],dataset:{},style:{},attrs:{},handlers:{},
   classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle(k,v){(v?classes.add:classes.delete).call(classes,k);}},
   addEventListener(n,f){this.handlers[n]=f;},replaceChildren(){this.children=[];},append(...c){this.children.push(...c);},
   getContext:()=>ctx,setPointerCapture(id){this.capture=id;},setAttribute(k,v){this.attrs[k]=v},
   click(){this.handlers.click?.();}
 };};
 const el=id=>{if(!nodes.has(id))nodes.set(id,make());return nodes.get(id);};
 const right=make();right.dataset.hold='right';
 class AudioContext{
   currentTime=0;destination={};
   constructor(){audio=this;}
   async resume(){audioEvents.push('resume');}
   createGain(){return {connect:noop,gain:{setValueAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop}};}
   createOscillator(){return {frequency:{value:0},connect:noop,start(){audioEvents.push(this.frequency.value)},stop:noop};}
 }
 const document={getElementById:el,createElement:make,
   querySelectorAll:s=>s==='[data-hold]'?[right]:s==='.held'&&right.classList.contains('held')?[right]:[],
   addEventListener:(n,f)=>docEvents[n]=f};
 Object.assign(globalThis,{document,window:{addEventListener:(n,f)=>events[n]=f},
   AudioContext, matchMedia:()=>({matches:true}),requestAnimationFrame:f=>frames.push(f),
   localStorage:{getItem:()=>'{malformed',setItem(k,v){assert.equal(k,'hours-we-keep-v1');if(writesDenied)throw Error('denied');stored=v;}}
 });
 // Start the fixture clock at zero; process startup time must not determine
 // whether the autosave interval is exercised.
 Object.defineProperty(globalThis,'performance',{value:{now:()=>0},configurable:true});
 await import('../../src/main.ts');
 const overlay=el('overlay'), button=()=>overlay.children.at(-1);
 const state=()=>Engine.restore(stored).state;
 let now=performance.now();
 const tick=(num=1)=>{for(let i=0;i<num;i++){const f=frames.shift();assert.ok(f);f(now+=17);}};
 const key=(type,code)=>docEvents[type]({code,preventDefault:noop});
 assert.match(el('notice').textContent,/unreadable save/);
 assert.equal(button().textContent,'Enter the garden');
 right.handlers.pointerdown({pointerId:1,preventDefault:noop});
 assert.equal(right.capture,undefined,'intro must not capture movement');

 button().click();assert.equal(overlay.classList.contains('hidden'),true);
 const original=state();
 el('sound').click();assert.equal(el('sound').attrs['aria-pressed'],'true');
 right.handlers.pointerdown({pointerId:7,preventDefault:noop});
 tick(10);events.pagehide();assert.ok(state().player.x>original.player.x);assert.equal(right.capture,7);
 assert.ok(audioEvents.includes(196));
 events.blur();assert.equal(button().textContent,'Resume');assert.equal(right.classList.contains('held'),false);
 const paused=state();tick(8);events.pagehide();assert.deepEqual(state(),paused);
 button().click();key('keydown','KeyR');audio.currentTime=2;tick(2);events.pagehide();
 assert.ok(state().time<paused.time);assert.ok(audioEvents.includes(246.94*.5));
 key('keyup','KeyR');
 document.hidden=true;docEvents.visibilitychange();assert.equal(button().textContent,'Resume');
 writesDenied=true;events.pagehide();assert.match(el('notice').textContent,/Storage unavailable/);
 writesDenied=false;el('restart').click();
 assert.equal(state().time,0);assert.equal(overlay.classList.contains('hidden'),true);
 el('sound').click();assert.equal(el('sound').attrs['aria-pressed'],'false');

 // A canceled touch must not keep walking; an auto-repeat from a released
 // physical key must not start moving in the next run.
 right.handlers.pointerdown({pointerId:9,preventDefault:noop});
 tick(5);events.pagehide();
 const walking=state().player.x;
 assert.ok(walking>original.player.x);
 right.handlers.pointercancel({pointerId:9});
 assert.equal(right.classList.contains('held'),false);
 tick(22);events.pagehide();
 const settled=state().player.x;
 docEvents.keydown({code:'KeyD',repeat:true,preventDefault:noop});
 tick(12);events.pagehide();
 assert.equal(state().player.x,settled);
 key('keydown','KeyD');tick(8);events.pagehide();
 assert.ok(state().player.x>settled);
 key('keyup','KeyD');

 // Escape pauses only once per physical key press. The explicit pause
 // control resumes the same journey, and merely becoming visible is inert.
 key('keydown','Escape');
 assert.equal(button().textContent,'Resume');
 docEvents.keydown({code:'Escape',repeat:true,preventDefault:noop});
 document.hidden=false;docEvents.visibilitychange();
 assert.equal(button().textContent,'Resume');
 el('pause').click();
 assert.equal(overlay.classList.contains('hidden'),true);

 // A full interval on the fixture clock must save without pagehide.
 const beforeAutosave=state().time;
 tick(70);
 assert.ok(state().time>beforeAutosave);

});
