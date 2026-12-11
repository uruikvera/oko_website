
'use strict';
const {products,places,chapters,media,locations}=window.OkoContent;
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const byId=id=>products.find(p=>p.id===id);
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const groupName=p=>p.group==='folk'?'Народная коллекция':p.prototypeOnly?'Архитектурный прототип':'Архитектурная коллекция';
const badge=p=>p.badge?'<span class="image-note">'+safe(p.badge)+'</span>':'';
function photo(image,alt,small=false,extra=''){
 const key=small&&media[image+'-small']?image+'-small':image,m=media[key];
 if(!m)return '';
 return '<img src="assets/'+key+'.webp" alt="'+safe(alt)+'" width="'+m.width+'" height="'+m.height+'" '+extra+'>';
}
function artMarkup(p){
 if(p.prototypeOnly)return '<span class="prototype-window">'+photo(p.image,p.title+' — настоящий архитектурный прототип')+'</span>';
 const m=media[p.cutout],b=m.bounds;
 return '<span class="mirror-art" style="aspect-ratio:'+b.width+'/'+b.height+'"><img src="assets/'+p.cutout+'.webp" alt="'+safe(p.title)+'" width="'+m.width+'" height="'+m.height+'" style="width:'+(m.width/b.width*100).toFixed(5)+'%;left:'+(-b.left/b.width*100).toFixed(5)+'%;top:'+(-b.top/b.height*100).toFixed(5)+'%"></span>';
}
function albumCard(p,staticMode=false){
 const dimensions=media[p.image];
 return '<article data-album-model="'+p.id+'" class="album-card '+(p.prototypeOnly?'album-prototype':'')+'" '+(staticMode?'data-static-product="'+p.id+'"':'')+'><button type="button" class="album-image" style="aspect-ratio:'+dimensions.width+'/'+dimensions.height+'" data-product="'+p.id+'" aria-label="Рассмотреть '+safe(p.title)+'">'+photo(p.image,p.title+' — '+p.subtitle,false,'loading="lazy"')+badge(p)+'<span class="image-action" aria-hidden="true">↗</span></button><div class="album-caption"><div><span class="micro">'+safe(p.city||groupName(p))+'</span><h3><button type="button" data-product="'+p.id+'">'+safe(p.title)+'</button></h3></div><p>'+safe(p.short)+'</p></div><button type="button" class="album-more" data-product="'+p.id+'">'+(p.prototypeOnly?'Рассмотреть прототип':p.group==='folk'?'Рассмотреть зеркало':p.gallery.length+' фото · ракурсы и прототип')+' <span aria-hidden="true">↗</span></button></article>';
}
$('#albumGrid').innerHTML=products.filter(p=>p.group==='architecture').map(p=>albumCard(p)).join('');
$('#mirrorStaticList').innerHTML=products.map(p=>albumCard(p,true)).join('');
$('#chapterDots').innerHTML=chapters.map((c,i)=>'<button type="button" data-chapter="'+i+'" aria-pressed="'+(i===0)+'" aria-label="История '+(i+1)+': '+safe(byId(c.architecture).title)+'"><span></span></button>').join('');
const leftRanges=[];
chapters.forEach((c,i)=>{const last=leftRanges.at(-1);if(last&&last.id===c.folk)last.end=i+1;else leftRanges.push({id:c.folk,start:i,end:i+1});});
function setFigure(node,p){
 if(node.dataset.model===p.id)return;
 node.dataset.model=p.id;
 const art=$('.mirror-art-button',node);art.dataset.product=p.id;art.setAttribute('aria-label','Рассмотреть '+p.title);art.innerHTML=artMarkup(p);
 const bounds=p.cutout?media[p.cutout].bounds:{width:4,height:5};
 node.style.setProperty('--art-aspect',String(bounds.width/bounds.height));
 node.classList.toggle('shows-prototype',!!p.prototypeOnly);
 $('.mirror-label h3',node).textContent=p.title;
 $('.mirror-label p',node).textContent=p.short;
 $('.mirror-label .micro',node).textContent=p.prototypeOnly?'Архитектурный прототип':p.city||groupName(p);
}
function setChapter(index){
 const c=chapters[index];setFigure($('#leftMirror'),byId(c.folk));setFigure($('#rightMirror'),byId(c.architecture));
 $('#chapterTitle').textContent=c.title;$('#chapterText').textContent=c.text;
}
setChapter(0);
$('#mirrorScroll').style.height=(chapters.length*120+100)+'svh';
const scrollController=OkoScroll.create({track:$('#mirrorScroll'),section:$('#worlds'),left:$('#leftMirror'),right:$('#rightMirror'),copy:$('#chapterCopy'),progress:$('#chapterProgress'),counter:$('#chapterCounter'),dots:$$('[data-chapter]'),count:chapters.length,leftRanges,onChapter:setChapter});
products.filter(p=>p.cutout).forEach(p=>{const im=new Image();im.decoding='async';im.src='assets/'+p.cutout+'.webp';});

