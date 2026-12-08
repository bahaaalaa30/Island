import React, { useEffect, useRef } from 'react';

type V3 = [number, number, number];
type Color = [number, number, number];

const vertexShader = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
uniform mat4 uMvp;
uniform mat4 uModel;
varying vec3 vNormal;
varying vec3 vColor;
void main() {
  gl_Position = uMvp * vec4(aPosition, 1.0);
  vNormal = mat3(uModel) * aNormal;
  vColor = aColor;
}`;
const fragmentShader = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vColor;
void main() {
  vec3 n = normalize(vNormal);
  vec3 light = normalize(vec3(-0.45, 0.85, 0.55));
  float diffuse = max(dot(n, light), 0.0);
  float shade = 0.62 + diffuse * 0.42;
  gl_FragColor = vec4(vColor * shade, 1.0);
}`;

function mat4Multiply(a: Float32Array, b: Float32Array) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function perspective(fov: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect,0,0,0, 0,f,0,0, 0,0,(far + near) * nf,-1, 0,0,2 * far * near * nf,0]);
}
function lookAt(eye: V3, center: V3, up: V3) {
  const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0]/l,v[1]/l,v[2]/l]; };
  const cross = (a: V3,b: V3): V3 => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const sub = (a: V3,b: V3): V3 => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const z=norm(sub(eye,center)), x=norm(cross(up,z)), y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]),-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]),-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]),1]);
}
function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const s=gl.createShader(type)!; gl.shaderSource(s,source); gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)||'Shader compile failed');
  return s;
}
function addTriangle(out: number[], a: V3,b: V3,c: V3,color: Color) {
  const ab:V3=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], ac:V3=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const n:V3=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
  const l=Math.hypot(...n)||1, nn=n.map(v=>v/l) as V3;
  for(const p of [a,b,c]) out.push(...p,...nn,...color);
}
function addSphere(out:number[], center:V3, scale:V3, color:Color, bands=9, segments=14) {
  for(let y=0;y<bands;y++) for(let x=0;x<segments;x++) {
    const point=(u:number,v:number):V3=>{const th=u*Math.PI*2, ph=v*Math.PI; return [center[0]+Math.cos(th)*Math.sin(ph)*scale[0],center[1]+Math.cos(ph)*scale[1],center[2]+Math.sin(th)*Math.sin(ph)*scale[2]];};
    const a=point(x/segments,y/bands),b=point((x+1)/segments,y/bands),c=point((x+1)/segments,(y+1)/bands),d=point(x/segments,(y+1)/bands);
    addTriangle(out,a,b,c,color); addTriangle(out,a,c,d,color);
  }
}
function addCone(out:number[], x:number,z:number,y:number,r:number,h:number,color:Color,sides=8) {
  const tip:V3=[x,y+h,z], base:V3[]=[];
  for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2;base.push([x+Math.cos(a)*r,y,z+Math.sin(a)*r]);}
  for(let i=0;i<sides;i++) addTriangle(out,base[i],base[(i+1)%sides],tip,color);
}
function addCylinder(out:number[],x:number,z:number,y:number,r:number,h:number,color:Color,sides=9) {
  for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2,b=(i+1)/sides*Math.PI*2;
    const p1:V3=[x+Math.cos(a)*r,y,z+Math.sin(a)*r],p2:V3=[x+Math.cos(b)*r,y,z+Math.sin(b)*r],p3:V3=[p2[0],y+h,p2[2]],p4:V3=[p1[0],y+h,p1[2]];
    addTriangle(out,p1,p2,p3,color);addTriangle(out,p1,p3,p4,color);
  }
}
function createIslandGeometry() {
  const data:number[]=[];
  addSphere(data,[0,-0.3,0],[7.7,1.1,6.2],[0.66,0.48,0.27],12,28);
  addSphere(data,[0,0.05,0],[7.15,0.95,5.7],[0.79,0.69,0.43],12,28);
  addSphere(data,[0,0.18,0],[6.45,0.88,5.05],[0.30,0.52,0.28],12,28);
  addSphere(data,[-1.4,0.65,-1.2],[2.5,1.3,2.1],[0.25,0.45,0.25],9,18);
  addSphere(data,[1.5,0.32,1.3],[2.8,0.62,2.2],[0.35,0.57,0.30],8,18);
  // Shallow lagoon and a pale sandy cove
  addSphere(data,[2.2,0.27,-0.8],[1.15,0.09,0.8],[0.22,0.67,0.72],8,18);
  addSphere(data,[-3.0,0.25,2.0],[1.7,0.08,0.55],[0.88,0.76,0.52],6,18);
  const trees:[number,number,number][]=[[-4,-2,1],[-3.6,-3.1,.85],[-2.3,-3.6,1.1],[-1,-3.8,.9],[.5,-3.6,1.05],[2.5,-2.9,.9],[4,-1.7,1.1],[4,1,.85],[2.8,3.1,1],[-2.7,3.2,.9],[-4,1.3,1.05],[-.7,1.8,.8]];
  for(const [x,z,s] of trees){addCylinder(data,x,z,.35,.13*s,.9*s,[.36,.22,.12],7);addCone(data,x,z,.75*s,.72*s,1.55*s,[.13,.39,.22],9);addCone(data,x,z,1.45*s,.53*s,1.15*s,[.19,.49,.25],9);}
  const rocks:[number,number,number][]=[[-5,-.5,.65],[-4.8,2.5,.5],[4.8,2.4,.6],[1.3,-1.8,.48],[-1.5,3.9,.55]];
  for(const [x,z,s] of rocks) addSphere(data,[x,.45*s,z],[.58*s,.48*s,.52*s],[.43,.46,.43],5,8);
  // Ocean floor and stylized distant water plane
  addSphere(data,[0,-1.65,0],[28,.22,24],[.055,.36,.49],5,24);
  return new Float32Array(data);
}

