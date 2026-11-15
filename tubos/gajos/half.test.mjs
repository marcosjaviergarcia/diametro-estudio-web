import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,bounds,point,template,pageLayout,dot,fabricationPiece} from './geometry.mjs';
import {svgDocument,printDocument} from './artwork.mjs';
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
for(const [diameter,radius,angle,joints] of [[50,75,90,3],[50,100,90,1],[50,75,45,3],[100,150,180,6],[300,150.001,180,24],[10,10000,.01,24]]){
 test(`Medios iguales: cierre, ángulo y bocas a escuadra ${diameter}/${radius}/${angle}/${joints}`,()=>{
  const input={diameter,radius,angle,joints},r=calculate({...input,mode:'equal-square'}),old=calculate(input);
  assert.equal(r.pieces.length,2*joints);assert.equal(r.connections.length,2*joints-1);
  assert.equal(r.connections.filter(c=>c.kind==='miter').length,joints);
  assert.equal(r.connections.filter(c=>c.kind==='square').length,joints-1);
  near(r.connections.reduce((s,c)=>s+c.angle,0),angle);
  near(r.total,old.total);r.end.forEach((v,k)=>near(v,old.end[k]));
  assert.equal(r.adapters.length,0);assert.ok(r.pieces[0].squareStart&&r.pieces.at(-1).squareEnd);
  for(const p of r.pieces){
   near(p.length,r.h);near(p.min,(radius-diameter/2)*Math.tan(r.beta));near(p.max,(radius+diameter/2)*Math.tan(r.beta));
   const axisIndex=Math.floor(p.id/2);near(p.t[0],Math.sin(axisIndex*r.delta));near(p.t[2],Math.cos(axisIndex*r.delta));
   for(let i=0;i<=96;i++){
    const theta=i*2*Math.PI/96,[lo,hi]=bounds(p,theta);
    assert.ok(hi>lo);if(p.first)near(lo,0);if(p.last)near(hi,p.length);
    if(!p.last){const next=r.pieces[p.id],a=point(p,theta,hi),b=point(next,theta,bounds(next,theta)[0]);a.forEach((v,k)=>near(v,b[k]));}
   }
  }
 });
 test(`Medios iguales: plantilla única congruente y 2D/3D ${diameter}/${radius}/${angle}/${joints}`,()=>{
  const r=calculate({diameter,radius,angle,joints,mode:'equal-square'}),base=template(r.pieces[0]);
  for(const p of r.pieces){
   assert.deepEqual(template(p),base);
   const pattern=fabricationPiece(p);
   assert.equal(pattern.cutA,0);near(pattern.cutB,r.beta*180/Math.PI);
   for(const s of base.samples){
    const theta=p.squareStart?s.theta:-s.theta;
    const [a,b]=bounds(p,theta);
    // Proper rigid rotation about q: t and y reverse; q does not.
    const zA=p.squareStart?s.lo:p.length-s.lo,zB=p.squareStart?s.hi:p.length-s.hi;
    near(Math.min(zA,zB),a);near(Math.max(zA,zB),b);
    const pa=point(p,theta,zA),pb=point(p,theta,zB);
    near(Math.hypot(...pa.map((v,k)=>v-pb[k])),s.upper-s.lower);
   }
   assert.ok(svgDocument(p).includes('A/B 0°/'));
   const print=printDocument(r,p),layout=pageLayout(base);
   if(layout.count<=100){assert.ok(print.includes(`Repetir ${2*joints}`));assert.equal((print.match(/class="print-page"/g)||[]).length,layout.count);}
  }
 });
}
test('Medios iguales subdividen exactamente cada intermedio del modelo existente',()=>{
 const input={diameter:50,radius:75,angle:90,joints:3},old=calculate(input),r=calculate({...input,mode:'equal-square'});
 for(let j=1;j<input.joints;j++){
  const original=old.pieces[j],a=r.pieces[2*j-1],b=r.pieces[2*j];
  for(let i=0;i<36;i++){
   const theta=i*Math.PI/18;
   for(const [p,edge] of [[a,0],[b,1]])point(p,theta,bounds(p,theta)[edge]).forEach((v,k)=>near(v,point(original,theta,bounds(original,theta)[edge])[k]));
   near(dot(a.t,b.t),1);
  }
 }
});