let sizeModel='kokoshnik';
function renderSizeGuide(){
 const p=byId(sizeModel),m=media[p.cutout],b=m.bounds,aspect=b.width/b.height;
 const slots=$$('.size-slot'),spaceHeight=$('.size-art-space',slots[0]).clientHeight;
 if(!spaceHeight)return;
 let largeHeight=Math.min(460,spaceHeight-24);
 slots.forEach(slot=>{const ratio=Number(slot.dataset.centimeters)/24;largeHeight=Math.min(largeHeight,(slot.clientWidth-(innerWidth<=600?0:42))/aspect/ratio);});
 slots.forEach(slot=>{
  const desired=largeHeight*Number(slot.dataset.centimeters)/24;
  const scale=desired/b.height;
  const wrap=$('.size-art-wrap',slot),img=$('img',wrap);
  wrap.style.height=desired.toFixed(4)+'px';wrap.style.width=(b.width*scale).toFixed(4)+'px';
  img.src='assets/'+p.cutout+'.webp';img.width=m.width;img.height=m.height;
  img.style.height=(m.height*scale).toFixed(4)+'px';img.style.width=(m.width*scale).toFixed(4)+'px';
  img.style.top=(-b.top*scale).toFixed(4)+'px';img.style.left=(-b.left*scale).toFixed(4)+'px';
  slot.dataset.renderedHeight=desired.toFixed(6);
 });
}
renderSizeGuide();window.addEventListener('resize',renderSizeGuide,{passive:true});if(document.fonts)document.fonts.ready.then(renderSizeGuide);

