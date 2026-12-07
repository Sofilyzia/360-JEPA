const canvas = document.querySelector("#panorama");
const context = canvas.getContext("2d");
const layer = document.querySelector("#layer");
const encoder = document.querySelector("#encoder");
const hint = document.querySelector("#explorer-hint");
const modes = [...document.querySelectorAll("[data-mode]")];
const textures = new Map();
const view = {mode:"sphere", yaw:0, pitch:0, zoom:1};
let texture, activeSource, scheduled = false, mapping, frame;
const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
const wrap = n => ((n % 1) + 1) % 1;
function redraw(geometry = true) {
  if (geometry) mapping = null;
  if (!scheduled) { scheduled = true; requestAnimationFrame(paint); }
}
function paint() {
  scheduled = false;
  if (!texture) return;
  const w = Math.min(1060,Math.round(canvas.clientWidth));
  const h = Math.max(1,Math.round(w*canvas.clientHeight/canvas.clientWidth));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width=w; canvas.height=h; mapping=null; frame=null;
  }
  if (!frame) frame=context.createImageData(w,h);
  const ew=Math.min(w,h*2), eh=ew/2, ex=(w-ew)/2, ey=(h-eh)/2;
  if (!mapping) {
    mapping=new Int32Array(w*h);
    const radius=Math.min(w,h)*.48*view.zoom;
    const focal=.5*h/Math.tan((74/view.zoom)*Math.PI/360);
    const sp=Math.sin(view.pitch), cp=Math.cos(view.pitch);
    const width=texture.width, height=texture.height;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const index=y*w+x;
      let u,v;
      if(view.mode==="erp"){
        u=(x-ex)/ew; v=(y-ey)/eh;
        if(u<0||u>=1||v<0||v>=1){mapping[index]=-1;continue;}
      }else{
        const globe=view.mode==="sphere";
        const scale=globe?radius:focal;
        let a=(x+.5-w/2)/scale,b=(h/2-y-.5)/scale,c=1;
        const r=a*a+b*b;
        if(globe){
          if(r>1){mapping[index]=-1;continue;}
          c=Math.sqrt(1-r);
        }else{
          const length=Math.sqrt(1+r);a/=length;b/=length;c/=length;
        }
        u=wrap(.5+(view.yaw+Math.atan2(a,cp*c-sp*b))/(2*Math.PI));
        v=.5-Math.asin(clamp(cp*b+sp*c,-1,1))/Math.PI;
      }
      mapping[index]=Math.min(height-1,Math.floor(v*height))*width+Math.min(width-1,Math.floor(u*width));
    }
  }
  const dest=new Uint32Array(frame.data.buffer);
  for(let i=0;i<dest.length;i++)dest[i]=mapping[i]<0?0:texture.pixels[mapping[i]];
  context.putImageData(frame,0,0);
  if(view.mode==="erp"){
    const x=ex+ew*wrap(.5+view.yaw/(2*Math.PI)),y=ey+eh*(.5-view.pitch/Math.PI);
    context.beginPath();context.arc(x,y,6,0,2*Math.PI);
    context.strokeStyle="#172035";context.lineWidth=4;context.stroke();context.strokeStyle="white";context.lineWidth=2;context.stroke();
  }
}
async function changeTexture(){
  const rgb=layer.value==="rgb";
  const key=rgb?"rgb":encoder.value+"-"+layer.value;
  activeSource=key;
  try{
    if(!textures.has(key)){
      const img=new Image();img.src="assets/explorer/"+key+".webp";
      await img.decode();
      const buffer=document.createElement("canvas");buffer.width=img.width;buffer.height=img.height;
      const ctx=buffer.getContext("2d");ctx.drawImage(img,0,0);
      textures.set(key,{width:img.width,height:img.height,pixels:new Uint32Array(ctx.getImageData(0,0,img.width,img.height).data.buffer)});
    }
    if(activeSource===key){texture=textures.get(key);redraw(false);}
  }catch{if(activeSource===key)hint.textContent="This panorama could not be loaded. Please reload the page.";}
}
function setMode(mode){
  view.mode=mode;
  canvas.dataset.mode=mode;
  for(const button of modes)button.setAttribute("aria-pressed",String(button.dataset.mode===mode));
  hint.textContent=mode==="erp"?"Full equirectangular panorama (ERP). Click a point to look in that direction.":mode==="sphere"?"Drag to spin the sphere. Scroll to zoom. Click to unfold the full panorama.":"Drag to look around. Scroll to change the field of view. Click to unfold the panorama.";
  redraw();
}
function zoom(factor){view.zoom=clamp(view.zoom*factor,.7,2.25);redraw();}
for(const button of modes)button.onclick=()=>setMode(button.dataset.mode);
layer.onchange=encoder.onchange=changeTexture;
let drag=null;
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:view.yaw,pitch:view.pitch,moved:false};
};
canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>4)drag.moved=true;
  if(!drag.moved||view.mode==="erp")return;
  const speed=2.6/(canvas.clientHeight*view.zoom);
  view.yaw=drag.yaw-dx*speed;view.pitch=clamp(drag.pitch+dy*speed,-Math.PI/2,Math.PI/2);redraw();
};
canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moved){
    if(view.mode==="erp"){
      const r=canvas.getBoundingClientRect(),w=Math.min(r.width,r.height*2),h=w/2;
      const u=(e.clientX-r.left-(r.width-w)/2)/w,v=(e.clientY-r.top-(r.height-h)/2)/h;
      if(u>=0&&u<=1&&v>=0&&v<=1){view.yaw=(u-.5)*2*Math.PI;view.pitch=(.5-v)*Math.PI;setMode("inside");}
    }else setMode("erp");
  }
  drag=null;
};
canvas.onlostpointercapture=()=>{drag=null;};
canvas.addEventListener("wheel",e=>{if(view.mode==="erp")return;e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.0015));},{passive:false});
canvas.onkeydown=e=>{
  const step=.12;
  switch(e.key){
    case "ArrowLeft":view.yaw-=step;break; case "ArrowRight":view.yaw+=step;break;
    case "ArrowUp":view.pitch=clamp(view.pitch+step,-Math.PI/2,Math.PI/2);break;
    case "ArrowDown":view.pitch=clamp(view.pitch-step,-Math.PI/2,Math.PI/2);break;
    case "+":case "=":zoom(1.15);break; case "-":zoom(1/1.15);break;
    case "Enter":setMode(view.mode==="erp"?"sphere":"erp");break;default:return;
  }
  e.preventDefault();redraw();
};
new ResizeObserver(()=>redraw()).observe(canvas);
setMode("sphere");changeTexture();

function refreshExpand(button,expanded){
  button.textContent=expanded?"×":"⛶";
  button.title=button.ariaLabel=expanded?"Exit expanded view":"Expand comparison";
}
for(const button of document.querySelectorAll(".expand")){
  const card=button.closest(".comparison-case");
  button.onclick=async()=>{
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(!card.classList.contains("expanded")&&card.requestFullscreen){
      try{await card.requestFullscreen();return;}catch{}
    }
    const expanded=card.classList.toggle("expanded");
    document.body.classList.toggle("has-expanded",expanded);
    refreshExpand(button,expanded);
  };
}
document.addEventListener("fullscreenchange",()=>{
  for(const b of document.querySelectorAll(".expand"))refreshExpand(b,b.closest(".comparison-case")===document.fullscreenElement);
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape")document.querySelector(".comparison-case.expanded .expand")?.click();
});
