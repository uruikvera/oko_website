/* Yandex Maps iframe: works in a static file without module workers or an API key. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OkoMap=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const citiesOf=locations=>[...new Set(locations.map(p=>p.city))];
 const inCity=(locations,city)=>locations.filter(p=>p.city===city);
 function boundsOf(locations){return[[Math.min(...locations.map(p=>p.lon)),Math.min(...locations.map(p=>p.lat))],[Math.max(...locations.map(p=>p.lon)),Math.max(...locations.map(p=>p.lat))]];}
 function cityView(locations,city){const list=inCity(locations,city),b=boundsOf(list);return{center:[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2],zoom:list.length===1?15:13};}
 function widgetURL(locations,view){
  const url=new URL('https://yandex.ru/map-widget/v1/');
  url.searchParams.set('lang','ru_RU');url.searchParams.set('l','map');
  url.searchParams.set('ll',view.center.join(','));url.searchParams.set('z',String(view.zoom));
  // Keep every location in every view; the city buttons change only the viewport.
  url.searchParams.set('pt',locations.map(p=>[p.lon,p.lat].join(',')).join('~'));
  return url.href;
 }
 function create(options){
  const{container,status,locations,onCity}=options;
  let currentId=options.initialId||locations[0].id,currentCity=locations.find(p=>p.id===currentId).city;
  let view=cityView(locations,currentCity),frame=null,observer=null,destroyed=false,timer=null,loaded=false;
  function announce(){if(onCity)onCity(currentCity);}
  function setSource(){
   if(!frame||destroyed)return;
   const next=widgetURL(locations,view);if(frame.getAttribute('src')===next)return;
   loaded=false;status.hidden=false;status.textContent='Загружаем Яндекс Карты…';
   frame.title='Яндекс Карты — архитектурные обрамления ОКО, '+currentCity;
   frame.src=next;clearTimeout(timer);
   timer=setTimeout(()=>{if(!destroyed&&!loaded){status.hidden=false;status.textContent='Карта загружается дольше обычного. Можно открыть её в Яндекс Картах по ссылке ниже.';status.classList.add('is-delayed');}},15000);
  }
  function boot(){
   if(frame||destroyed)return;
   frame=document.createElement('iframe');frame.className='yandex-quest-frame';
   frame.width='100%';frame.height='100%';frame.setAttribute('allowfullscreen','');
   frame.addEventListener('load',()=>{if(destroyed)return;loaded=true;clearTimeout(timer);status.hidden=true;status.classList.remove('is-delayed');});
   frame.addEventListener('error',()=>{if(destroyed)return;clearTimeout(timer);status.hidden=false;status.classList.add('is-delayed');status.textContent='Яндекс Карты не загрузились. Адреса и маршруты доступны в списке.';});
   container.replaceChildren(frame);setSource();
  }
  function showCity(city,selectedId){
   if(destroyed||!citiesOf(locations).includes(city))return;
   currentCity=city;
   const chosen=locations.find(p=>p.id===selectedId&&p.city===city);
   if(chosen)currentId=chosen.id;else if(!inCity(locations,city).some(p=>p.id===currentId))currentId=inCity(locations,city)[0].id;
   view=cityView(locations,city);announce();boot();setSource();
  }
  function select(id){
   if(destroyed)return;const p=locations.find(p=>p.id===id);if(!p)return;
   currentId=id;currentCity=p.city;view={center:[p.lon,p.lat],zoom:16};announce();boot();setSource();
  }
  if(typeof IntersectionObserver!=='undefined'){observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();boot();}},{rootMargin:'450px'});observer.observe(container);}else boot();
  return{select,showCity,getState:()=>({currentId,currentCity,loaded,destroyed,url:widgetURL(locations,view)}),destroy:()=>{destroyed=true;clearTimeout(timer);if(observer)observer.disconnect();if(frame)frame.remove();}};
 }
 return{create,citiesOf,inCity,boundsOf,cityView,widgetURL};
});
