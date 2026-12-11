/* OКО v3: scroll-bound objects with a short finite input filter. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.OkoScroll=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
 const smoothstep=t=>{const u=clamp(t);return u*u*(3-2*u);};
 function createScrollFilter(initial=0,duration=190){
  const span=Math.max(1,Number(duration)||190);
  let base=initial,target=initial,steps=[];
  function snap(value){base=target=value;steps=[];}
  function push(value,time){
   if(!Number.isFinite(value)||!Number.isFinite(time)||value===target)return;
   steps.push({time,delta:value-target});target=value;
  }
  function sample(time){
   while(steps.length&&time-steps[0].time>=span)base+=steps.shift().delta;
   if(!steps.length){base=target;return target;}
   let value=base;
   for(const step of steps)value+=step.delta*smoothstep((time-step.time)/span);
   return value;
  }
  return{push,sample,snap,target:()=>target,active:time=>steps.length>0&&time<steps[steps.length-1].time+span,duration:span};
 }
 function chapterState(scrollY,start,distance,count){
  const progress=clamp((scrollY-start)/Math.max(1,distance));
  const position=progress*count;
  const index=Math.min(count-1,Math.floor(position));
  return{progress,index,local:progress===1?1:position-index};
 }
 function pose(local,side,travel,last=false,span=1){
  const steps=Math.max(1,span);
  const enter=clamp(local/(.38/steps));
  const leave=last?0:clamp((local-(1-.24/steps))/(.24/steps));
  const presence=enter*(1-leave);
  return{x:side*travel*(1-presence),rotation:side*3*(1-presence),scale:.97+.03*presence,opacity:clamp(enter*4)*clamp((1-leave)*4),presence};
 }
 function groupState(position,ranges){
  let index=ranges.findIndex(r=>position<r.end);if(index<0)index=ranges.length-1;
  const r=ranges[index];return{index,local:clamp((position-r.start)/(r.end-r.start)),last:index===ranges.length-1,span:r.end-r.start};
 }
 function create(options){
  const{track,section,left,right,copy,progress,counter,dots,count,onChapter}=options;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const filter=createScrollFilter(window.scrollY,190);
  let geometry={start:0,distance:1,leftTravel:500,rightTravel:500};
  let frame=0,current=-1,lastState=null,destroyed=false;
  function measure(){
   if(destroyed)return;
   section.classList.add('scroll-bound');section.classList.toggle('reduce-motion',reduce.matches);
   if(!reduce.matches){
    geometry.start=track.getBoundingClientRect().top+window.scrollY;
    const sticky=track.firstElementChild;
    geometry.distance=Math.max(1,track.offsetHeight-(sticky?sticky.offsetHeight:window.innerHeight));
    const stage=left.parentElement.getBoundingClientRect();
    geometry.leftTravel=Math.max(250,stage.left+left.offsetWidth+24);
    geometry.rightTravel=Math.max(250,window.innerWidth-stage.right+right.offsetWidth+24);
   }
   filter.snap(window.scrollY);schedule();
  }
  function onScroll(){
   if(destroyed||reduce.matches)return;
   const actual=window.scrollY,now=performance.now();
   if(Math.abs(actual-filter.target())>window.innerHeight*2.5)filter.snap(actual);
   else filter.push(actual,now);
   schedule();
  }
  function schedule(){if(!frame&&!destroyed)frame=window.requestAnimationFrame(draw);}
  function draw(time){
   frame=0;if(destroyed||reduce.matches)return;
   const displayed=filter.sample(time);
   const state=chapterState(displayed,geometry.start,geometry.distance,count);
   if(state.index!==current){current=state.index;onChapter(current);dots.forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===current)));counter.textContent=String(current+1).padStart(2,'0')+' / '+String(count).padStart(2,'0');}
   const last=current===count-1;
   const leftState=options.leftRanges?groupState(state.progress*count,options.leftRanges):{local:state.local,last,span:1};
   const a=pose(leftState.local,-1,geometry.leftTravel,leftState.last,leftState.span);
   const b=pose(state.local,1,geometry.rightTravel,last);
   apply(left,a);apply(right,b);
   const centerOpacity=clamp(state.local/.10)*(last?1:clamp((1-state.local)/.10));
   copy.style.opacity=String(centerOpacity);copy.style.transform='translate3d(0,'+((1-centerOpacity)*12).toFixed(2)+'px,0)';
   progress.style.transform='scaleX('+state.progress.toFixed(6)+')';
   lastState={...state,actualScroll:window.scrollY,displayedScroll:displayed,left:a,right:b};
   if(filter.active(time))schedule();
  }
  function apply(node,p){node.style.transform='translate3d('+p.x.toFixed(3)+'px,0,0) rotate('+p.rotation.toFixed(3)+'deg) scale('+p.scale.toFixed(5)+')';node.style.opacity=String(p.opacity);node.style.visibility=p.opacity>.005?'visible':'hidden';}
  function goTo(index){if(destroyed||reduce.matches)return;window.scrollTo({top:geometry.start+((clamp(index,0,count-1)+.54)/count)*geometry.distance,behavior:'smooth'});}
  window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',measure,{passive:true});window.addEventListener('pageshow',measure);reduce.addEventListener('change',measure);
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null;if(observer)observer.observe(track);
  if(document.fonts)document.fonts.ready.then(measure);measure();
  return{goTo,refresh:measure,getState:()=>lastState,destroy(){destroyed=true;if(frame)cancelAnimationFrame(frame);window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',measure);window.removeEventListener('pageshow',measure);reduce.removeEventListener('change',measure);if(observer)observer.disconnect();section.classList.remove('scroll-bound','reduce-motion');}};
 }
 return{clamp,smoothstep,createScrollFilter,chapterState,pose,groupState,create};
});
