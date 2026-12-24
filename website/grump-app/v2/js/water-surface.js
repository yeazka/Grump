'use strict';
// The supplied tactile liquid shader, fitted to the complete water notch.
(() => {
  const canvases=[document.querySelector('#v-waternotice .water-surface'),document.querySelector('#v-water .water-surface')];
  const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs=`precision mediump float;
uniform vec2 u_res;uniform float u_time,u_level,u_tilt,u_slosh;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.;a*=.5;}return v;}
void main(){vec2 uv=gl_FragCoord.xy/u_res;float x=uv.x*u_res.x/u_res.y,t=u_time;
float amp=.012+u_slosh*.045;
float surf=u_level+u_tilt*(uv.x-.5)*.34+amp*sin(x*5.1+t*4.6)+amp*.62*sin(x*9.7-t*6.8+1.7)+amp*.38*sin(x*14.3+t*8.9+4.2);
float d=surf-uv.y;vec3 col=mix(vec3(.012,.024,.04),vec3(.03,.065,.10),uv.y);
float inside=smoothstep(0.,.012,d),depth=clamp(d/max(u_level,.001),0.,1.);
vec3 liq=mix(vec3(0.,.75,.88),vec3(.015,.11,.31),depth);
liq*=.8+.42*fbm(vec2(x*4.2,(uv.y+t*.14)*4.2));
liq+=vec3(.02,.25,.35)*pow(max(0.,d*3.),1.5)*u_slosh;
col=mix(col,liq,inside);col+=vec3(.35,.8,.95)*exp(-abs(d)*80.)*.65;
col+=vec3(.7,.95,1.)*exp(-abs(d)*220.)*.3;
vec2 e=uv*(1.-uv);col*=.55+.45*pow(e.x*e.y*16.,.22);
gl_FragColor=vec4(col,1.);}`;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const surfaces=[null,null];
  function surfaceFor(index){
    if(surfaces[index])return surfaces[index];
    const canvas=canvases[index];
    if(!canvas)return null;
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
    if(!gl)return null;
    const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return gl.getShaderParameter(s,gl.COMPILE_STATUS)?s:null;};
    const vertex=shader(gl.VERTEX_SHADER,vs),fragment=shader(gl.FRAGMENT_SHADER,fs);
    if(!vertex||!fragment)return null;
    const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    gl.useProgram(program);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const point=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(point);gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
    return surfaces[index]={canvas,gl,uniforms:Object.fromEntries(['u_res','u_time','u_level','u_tilt','u_slosh'].map(name=>[name,gl.getUniformLocation(program,name)]))};
  }
  let frame=0,last=0,level=.56,slosh=.4,tilt=0,target=0,gulp=0;
  const active=()=>curKey==='waternotice'?surfaceFor(0):curKey==='water'?surfaceFor(1):null;
  function draw(now){
    frame=0;const surface=active();if(!surface||document.hidden||reduced.matches)return;
    const dt=Math.min(.05,(now-last)/1000||.016);last=now;
    slosh*=Math.exp(-1.5*dt);gulp*=Math.exp(-1.1*dt);tilt+=(target-tilt)*Math.min(1,dt*5);
    level+=((.56-.36*gulp)-level)*Math.min(1,dt*5.5);
    const {canvas,gl,uniforms:u}=surface,dpr=Math.min(devicePixelRatio||1,1.5);
    const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
    gl.uniform2f(u.u_res,w,h);gl.uniform1f(u.u_time,now/1000);gl.uniform1f(u.u_level,level);
    gl.uniform1f(u.u_tilt,tilt);gl.uniform1f(u.u_slosh,slosh);gl.drawArrays(gl.TRIANGLES,0,3);
    frame=requestAnimationFrame(draw);
  }
  function start(){if(!frame&&!reduced.matches&&active())frame=requestAnimationFrame(draw);}
  function pulse(){gulp=1;slosh=Math.min(1.4,slosh+.7);start();}
  island.addEventListener('pointermove',event=>{
    if(!active())return;
    const rect=island.getBoundingClientRect(),x=(event.clientX-rect.left)/Math.max(1,rect.width);
    target=Math.max(-1,Math.min(1,(x-.5)*2));slosh=Math.min(1.4,slosh+.03);start();
  },{passive:true});
  island.addEventListener('pointerleave',()=>{target=0;});
  document.addEventListener('visibilitychange',start);
  window.waterSurface={start,pulse};
})();
