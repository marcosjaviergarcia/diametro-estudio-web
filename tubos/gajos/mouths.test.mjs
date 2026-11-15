import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,bounds,point,template,add,dot} from './geometry.mjs';
import {printDocument,svgDocument} from './artwork.mjs';
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const direction=n=>Math.atan2(n[0],n[2]);
for(const [diameter,radius,angle,pieceCount] of [[50,75,90,3],[50,75,90,2],[50,75,90,1],[50,100,45,5],[100,150,180,2],[300,150.001,180,24],[10,10000,.01,24]]){
 test(`Gajos de la captura: bocas, juntas y congruencia ${diameter}/${radius}/${angle}/${pieceCount}`,()=>{
  const r=calculate({diameter,radius,angle,pieceCount,mode:'mouths'}),base=r.pieces[0],firstNormal=add(base.t,base.q.map(v=>v*base.tan)),last=r.pieces.at(-1),lastNormal=add(last.t,last.q.map(v=>-v*last.tan));
  assert.equal(r.pieces.length,pieceCount);assert.equal(r.joints,pieceCount-1);assert.equal(r.connections.length,pieceCount-1);assert.equal(r.adapters.length,0);
  near(direction(firstNormal),0);near(direction(lastNormal),angle*Math.PI/180);
  near(r.mouthAngle,angle);near(r.axisAngle,angle-angle/pieceCount);near(r.beta*180/Math.PI,angle/(2*pieceCount));
  const center=[radius,0,0],v=radius/Math.cos(r.beta);
  near(base.origin[0],radius-v);near(base.origin[2],0);
  near(r.end[0],radius-v*Math.cos(r.alpha));near(r.end[2],v*Math.sin(r.alpha));
  for(const p of r.pieces){
   assert.ok(!p.squareStart&&!p.squareEnd);assert.deepEqual(template(p),template(base));
   near(p.length,2*radius*Math.tan(r.beta));near(p.min,2*(radius-diameter/2)*Math.tan(r.beta));near(p.max,2*(radius+diameter/2)*Math.tan(r.beta));
   near(Math.hypot(...p.origin.map((x,k)=>x-center[k])),v);
   for(const s of template(p).samples){
    const a=point(p,s.theta,s.lo),b=point(p,s.theta,s.hi);
    near(Math.hypot(...b.map((x,k)=>x-a[k])),s.upper-s.lower);
    near(dot(add(p.t,p.q.map(x=>x*p.tan)),a.map((x,k)=>x-p.origin[k])),0);
    near(dot(add(p.t,p.q.map(x=>-x*p.tan)),b.map((x,k)=>x-p.origin[k])),p.length);
    if(!p.last){const next=r.pieces[p.id],other=point(next,s.theta,bounds(next,s.theta)[0]);other.forEach((x,k)=>near(x,b[k]));}
   }
   const svg=svgDocument(p);assert.ok(svg.includes('mm"'));assert.ok(svg.includes('data-edge="a"')&&svg.includes('data-edge="b"'));
   if(pieceCount===3)assert.ok(printDocument(r,p).includes('Repetir 3 gajos completos'));
  }
 });
}
test('Cantidad de gajos es independiente de uniones; dominio validado',()=>{
 const base={diameter:50,radius:75,angle:90,mode:'mouths'};
 for(const pieceCount of [0,25,1.5,NaN,undefined])assert.throws(()=>calculate({...base,pieceCount}));
 assert.throws(()=>calculate({...base,pieceCount:1,angle:180}));
 const r=calculate({...base,pieceCount:3,joints:20});assert.equal(r.pieces.length,3);assert.equal(r.joints,2);
});