const collectionDialog=$('#collectionDialog'),productDialog=$('#productDialog'),notesDialog=$('#notesDialog');
const bodyLock=()=>document.body.classList.toggle('modal-open',!!$('dialog[open]'));
function showDialog(dialog){if(!dialog.open)dialog.showModal();bodyLock();}
function renderCollection(filter='all'){
 const selected=products.filter(p=>filter==='all'||p.group===filter);
 $('#collectionGrid').innerHTML=selected.map(p=>'<button type="button" class="collection-card" data-product="'+p.id+'"><span class="collection-card-image">'+photo(p.image,p.title,true,'loading="lazy"')+badge(p)+'</span><span class="collection-card-title">'+safe(p.title)+'</span><span class="micro">'+groupName(p)+' ↗</span></button>').join('');
}
renderCollection();
$$('[data-count]').forEach(el=>el.textContent=products.filter(p=>el.dataset.count==='all'||p.group===el.dataset.count).length);
let activeProduct=null,activePhoto=0;
function showProductPhoto(index){
 if(!activeProduct)return;const p=activeProduct;
 activePhoto=(index+p.gallery.length)%p.gallery.length;
 const item=p.gallery[activePhoto],image=$('#productMainImage'),m=media[item.image];
 image.src='assets/'+item.image+'.webp';image.alt=item.alt;image.width=m.width;image.height=m.height;
 $('#galleryCaption').textContent=String(activePhoto+1).padStart(2,'0')+' / '+String(p.gallery.length).padStart(2,'0')+' · '+item.label;
 $$('[data-photo-index]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.photoIndex)===activePhoto)));
}
function openProduct(id){
 const p=byId(id);if(!p)return;activeProduct=p;activePhoto=0;
 const initial=p.gallery[0],m=media[initial.image],map=p.address?'https://yandex.ru/maps/?text='+encodeURIComponent(p.address):null;
 const prototype=p.prototype?'<div class="product-prototype">'+photo(p.prototype,'Настоящий прототип',true)+'<span>Настоящий прототип<br>'+(p.address?safe(p.address):'Название здания уточняется')+'</span></div>':'';
 const links=p.source?'<div class="product-links"><a href="'+p.source+'" target="_blank" rel="noopener noreferrer">История здания ↗</a><button type="button" data-locate-product="'+p.id+'">На карте ОКО ↗</button><a href="'+map+'" target="_blank" rel="noopener noreferrer">Открыть в картах ↗</a></div>':'';
 const gallery='<div class="product-gallery"><div class="product-photo"><img id="productMainImage" src="assets/'+initial.image+'.webp" alt="'+safe(initial.alt)+'" width="'+m.width+'" height="'+m.height+'">'+badge(p)+(p.gallery.length>1?'<div class="gallery-arrows"><button type="button" data-gallery-step="-1" aria-label="Предыдущее фото">←</button><button type="button" data-gallery-step="1" aria-label="Следующее фото">→</button></div>':'')+'</div><p class="gallery-caption" id="galleryCaption" aria-live="polite"></p><div class="gallery-thumbs" role="group" aria-label="Фотографии '+safe(p.title)+'">'+p.gallery.map((item,i)=>'<button type="button" data-photo-index="'+i+'" aria-pressed="'+(i===0)+'" aria-label="'+safe(item.label)+'">'+photo(item.image,item.label,true)+'</button>').join('')+'</div></div>';
 $('#productContent').innerHTML='<div class="product-layout">'+gallery+'<div class="product-info"><span class="micro">'+groupName(p)+'</span><h2 id="productTitle">'+safe(p.title)+'</h2><p class="product-subtitle">'+safe(p.subtitle)+'</p><p class="product-description">'+safe(p.description)+'</p>'+(!p.prototypeOnly?'<span class="product-size">Большое: 23–25 см · Среднее: 15 см · Мини: 4 см</span>':'')+'<p class="product-status">'+safe(p.photoNote)+'</p>'+prototype+links+(!p.prototypeOnly?'<button type="button" class="purchase-button" disabled aria-label="Приобрести зеркало — ссылка появится позже"><span>Приобрести</span><span>Скоро ↗</span></button>':'')+'</div></div>';
 showProductPhoto(0);productDialog.scrollTop=0;showDialog(productDialog);
}

let selectedQuestId=locations[0].id;
let questMap=null;
$('#walkPlaces').innerHTML=locations.map(p=>'<button type="button" class="walk-stop '+(p.id===selectedQuestId?'active':'')+'" data-stop="'+p.id+'" aria-pressed="'+(p.id===selectedQuestId)+'"><span>'+String(p.number).padStart(2,'0')+'</span><div><h3>'+safe(p.title)+'</h3><p>'+safe(p.city)+'<br>'+safe(p.address)+'</p></div><span class="stop-arrow" aria-hidden="true">↗</span></button>').join('')+'<p class="walk-intro">Каждое обрамление — отдельное место.<br>Выберите свою следующую прогулку.</p>';
function selectQuest(id,fromMap=false){
 const p=places[id];if(!p)return;selectedQuestId=id;
 const externalMap=new URL(OkoMap.widgetURL(locations,OkoMap.cityView(locations,p.city)));externalMap.pathname='/maps/';$('#openQuestMap').href=externalMap.href;
 $$('[data-stop]').forEach(b=>{b.classList.toggle('active',b.dataset.stop===id);b.setAttribute('aria-pressed',String(b.dataset.stop===id));});
 const img=$('#walkImage');img.src='assets/'+p.image+'.webp';img.alt=p.title+' — '+p.kind;img.style.objectPosition='50% 50%';
 $('#walkKind').textContent=p.kind;$('#walkTitleSelected').textContent=p.title;$('#walkAddress').textContent=p.city+', '+p.address;
 $('#walkLink').href=p.routeUrl;$('#walkPhotoButton').dataset.product=id;$('#walkProductButton').dataset.product=id;
 $$('[data-map-city]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapCity===p.city)));
 if(questMap&&!fromMap)questMap.select(id);
}
selectQuest(selectedQuestId,true);
questMap=OkoMap.create({container:$('#questMap'),status:$('#mapStatus'),locations,initialId:selectedQuestId,onSelect:id=>selectQuest(id,true),onOpenProduct:id=>openProduct(id),onCity:city=>$$('[data-map-city]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mapCity===city)))});


const menuButton=$('.menu-toggle'),mobileMenu=$('#mobileMenu');
function closeMenu(){menuButton.setAttribute('aria-expanded','false');menuButton.setAttribute('aria-label','Открыть меню');mobileMenu.hidden=true;}
menuButton.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));menuButton.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');mobileMenu.hidden=!open;});
document.addEventListener('click',event=>{
 const product=event.target.closest('[data-product]');if(product){openProduct(product.dataset.product);return;}
 const locate=event.target.closest('[data-locate-product]');if(locate){if(productDialog.open)productDialog.close();if(collectionDialog.open)collectionDialog.close();bodyLock();selectQuest(locate.dataset.locateProduct);$('#walk').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
 if(event.target.closest('[data-open-collection]')){closeMenu();showDialog(collectionDialog);return;}
 if(event.target.closest('[data-open-notes]')){showDialog(notesDialog);return;}
 const close=event.target.closest('[data-close-dialog]');if(close){close.closest('dialog').close();return;}
 const chapter=event.target.closest('[data-chapter]');if(chapter){scrollController.goTo(Number(chapter.dataset.chapter));return;}
 const size=event.target.closest('[data-size-model]');if(size){sizeModel=size.dataset.sizeModel;$$('[data-size-model]').forEach(b=>b.setAttribute('aria-pressed',String(b===size)));renderSizeGuide();return;}
 const thumb=event.target.closest('[data-photo-index]');if(thumb){showProductPhoto(Number(thumb.dataset.photoIndex));return;}
 const step=event.target.closest('[data-gallery-step]');if(step){showProductPhoto(activePhoto+Number(step.dataset.galleryStep));return;}
 const filter=event.target.closest('[data-filter]');if(filter){$$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===filter)));renderCollection(filter.dataset.filter);return;}
 const view=event.target.closest('[data-view]');if(view){const home=view.dataset.view==='home';$$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===view)));$('#prototypePhoto').classList.toggle('is-home',home);$('.city-view').setAttribute('aria-hidden',String(home));$('.home-view').setAttribute('aria-hidden',String(!home));$('#viewDescription').textContent=home?'Визуализация будущего зеркала':'Настоящее окно особняка';$('#viewLabel').textContent=home?'Будущая модель / предметная визуализация':'Оригинальный архитектурный прототип';return;}
 const stop=event.target.closest('[data-stop]');if(stop){selectQuest(stop.dataset.stop);return;}
 const city=event.target.closest('[data-map-city]');if(city){const chosen=locations.find(p=>p.id===selectedQuestId&&p.city===city.dataset.mapCity)||locations.find(p=>p.city===city.dataset.mapCity);selectQuest(chosen.id,true);questMap.showCity(chosen.city,chosen.id);return;}
 if(event.target.closest('#mobileMenu a'))closeMenu();
});
$$('dialog').forEach(dialog=>{dialog.addEventListener('close',bodyLock);dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();if(productDialog.open&&(event.key==='ArrowRight'||event.key==='ArrowLeft')){event.preventDefault();showProductPhoto(activePhoto+(event.key==='ArrowRight'?1:-1));}});
window.addEventListener('resize',()=>{if(innerWidth>600)closeMenu();},{passive:true});
if('IntersectionObserver' in window){document.documentElement.classList.add('js-ready');const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}});},{threshold:.08,rootMargin:'0px 0px -25px 0px'});$$('.reveal').forEach(el=>observer.observe(el));}

