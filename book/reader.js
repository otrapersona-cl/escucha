(()=>{
'use strict';
const TOTAL=28;
const imageUrl=index=>`./pages/page-${String(index+1).padStart(2,'0')}.webp`;
const pageImages=Array.from({length:TOTAL},(_,i)=>imageUrl(i));
const $=id=>document.getElementById(id);
const overlay=$('zoomOverlay');
let book=null;
let zoomPage=0;
let scale=1,offsetX=0,offsetY=0;
const activePointers=new Map();
let pinchPrevious=0;
let panPrevious=null;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const currentIndex=()=>book?clamp(book.getCurrentPageIndex(),0,TOTAL-1):0;
function updateIndicator(){
  const idx=currentIndex();
  const portrait=!book||book.getOrientation()==='portrait';
  document.documentElement.dataset.bookOrientation=portrait?'portrait':'landscape';
  const first=idx+1;
  const pair=portrait||idx===0||idx===TOTAL-1?`${first}`:`${first}–${Math.min(first+1,TOTAL)}`;
  $('pageNumber').textContent=`${pair} / ${TOTAL}`;
  $('prev').disabled=idx===0;
  $('next').disabled=idx>=TOTAL-1;
}
function init(){
 try{
  if(typeof St==='undefined'||typeof St.PageFlip!=='function')throw Error('Motor de hojas no disponible');
  book=new St.PageFlip($('flipbook'),{
   // Siempre mantener dos páginas enfrentadas, incluso en pantallas angostas.
   // El zoom separado permite leer cada página sin forzar vista de una hoja.
   width:570,height:570,size:'stretch',minWidth:115,minHeight:115,maxWidth:720,maxHeight:720,
   drawShadow:true,maxShadowOpacity:.29,flippingTime:matchMedia('(prefers-reduced-motion: reduce)').matches?210:680,
   usePortrait:false,autoSize:false,showCover:true,mobileScrollSupport:false,swipeDistance:32,
   clickEventForward:false,useMouseEvents:false,startZIndex:1
  });
  book.on('flip',()=>{updateIndicator();if(tableScale>1)tableTransform()});
  book.on('changeOrientation',()=>requestAnimationFrame(updateIndicator));
  book.on('init',()=>{ $('loading').hidden=true;updateIndicator() });
  const root=$('flipbook');for(const [i,url] of pageImages.entries()){const page=document.createElement('div');page.className='physical-page';const img=new Image();img.src=url;img.alt='Página '+(i+1);img.draggable=false;page.append(img);root.append(page)}book.loadFromHTML(root.querySelectorAll('.physical-page'));
  $('loading').hidden=true;
  updateIndicator();
  // Allow deep links without breaking the cover-first default.
  const qp=Number(new URL(location.href).searchParams.get('page'));
  if(Number.isInteger(qp)&&qp>=2&&qp<=TOTAL)book.turnToPage(qp-1);
 }catch(error){
  $('loading').textContent='El efecto de páginas no está disponible; mostrando lectura simple.';
  const root=$('flipbook');root.className='fallback-pages';root.replaceChildren();
  for(const [i,url] of pageImages.entries()){
   const img=document.createElement('img');img.src=url;img.loading=i<2?'eager':'lazy';img.alt=`Página ${i+1} del poemario`;root.append(img)
  }
  $('next').disabled=true;$('prev').disabled=true;
  console.error('PageFlip:',error);
 }
}
function flip(delta){
 if(!book||gesturePinch)return;
 
 if(delta>0)book.flipNext('bottom');else book.flipPrev('bottom');
}
function closeReader(){
 if(!overlay.hidden){closeZoom();return}
 if(window.parent!==window){window.parent.postMessage({type:'otrapersona:close-poemario'},location.origin)}
 else location.href='../';
}
function setZoom(value){
 scale=clamp(value,1,5);
 if(scale===1){offsetX=0;offsetY=0}
 const viewport=$('zoomWindow').getBoundingClientRect();
 const maxX=(scale-1)*viewport.width/2;
 const maxY=(scale-1)*viewport.height/2;
 offsetX=clamp(offsetX,-maxX,maxX);offsetY=clamp(offsetY,-maxY,maxY);
 $('zoomImg').style.transform=`translate(${offsetX}px,${offsetY}px) scale(${scale})`;
 $('zoomPct').textContent=`${Math.round(scale*100)} %`;
}
function showZoomPage(index){
 zoomPage=clamp(index,0,TOTAL-1);
 $('zoomImg').src=imageUrl(zoomPage);
 $('zoomImg').alt=`Página ${zoomPage+1} ampliada del poemario`;
 $('zoomPageNumber').textContent=`${zoomPage+1} / ${TOTAL}`;
 $('zoomPrev').disabled=zoomPage===0;$('zoomNext').disabled=zoomPage===TOTAL-1;
 offsetX=0;offsetY=0;setZoom(1);
}
function openZoom(index=currentIndex()){
 showZoomPage(index);overlay.hidden=false;document.body.style.overflow='hidden';
 $('zoomClose').focus();
}
function closeZoom(){
 overlay.hidden=true;activePointers.clear();pinchPrevious=0;panPrevious=null;
 document.body.style.overflow='';$('zoomOpen').focus();
}
function pointerDistance(){const p=[...activePointers.values()];return Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)}
const viewport=$('zoomWindow');
viewport.addEventListener('pointerdown',e=>{
  e.preventDefault();viewport.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(activePointers.size===1){panPrevious={x:e.clientX,y:e.clientY};viewport.classList.add('dragging')}
  if(activePointers.size===2){pinchPrevious=pointerDistance();panPrevious=null}
});
viewport.addEventListener('pointermove',e=>{
 if(!activePointers.has(e.pointerId))return;
 e.preventDefault();const old=activePointers.get(e.pointerId);
 activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(activePointers.size===2){
  const dist=pointerDistance();if(pinchPrevious>0)setZoom(scale*dist/pinchPrevious);
  pinchPrevious=dist;
 }else if(scale>1 && old){offsetX+=e.clientX-old.x;offsetY+=e.clientY-old.y;setZoom(scale)}
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,e=>{
 activePointers.delete(e.pointerId);if(activePointers.size<2)pinchPrevious=0;
 if(!activePointers.size){panPrevious=null;viewport.classList.remove('dragging')}
});
viewport.addEventListener('wheel',e=>{if(overlay.hidden)return;e.preventDefault();setZoom(scale*(e.deltaY<0?1.13:.87))},{passive:false});
let lastTap=0;
viewport.addEventListener('pointerup',e=>{
 if(e.pointerType!=='touch')return;
 const now=Date.now();if(now-lastTap<320)setZoom(scale===1?2:1);lastTap=now;
});
$('next').addEventListener('click',()=>flip(1));$('prev').addEventListener('click',()=>flip(-1));
$('closeReader').addEventListener('click',closeReader);
$('zoomOpen').addEventListener('click',()=>openZoom());
$('zoomClose').addEventListener('click',closeZoom);
$('zoomPlus').addEventListener('click',()=>setZoom(scale+.3));
$('zoomMinus').addEventListener('click',()=>setZoom(scale-.3));
$('zoomPrev').addEventListener('click',()=>showZoomPage(zoomPage-1));
$('zoomNext').addEventListener('click',()=>showZoomPage(zoomPage+1));
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();closeReader();return}
 if(e.key==='ArrowRight'){e.preventDefault();overlay.hidden?flip(1):showZoomPage(zoomPage+1)}
 if(e.key==='ArrowLeft'){e.preventDefault();overlay.hidden?flip(-1):showZoomPage(zoomPage-1)}
 if(!overlay.hidden&&(e.key==='+'||e.key==='=')){e.preventDefault();setZoom(scale+.3)}
 if(!overlay.hidden&&e.key==='-'){e.preventDefault();setZoom(scale-.3)}
});
window.addEventListener('resize',()=>{if(!overlay.hidden)setZoom(scale);updateIndicator()});
// Direct pinch on the physical spread; the same PageFlip canvas stays in place.
const zone=$('bookZone'), surface=$('flipbook'), detail=$('detailSpread');
let tableScale=1,tx=0,ty=0,previousDistance=0,previousCenter=null;
const fingers=new Map();let gesturePinch=false,firstPoint=null,edgeTurn=false,folding=false;const localPoint=e=>{const r=surface.getBoundingClientRect();return {x:(e.clientX-r.left)/tableScale,y:(e.clientY-r.top)/tableScale}};
function tableTransform(){const r=zone.getBoundingClientRect();tx=clamp(tx,-r.width*(tableScale-1)/2,r.width*(tableScale-1)/2);ty=clamp(ty,-r.height*(tableScale-1)/2,r.height*(tableScale-1)/2);surface.style.transform=`translate(${tx}px,${ty}px) scale(${tableScale})`;detail.hidden=true;surface.style.visibility='visible';}
function pair(){const p=[...fingers.values()];return {distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}}
zone.addEventListener('pointerdown',e=>{if(!fingers.size){gesturePinch=false;firstPoint={x:e.clientX,y:e.clientY};const r=zone.getBoundingClientRect();const edge=Math.min(64,r.width*.18);edgeTurn=e.clientX-r.left<edge||r.right-e.clientX<edge;}fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{zone.setPointerCapture(e.pointerId)}catch{};if(fingers.size===2){if(folding){book.userStop(localPoint(e));folding=false}gesturePinch=true;const p=pair();previousDistance=p.distance;previousCenter=p;}});
zone.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;e.preventDefault();const old=fingers.get(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2){const p=pair();if(previousDistance>0)tableScale=clamp(tableScale*p.distance/previousDistance,1,5);if(previousCenter){tx+=p.x-previousCenter.x;ty+=p.y-previousCenter.y}previousDistance=p.distance;previousCenter=p;tableTransform()}else if(!gesturePinch&&(edgeTurn||tableScale===1)&&book){if(!folding&&Math.abs(e.clientX-firstPoint.x)>12){book.startUserTouch(localPoint({clientX:firstPoint.x,clientY:firstPoint.y}));folding=true}if(folding)book.userMove(localPoint(e),true)}else if(tableScale>1&&!gesturePinch){tx+=e.clientX-old.x;ty+=e.clientY-old.y;tableTransform()}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(event,e=>{if(!fingers.has(e.pointerId))return;fingers.delete(e.pointerId);if(fingers.size<2){previousDistance=0;previousCenter=null}if(!fingers.size){if(folding){book.userStop(localPoint(e));folding=false;firstPoint=null;gesturePinch=false;return}const canFlip=event==='pointerup'&&!gesturePinch&&(tableScale===1||edgeTurn)&&firstPoint;gesturePinch=false;if(canFlip){const dx=e.clientX-firstPoint.x,dy=e.clientY-firstPoint.y;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.35)flip(dx<0?1:-1)}firstPoint=null}});
zone.addEventListener('wheel',e=>{e.preventDefault();tableScale=clamp(tableScale*(e.deltaY<0?1.12:.89),1,5);tableTransform()},{passive:false});
zone.addEventListener('dblclick',()=>{tableScale=tableScale>1?1:2;tableTransform()});
init();
})();
