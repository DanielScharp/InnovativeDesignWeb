'use strict';
const root=document.documentElement;
const hero=document.querySelector('.hero');
const about=document.querySelector('.about');
const pages=[...document.querySelectorAll('main > .page')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const finePointer=matchMedia('(pointer: fine)');
const mobile=matchMedia('(max-width: 700px)');
const cards=[...document.querySelectorAll('.project-card')];
const dots=[...document.querySelectorAll('[data-index]')];
let page=0,card=0,lockedUntil=0;
let targetX=innerWidth*.317,targetY=innerHeight*.403,x=targetX,y=targetY;
let radius=innerWidth*.1,targetRadius=radius,frame=0;

function goPage(next,keyboard=false){
 next=Math.max(0,Math.min(pages.length-1,next));
 if(next===page||performance.now()<lockedUntil)return;
 page=next;
 lockedUntil=performance.now()+(reduced.matches?100:1450);
 document.body.dataset.page=String(page);
 pages.forEach((section,index)=>{
  section.inert=index!==page;
  section.classList.toggle('is-active',index===page);
  section.classList.toggle('is-before',index<page);
  section.classList.toggle('is-after',index>page);
 });
 document.querySelectorAll('.navigation [data-page]').forEach(button=>button.setAttribute('aria-current',Number(button.dataset.page)===page?'page':'false'));
 if(keyboard)(page>=2?pages[page].querySelector('h2[tabindex="-1"]'):page===1?about.querySelector('.dots [aria-pressed="true"]'):hero.querySelector('.next')).focus({preventScroll:true});
 if(!page)startLens();
}
function advancePage(keyboard=false){
 if(page===1&&card<2)selectCard(card+1);
 else goPage(page+1,keyboard);
}
const cardAnimations=new Map();
function arrangeCards(){
 cards.forEach(el=>{
  const depth=(Number(el.dataset.card)-card+3)%3;
  const dx=mobile.matches?6:8.5,dy=mobile.matches?4:7.5;
  el.style.transition='none';
  el.style.pointerEvents='';
  el.style.transform=`translate3d(${depth*dx}vw,${-depth*dy}vh,0)`;
  el.style.filter=`blur(${depth*2}px)`;
  el.style.opacity=String(1-depth*.23);
  el.style.zIndex=String(5-depth);
  el.querySelector('button').tabIndex=depth===0?0:-1;
 });
 dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===card)));
}
function cardPose(el){
 const style=getComputedStyle(el);
 return {transform:style.transform,filter:style.filter,opacity:style.opacity};
}
function animateCard(el,from,to,duration,onFinish){
 const animation=el.animate([from,to],{
  duration,easing:'cubic-bezier(.2,.75,.2,1)',fill:'both'
 });
 cardAnimations.set(el,animation);
 animation.finished.then(()=>{
  // A newer click owns the card now; an older completion must not reset it.
  if(cardAnimations.get(el)!==animation)return;
  if(onFinish)onFinish();
  else cardAnimations.delete(el);
  animation.cancel();
 },()=>{});
}
function selectCard(next){
 next=(next+3)%3;
 if(next===card||performance.now()<lockedUntil)return;
 const outgoing=cards.find(el=>Number(el.dataset.card)===card);
 // Retarget from the currently visible poses, including mid-animation clicks.
 const poses=new Map(cards.map(el=>[el,cardPose(el)]));
 for(const animation of cardAnimations.values())animation.cancel();
 cardAnimations.clear();
 card=next;arrangeCards();
 if(reduced.matches)return;
 cards.forEach(el=>{
  const destination={transform:el.style.transform,filter:el.style.filter,opacity:el.style.opacity};
  const destinationLayer=el.style.zIndex;
  const entrance={transform:`${destination.transform} translate3d(6vw,-4vh,0) rotate(3deg) scale(.97)`,filter:'blur(6px)',opacity:0};
  const from=poses.get(el);
  if(el!==outgoing){
   animateCard(el,Number(from.opacity)<.04?entrance:from,destination,580);
   return;
  }
  el.style.zIndex='6';
  el.style.pointerEvents='none';
  animateCard(el,from,{
   transform:'translate3d(-48vw,14vh,0) rotate(-7deg)',filter:'blur(5px)',opacity:0
  },380,()=>{
   el.style.zIndex=destinationLayer;
   animateCard(el,entrance,destination,520,()=>{
    cardAnimations.delete(el);
    el.style.pointerEvents='';
   });
  });
 });
}

