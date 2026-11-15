// Nominal planar segmented bend. R is the reference centreline circle radius.
export const add = (a,b) => a.map((v,i)=>v+b[i]);
export const mul = (a,k) => a.map(v=>v*k);
export const dot = (a,b) => a.reduce((s,v,i)=>s+v*b[i],0);
export function bounds(piece, theta, radius = piece.r) {
  const k = radius * piece.tan * Math.cos(theta);
  return [piece.squareStart ? 0 : -k, piece.length + (piece.squareEnd ? 0 : k)];
}
export function point(piece, theta, z, radius = piece.r) {
  return add(piece.origin, add(mul(piece.q, radius*Math.cos(theta)), add([0,radius*Math.sin(theta),0],mul(piece.t,z))));
}
export function calculate({diameter, radius, angle, joints, pieceCount, mode='square'}) {
  if (!['square','identical','equal-square','mouths'].includes(mode)) throw Error('Elegí un modo de fabricación válido.');
  if(mode==='mouths'){
    if(!Number.isInteger(pieceCount)||pieceCount<1||pieceCount>24)throw Error('Elegí entre 1 y 24 gajos completos iguales.');
    joints=pieceCount;
  }
  if (![diameter,radius,angle,joints].every(Number.isFinite)) throw Error('Completá todos los datos con números válidos.');
  if (diameter < 10 || diameter > 300) throw Error('El diámetro exterior debe estar entre 10 y 300 mm.');
  if (radius <= diameter/2 || radius > 10000) throw Error('R debe ser mayor que D/2 y no superar 10.000 mm.');
  if (angle <= 0 || angle > 180) throw Error('El desvío total debe ser mayor que 0° y hasta 180°.');
  if (!Number.isInteger(joints) || joints < 1 || joints > 24) throw Error('Elegí entre 1 y 24 uniones enteras.');
  if (angle/joints > 90) throw Error('Cada unión admite hasta 90° de desvío. Aumentá la cantidad de uniones.');
  const r=diameter/2, alpha=angle*Math.PI/180, delta=alpha/joints, beta=delta/2, tan=Math.tan(beta), h=radius*tan;
  const identical=mode==='identical';
  let origin=[0,0,identical?-h:0];
  let pieces=Array.from({length:joints+1},(_,j)=>{
    const first=j===0,last=j===joints,squareStart=first&&!identical,squareEnd=last&&!identical,length=squareStart||squareEnd?h:2*h;
    const t=[Math.sin(j*delta),0,Math.cos(j*delta)],q=[-Math.cos(j*delta),0,Math.sin(j*delta)];
    const cuts=(squareStart||squareEnd)?1:2;
    const piece={id:j+1,first,last,squareStart,squareEnd,r,tan,length,origin,t,q,type:identical?'Idéntico':first?'Entrada':last?'Salida':'Intermedio',min:length-cuts*r*tan,max:length+cuts*r*tan,cutA:squareStart?0:beta*180/Math.PI,cutB:squareEnd?0:beta*180/Math.PI};
    origin=add(origin,mul(t,length));return piece;
  });
  if(mode==='equal-square'){
    origin=[0,0,0];
    pieces=Array.from({length:2*joints},(_,i)=>{
      const direction=Math.floor((i+1)/2)*delta,squareStart=i%2===0;
      const t=[Math.sin(direction),0,Math.cos(direction)],q=[-Math.cos(direction),0,Math.sin(direction)];
      const piece={id:i+1,first:i===0,last:i===2*joints-1,squareStart,squareEnd:!squareStart,r,tan,length:h,origin,t,q,type:'Medio gajo igual',family:'half',min:(radius-r)*tan,max:(radius+r)*tan,cutA:squareStart?0:beta*180/Math.PI,cutB:squareStart?beta*180/Math.PI:0};
      origin=add(origin,mul(t,h));return piece;
    });
  }
  if(mode==='mouths'){
    // R remains the radius tangent to the straight axes. The mouth/joint
    // centres lie on the concentric circle R / cos(beta).
    origin=[radius-radius/Math.cos(beta),0,0];
    pieces=Array.from({length:pieceCount},(_,i)=>{
      const direction=beta+i*delta,t=[Math.sin(direction),0,Math.cos(direction)],q=[-Math.cos(direction),0,Math.sin(direction)];
      const p={id:i+1,first:i===0,last:i===pieceCount-1,squareStart:false,squareEnd:false,r,tan,length:2*h,origin,t,q,type:'Idéntico',family:'mouths',min:2*(radius-r)*tan,max:2*(radius+r)*tan,cutA:beta*180/Math.PI,cutB:beta*180/Math.PI};
      origin=add(origin,mul(t,p.length));return p;
    });
  }
  const connections=pieces.slice(0,-1).map((p,i)=>({from:p.id,to:pieces[i+1].id,kind:p.squareEnd?'square':'miter',angle:p.squareEnd?0:delta*180/Math.PI}));
  // Optional straight stubs: the same axis and matching oblique plane at each mouth.
  // Stub length is illustrative, explicitly independent from the bend radius.
  const stub=diameter+2*r*tan;
  const adapters=identical?[{...pieces[0],id:'A',type:'Recto de entrada',first:true,last:false,squareStart:true,squareEnd:false,tan:-tan,length:stub,origin:add(pieces[0].origin,mul(pieces[0].t,-stub)),min:stub-r*tan,max:stub+r*tan,cutA:0,cutB:beta*180/Math.PI},{...pieces.at(-1),id:'B',type:'Recto de salida',first:false,last:true,squareStart:false,squareEnd:true,tan:-tan,length:stub,origin, min:stub-r*tan,max:stub+r*tan,cutA:beta*180/Math.PI,cutB:0}]:[];
  return {mode,diameter,radius,angle,joints:mode==='mouths'?pieceCount-1:joints,pieceCount:pieces.length,mouthAngle:mode==='mouths'?angle:mode==='identical'?angle+delta*180/Math.PI:angle,axisAngle:mode==='mouths'?angle-delta*180/Math.PI:angle,r,alpha,delta,beta,h,circumference:Math.PI*diameter,depth:diameter*tan,total:pieces.reduce((s,p)=>s+p.length,0),arc:radius*alpha,deviation:radius*(1/Math.cos(beta)-1),end:origin,pieces,adapters,connections};
}
// All half gores use one fabrication orientation: square mouth first.
// Odd assembly positions use it directly; even positions turn the physical piece
// 180 degrees about its exterior radial line (q), reversing t and y, not q.
export function fabricationPiece(piece){
  return piece.family==='half'?{...piece,squareStart:true,squareEnd:false,cutA:0,cutB:Math.atan(piece.tan)*180/Math.PI}:piece;
}
export function template(piece) {
  piece=fabricationPiece(piece);
  const circumference=2*Math.PI*piece.r, margin=12;
  const datum=piece.squareStart?0:-Math.abs(piece.r*piece.tan);
  // Linear interpolation error <= max|f''| * step²/8, with 0.01 mm budget.
  const count=Math.max(144,4*Math.ceil(Math.PI*2*Math.sqrt(Math.abs(piece.r*piece.tan)/.08)/4));
  const samples=Array.from({length:count+1},(_,i)=>{
    const theta=i*2*Math.PI/count,[lo,hi]=bounds(piece,theta);
    return {theta,u:piece.r*theta,lo,hi,lower:margin+lo-datum,upper:margin+hi-datum};
  });
  const height=2*margin+piece.length+(piece.squareEnd?0:Math.abs(piece.r*piece.tan))-datum;
  return {samples,datum,margin,circumference,width:circumference+10,height,
    offsets:Array.from({length:13},(_,i)=>{const theta=i*Math.PI/6,[lo,hi]=bounds(piece,theta);return {degrees:i*30,u:piece.r*theta,lo,hi,length:hi-lo};})};
}
export function pageLayout(t) {
  const cols=Math.max(1,Math.ceil((t.width-10)/180)),rows=Math.max(1,Math.ceil((t.height-10)/230));
  return {cols,rows,count:cols*rows};
}
