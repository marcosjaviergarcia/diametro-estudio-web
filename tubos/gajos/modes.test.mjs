import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,bounds,point,template,pageLayout,dot,add} from './geometry.mjs';
import {svgDocument,printDocument} from './artwork.mjs';
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
for(const angle of [.01,45,90,180]) for(const joints of [1,3,24]) {
 if(angle/joints>90)continue;
 test(`Idénticos: juntas, planos, congruencia y 2D/3D A=${angle} n=${joints}`,()=>{
  const r=calculate({diameter:50,radius:75,angle,joints,mode:'identical'}),base=r.pieces[0];
  near(r.total,2*(joints+1)*r.h);near(r.pieces[0].origin[2],-r.h);
  near(Math.atan2(r.pieces.at(-1).t[0],r.pieces.at(-1).t[2]),r.alpha);
  for(const p of r.pieces){
   near(p.length,base.length);near(p.min,2*(r.radius-r.r)*Math.tan(r.beta));near(p.max,2*(r.radius+r.r)*Math.tan(r.beta));
   near(p.cutA,r.beta*180/Math.PI);near(p.cutB,p.cutA);
   const t=template(p);assert.equal(t.height,template(base).height);
   for(const sample of t.samples){
    const [lo,hi]=bounds(p,sample.theta),a=point(p,sample.theta,lo),b=point(p,sample.theta,hi);
    near(Math.hypot(...b.map((v,k)=>v-a[k])),sample.upper-sample.lower);
    near(lo,bounds(base,sample.theta)[0]);near(hi,bounds(base,sample.theta)[1]);
    assert.ok(hi>lo);assert.ok(sample.lower>=t.margin-1e-8&&sample.upper<=t.height-t.margin+1e-8);
    if(!p.last){const next=r.pieces[p.id],n=point(next,sample.theta,bounds(next,sample.theta)[0]);b.forEach((v,k)=>near(v,n[k]));}
    // Independent mouth plane normals: z + tan(beta)*q = 0 at A,
    // z - tan(beta)*q = length at B.
    near(dot(add(p.t,p.q.map(v=>v*p.tan)),a.map((v,k)=>v-p.origin[k])),0);
    near(dot(add(p.t,p.q.map(v=>-v*p.tan)),b.map((v,k)=>v-p.origin[k])),p.length);
   }
   const svg=svgDocument(p);assert.ok(svg.includes('data-datum="square"'));assert.ok(svg.includes(`width="${t.width}mm"`));
  }
 });
 test(`Adaptaciones: coincidencia de bocas sin cambio de eje A=${angle} n=${joints}`,()=>{
  const r=calculate({diameter:50,radius:75,angle,joints,mode:'identical'});
  for(const [a,b] of [[r.adapters[0],r.pieces[0]],[r.pieces.at(-1),r.adapters[1]]]) {
   near(dot(a.t,b.t),1);
   for(let i=0;i<=144;i++){
    const theta=2*Math.PI*i/144,pa=point(a,theta,bounds(a,theta)[1]),pb=point(b,theta,bounds(b,theta)[0]);
    pa.forEach((v,k)=>near(v,pb[k]));
   }
  }
  for(const p of r.adapters){const t=template(p);assert.ok(Number.isFinite(t.height));assert.ok(p.min>0);assert.ok(svgDocument(p).includes('CONSERVAR'));assert.ok(printDocument(r,p).includes('Control 50 mm'));}
 });
}
test('Compatibilidad exacta por defecto y extensión de medios gajos',()=>{
 const input={diameter:50,radius:75,angle:90,joints:3};
 assert.deepEqual(calculate(input),calculate({...input,mode:'square'}));
 const a=calculate(input),b=calculate({...input,mode:'identical'});
 for(let i=1;i<a.pieces.length;i++)a.pieces[i].origin.forEach((v,k)=>near(v,b.pieces[i].origin[k]));
 b.end.forEach((v,k)=>near(v,a.end[k]+b.h*b.pieces.at(-1).t[k]));
 assert.throws(()=>calculate({...input,mode:'bad'}));
});
test('Paginación 1:1 idénticos: cobertura y solape en dos direcciones',()=>{
 const r=calculate({diameter:300,radius:500,angle:90,joints:3,mode:'identical'});
 for(const p of [...r.pieces,...r.adapters]){
  const t=template(p),layout=pageLayout(t),html=printDocument(r,p);
  assert.ok(layout.cols*180+10>=t.width&&layout.rows*230+10>=t.height);
  assert.equal((html.match(/class="print-page"/g)||[]).length,layout.count);
  assert.ok(html.includes('width="190mm" height="240mm"'));
 }
});