document.querySelectorAll('[data-page]').forEach(button=>button.addEventListener('click',event=>goPage(Number(button.dataset.page),event.detail===0)));
dots.forEach(dot=>dot.addEventListener('click',()=>selectCard(Number(dot.dataset.index))));
cards.forEach(el=>el.addEventListener('click',()=>selectCard(Number(el.dataset.card)===card?card+1:Number(el.dataset.card))));
document.querySelector('.card-stack').addEventListener('click',event=>{if(event.target===event.currentTarget)selectCard(card+1);});

// A gesture advances once; momentum cannot trigger a second transition.
let wheelSum=0,lastWheel=0,wheelConsumed=false;
addEventListener('wheel',event=>{
 if(event.ctrlKey)return;
 event.preventDefault();
 const now=performance.now();
 if(now-lastWheel>200){wheelSum=0;wheelConsumed=false;}
 lastWheel=now;
 if(wheelConsumed||now<lockedUntil)return;
 const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
 wheelSum+=delta;
 if(Math.abs(wheelSum)<9)return;
 wheelConsumed=true;
 if(wheelSum>0)advancePage();
 else{if(page===1&&card>0)selectCard(card-1);else goPage(page-1);}
},{passive:false});
addEventListener('keydown',event=>{
 if(event.altKey||event.ctrlKey||event.metaKey)return;
 const isButton=event.target.closest('button');
 if(event.key===' '&&isButton)return;
 if(['ArrowDown','PageDown',' '].includes(event.key)){event.preventDefault();advancePage(true);}
 if(['ArrowUp','PageUp'].includes(event.key)){event.preventDefault();goPage(page-1,true);}
 if(event.key==='Home'||event.key==='Escape'){event.preventDefault();goPage(0,true);}
 if(event.key==='End'){event.preventDefault();goPage(pages.length-1,true);}
 if(page===1&&['ArrowRight','ArrowLeft'].includes(event.key)){event.preventDefault();selectCard(card+(event.key==='ArrowRight'?1:-1));}
});
let touchStart=null;
addEventListener('touchstart',event=>{if(event.touches.length===1)touchStart={x:event.touches[0].clientX,y:event.touches[0].clientY};},{passive:true});
addEventListener('touchend',event=>{
 if(!touchStart)return;
 const dx=event.changedTouches[0].clientX-touchStart.x,dy=event.changedTouches[0].clientY-touchStart.y;
 touchStart=null;
 if(Math.max(Math.abs(dx),Math.abs(dy))<25)return;
 if(page===1&&Math.abs(dx)>Math.abs(dy))selectCard(card+(dx<0?1:-1));
 else if(Math.abs(dy)>=Math.abs(dx)){
  if(dy<0)advancePage();
  else goPage(page-1);
 }
},{passive:true});
function updateLens(){
 frame=0;
 if(page||document.hidden||!finePointer.matches)return;
 const ease=reduced.matches?1:.24;
 x+=(targetX-x)*ease;y+=(targetY-y)*ease;radius+=(targetRadius-radius)*.2;
 root.style.setProperty('--lens-x',`${x}px`);root.style.setProperty('--lens-y',`${y}px`);root.style.setProperty('--radius',`${radius}px`);
 if(Math.abs(x-targetX)+Math.abs(y-targetY)+Math.abs(radius-targetRadius)>.12)frame=requestAnimationFrame(updateLens);
}
function startLens(){
 document.body.classList.toggle('lens-enabled',finePointer.matches);
 if(!frame&&finePointer.matches)frame=requestAnimationFrame(updateLens);
}
addEventListener('pointermove',event=>{
 if(event.pointerType==='touch')return;
 targetX=event.clientX;targetY=event.clientY;
 targetRadius=event.target.closest('button')?Math.min(80,innerWidth*.05):innerWidth*.1;
 startLens();
},{passive:true});
addEventListener('resize',()=>{targetX=Math.min(targetX,innerWidth);targetY=Math.min(targetY,innerHeight);targetRadius=innerWidth*.1;arrangeCards();startLens();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)startLens();});
finePointer.addEventListener('change',startLens);
arrangeCards();startLens();