function createPlayerGeometry() {
  const data:number[]=[];
  // A simple stylized survivor: boots, tunic, arms and head.
  addSphere(data,[0,.34,0],[.24,.34,.19],[.73,.43,.24],8,12);
  addSphere(data,[0,.78,0],[.22,.25,.2],[.82,.65,.43],8,12);
  addSphere(data,[-.27,.43,0],[.09,.25,.1],[.78,.58,.38],7,10);
  addSphere(data,[.27,.43,0],[.09,.25,.1],[.78,.58,.38],7,10);
  addSphere(data,[-.11,.08,0],[.09,.16,.11],[.18,.22,.23],7,10);
  addSphere(data,[.11,.08,0],[.09,.16,.11],[.18,.22,.23],7,10);
  addSphere(data,[0,1.08,0],[.19,.2,.18],[.55,.32,.2],8,12);
  return new Float32Array(data);
}

export function Island3DPreview({ onClose }: { onClose: () => void }) {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const stickRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const canvas=canvasRef.current; if(!canvas) return;
    const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});
    if(!gl) return;
    let program:WebGLProgram;
    try {
      program=gl.createProgram()!;
      gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,vertexShader));
      gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,fragmentShader));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)||'Program link failed');
    } catch { return; }
    const vertices=createIslandGeometry(), buffer=gl.createBuffer()!;
    const playerVertices=createPlayerGeometry(), playerBuffer=gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer); gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,playerBuffer); gl.bufferData(gl.ARRAY_BUFFER,playerVertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.useProgram(program);
    const stride=9*4, pos=gl.getAttribLocation(program,'aPosition'), normal=gl.getAttribLocation(program,'aNormal'), color=gl.getAttribLocation(program,'aColor');
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,stride,0);
    gl.enableVertexAttribArray(normal);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,stride,12);
    gl.enableVertexAttribArray(color);gl.vertexAttribPointer(color,3,gl.FLOAT,false,stride,24);
    const mvpLoc=gl.getUniformLocation(program,'uMvp'), modelLoc=gl.getUniformLocation(program,'uModel');
    const model=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
    gl.uniformMatrix4fv(modelLoc,false,model);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.035,.22,.31,1);
    let raf=0, last=performance.now(), playerX=0, playerZ=1.2, inputX=0, inputZ=0;
    const keys=new Set<string>();
    const onKeyDown=(e:KeyboardEvent)=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key)){e.preventDefault();keys.add(e.key.toLowerCase());}};
    const onKeyUp=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',onKeyUp);
    const stick=stickRef.current;
    let dragging=false;
    const updateStick=(e:PointerEvent)=>{
      if(!dragging||!stick)return;
      const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      const dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.34,len=Math.hypot(dx,dy)||1,k=Math.min(1,max/len);
      inputX=dx/Math.max(1,max);inputZ=dy/Math.max(1,max);
      const knob=stick.querySelector<HTMLElement>('.island-3d-stick-knob');
      if(knob)knob.style.transform=`translate(${dx*k}px,${dy*k}px)`;
    };
    const onStickDown=(e:PointerEvent)=>{dragging=true;stick?.setPointerCapture(e.pointerId);updateStick(e);};
    const onStickMove=(e:PointerEvent)=>updateStick(e);
    const onStickUp=()=>{dragging=false;inputX=0;inputZ=0;const knob=stick?.querySelector<HTMLElement>('.island-3d-stick-knob');if(knob)knob.style.transform='translate(0,0)';};
    stick?.addEventListener('pointerdown',onStickDown);stick?.addEventListener('pointermove',onStickMove);stick?.addEventListener('pointerup',onStickUp);stick?.addEventListener('pointercancel',onStickUp);
    const draw=(now:number)=>{
      const dpr=Math.min(1.6,window.devicePixelRatio||1),w=Math.max(1,Math.floor(canvas.clientWidth*dpr)),h=Math.max(1,Math.floor(canvas.clientHeight*dpr));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const dt=Math.min(.04,(now-last)/1000);last=now;
      const keyX=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);
      const keyZ=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);
      const mx=inputX||keyX,mz=inputZ||keyZ,mag=Math.hypot(mx,mz)||1,speed=3.2;
      playerX+=mx/mag*speed*dt;playerZ+=mz/mag*speed*dt;
      const radius=Math.hypot(playerX,playerZ);if(radius>4.35){playerX=playerX/radius*4.35;playerZ=playerZ/radius*4.35;}
      // Keep the island camera fixed: movement must move the character, not spin the whole world.
      const eye:V3=[10,13,17];
      const view=lookAt(eye,[0,.1,0],[0,1,0]),proj=perspective(1.12,w/h,.1,100);
      const viewProjection=mat4Multiply(proj,view);
      gl.uniformMatrix4fv(mvpLoc,false,viewProjection);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.vertexAttribPointer(pos,3,gl.FLOAT,false,stride,0);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,stride,12);gl.vertexAttribPointer(color,3,gl.FLOAT,false,stride,24);
      gl.drawArrays(gl.TRIANGLES,0,vertices.length/9);
      // Place the survivor at the actual movement coordinates. Previously the model
      // stayed at (0,0,0), which made it appear missing while the camera orbited.
      const playerModel=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,playerX,0,playerZ,1]);
      gl.uniformMatrix4fv(modelLoc,false,playerModel);
      gl.uniformMatrix4fv(mvpLoc,false,mat4Multiply(viewProjection,playerModel));
      gl.bindBuffer(gl.ARRAY_BUFFER,playerBuffer);
      gl.vertexAttribPointer(pos,3,gl.FLOAT,false,stride,0);gl.vertexAttribPointer(normal,3,gl.FLOAT,false,stride,12);gl.vertexAttribPointer(color,3,gl.FLOAT,false,stride,24);
      gl.drawArrays(gl.TRIANGLES,0,playerVertices.length/9);
      gl.uniformMatrix4fv(modelLoc,false,model);
      raf=requestAnimationFrame(draw);
    };
    raf=requestAnimationFrame(draw);
    return ()=>{
      cancelAnimationFrame(raf);window.removeEventListener('keydown',onKeyDown);window.removeEventListener('keyup',onKeyUp);
      stick?.removeEventListener('pointerdown',onStickDown);stick?.removeEventListener('pointermove',onStickMove);stick?.removeEventListener('pointerup',onStickUp);stick?.removeEventListener('pointercancel',onStickUp);
      gl.deleteBuffer(buffer);gl.deleteBuffer(playerBuffer);gl.deleteProgram(program);
    };
  },[]);
  return <div className="island-3d-preview">
    <canvas ref={canvasRef} aria-label="مشهد ثلاثي الأبعاد للجزيرة" />
    <div className="island-3d-title"><strong>Island 3D</strong><span>المشهد الأول · جزيرة مجهولة</span></div>
    <button type="button" className="island-3d-close" onClick={onClose}>رجوع للنسخة الحالية ×</button>
    <div className="island-3d-controls" aria-label="أدوات الحركة">
      <div ref={stickRef} className="island-3d-stick" aria-label="عصا تحكم للحركة"><span className="island-3d-stick-knob" /></div>
      <span className="island-3d-control-help">حرّك الشخصية · الأسهم أو WASD</span>
    </div>
    <div className="island-3d-hint">نموذج حركة ثلاثي الأبعاد أولي</div>
  </div>;
}
