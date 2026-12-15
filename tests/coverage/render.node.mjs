import test from 'node:test';
import assert from 'node:assert/strict';
import {Engine, LEVELS} from '../../src/engine.ts';
import {render} from '../../src/render.ts';

test('all scenes render their goal labels without mutating simulation, and motion preference freezes fireflies',()=>{
 const labels=[], dots=[];
 const gradient={addColorStop(){}};
 const context=new Proxy({
  createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
  fillText(text){labels.push(text)},
  arc(x,y,r){if(r===1.4)dots.push([x,y]);}
 },{get:(o,k)=>o[k]??(()=>{})});
 let reduced=true;
 globalThis.matchMedia=q=>{assert.equal(q,'(prefers-reduced-motion: reduce)');return {matches:reduced}};
 try{
  const draw=(e,t)=>{
   labels.length=0;dots.length=0;
   const before=structuredClone({state:e.state,history:e.history,memories:e.memories,bell:e.bell});
   render(context,e,t);
   assert.deepEqual({state:e.state,history:e.history,memories:e.memories,bell:e.bell},before);
   assert.equal(dots.length,12);
   return {text:[...labels],dots:[...dots]};
  };
  for (let i=0;i<LEVELS.length;i++){
   const e=new Engine(i);const initial=draw(e,100);
   assert.ok(initial.text.includes('MEMORIES OPEN THE WAY'));
   assert.deepEqual(draw(e,600).dots,initial.dots);
   if(e.level.bell)assert.ok(initial.text.includes('TOUCH THE BELL'));
   for (const memory of e.level.memories)e.memories.add(memory.id);
   if(e.level.bell)e.bell=true;
   const goal=draw(e,100);
   assert.ok(goal.text.includes('RETURN'));
   if(e.level.bell)assert.ok(goal.text.includes('AWAKE'));
  }
  reduced=false;
  const e=new Engine(0);
  assert.notDeepEqual(draw(e,100).dots,draw(e,600).dots);
 }finally{delete globalThis.matchMedia;}
});

test("rewind draws only the recent trail rather than every stored pose", () => {
  const e = new Engine();
  for (let i = 0; i < 241; i++) e.tick({});
  e.tick({ rewind: true });
  assert.equal(e.history.length, 240);
  const poses = [],
    gradient = { addColorStop() {} };
  const context = new Proxy(
    {
      createLinearGradient: () => gradient,
      createRadialGradient: () => gradient,
      fillRect(x, y, w, h) {
        if (this.fillStyle === "#aae3ed18") poses.push([x, y, w, h]);
      },
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  );
  const previous = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: true });
  try {
    render(context, e, 0);
    assert.equal(poses.length, 10);
    assert.ok(poses.every((p) => p[2] === 24 && p[3] === 32));
  } finally {
    if (previous) globalThis.matchMedia = previous;
    else delete globalThis.matchMedia;
  }
});
