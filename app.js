'use strict';
(() => {
const $=s=>document.querySelector(s), get=id=>document.getElementById(id);
const recipes=window.RECIPES, byId=new Map(recipes.map(r=>[r.id,r])), pageSize=9;
const norm=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е').normalize('NFC');
const index=new Map(recipes.map(r=>[r.id,norm(`панкейки ${r.name} ${r.category} ${r.tags.join(' ')} ${r.description} ${r.ingredients.map(i=>i[0]).join(' ')}`)]));
const filterNames=['Все','Классика','Ягоды','Фрукты','Шоколад','Злаки','Сытные','Растительные'];
const media=matchMedia('(min-width: 900px)');
const icons=(n)=>`<svg aria-hidden="true" class="icon"><use href="#i-${n}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const num=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3});
const count=(n,a,b,c)=>{const v=n%100,k=n%10;return v>10&&v<20?c:k===1?a:k>1&&k<5?b:c};
const pieces=n=>`${n} ${count(n,'панкейк','панкейка','панкейков')}`;
let saves=new Set(); try{const a=JSON.parse(localStorage.getItem('stopka.saved.v1')||'[]');if(Array.isArray(a))saves=new Set(a.filter(id=>byId.has(id)))}catch{}
const view={query:'',sort:'editorial',filter:'Все',onlyFav:false,page:1,open:null,mult:1};
const matches=(token,terms)=>terms.includes(token)||(token.length>=5&&terms.includes(token.slice(0,token.length-2)));
const collator=new Intl.Collator('ru');
const results=get('results'), list=get('recipes'), dialog=get('recipeDialog'), combo=get('catalog-content'), side=get('side');
const bookmark=(r)=>`<button type="button" class="circle save" data-save="${r.id}" aria-pressed="${saves.has(r.id)}" aria-label="${saves.has(r.id)?'Убрать из избранного':'В избранное'}: ${esc(r.name)}">${icons('book')}</button>`;
const meta=(r,m=1)=>`<span>${icons('clock')} ${r.time} мин</span><span>${pieces(Math.ceil(r.yield_*m))}</span>`;
const art=(r,loading)=>`<img src="art/${r.art}.svg" width="520" height="260" alt="" decoding="async"${loading?' loading="lazy"':''}>`;
const group=r=>r.tags[0]||r.category;
function card(r){return `<article class="card${view.open===r.id?' is-current':''}" data-id="${r.id}"><figure class="cardimg">${art(r,true)}</figure><div class="card-body"><div class="card-category">${esc(group(r))}</div><h3 class="card-title"><button class="card-button" type="button" data-open="${r.id}">${esc(r.name)}</button></h3><p class="card-desc">${esc(r.description)}</p><div class="meta">${meta(r)}</div></div>${bookmark(r)}</article>`}
function favorites(){get('dockCatalog').setAttribute('aria-pressed',String(!view.onlyFav));get('favToggle').setAttribute('aria-pressed',String(view.onlyFav));const c=get('favCount');c.textContent=String(saves.size);c.hidden=saves.size===0;}
function render(){
 const terms=norm(view.query).trim().split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
 const found=recipes.filter(r=>(!view.onlyFav||saves.has(r.id))&&(view.filter==='Все'||r.category===view.filter||r.tags.includes(view.filter))&&terms.every(t=>matches(t,index.get(r.id))));
 if(view.sort==='fast')found.sort((a,b)=>a.time-b.time);
 if(view.sort==='az')found.sort((a,b)=>collator.compare(a.name,b.name));
 const total=found.length,max=Math.max(1,Math.ceil(total/pageSize));view.page=Math.min(max,Math.max(1,view.page));const start=(view.page-1)*pageSize;
 const query=view.query.trim();get('clearSearch').hidden=!view.query;get('removeQuery').hidden=!query;get('removeQuery').textContent=query?`«${query}» ×`:'';get('removeQuery').setAttribute('aria-label','Сбросить поисковый запрос');
 get('quickHint').textContent=query?(total?`Найдено: ${total}. Нажмите Enter, чтобы открыть результаты.`:'Ничего не найдено. Попробуйте другое слово.'):'Ищите по названию или ингредиентам: например, «кефир черника».';
 if(view.open&&!found.slice(start,start+pageSize).includes(byId.get(view.open)))closeRecipe(false);
 get('catalog-title').textContent=view.onlyFav?'Избранное':'Найти свой панкейк';
 for(const b of get('filters').children)b.setAttribute('aria-pressed',String(b.dataset.filter===view.filter));
 favorites();
 results.textContent=total?`${start+1}–${Math.min(start+pageSize,total)} из ${total} · Страница ${view.page} из ${max}`:'0 рецептов';
 list.innerHTML=total?found.slice(start,start+pageSize).map(card).join(''):`<div class="empty"><h3>${view.onlyFav&&!saves.size?'Избранное пока пусто':'Ничего не нашлось'}</h3><p>${view.onlyFav&&!saves.size?'Нажмите на закладку на карточке, чтобы сохранить рецепт.':'Попробуйте другое слово или снимите фильтры.'}</p><button class="small-button" type="button" data-reset>${view.onlyFav&&!saves.size?'К каталогу':'Сбросить фильтры'}</button></div>`;
 const btn=(n,body,label,cls='',off=false)=>`<button type="button" class="${cls}" data-page="${n}" aria-label="${label}"${cls===''&&n===view.page?' aria-current="page"':''}${off?' disabled':''}>${body}</button>`;
 let buttons=[];
 for(let i=1;i<=max;i++){if(max<=5||i===1||i===max||Math.abs(i-view.page)<=1||(view.page<3&&i<=3)||(view.page>max-2&&i>=max-2))buttons.push([i,btn(i,i,`Страница ${i}`)]);}
 get('pages').innerHTML=max===1?'':btn(view.page-1,icons('arrow'),'Предыдущая страница','prev',view.page===1)+buttons.map(([n,h],i)=>(i>0&&n-buttons[i-1][0]>1?'<span class="ellipsis" aria-hidden="true">…</span>':'')+h).join('')+btn(view.page+1,icons('arrow'),'Следующая страница','next',view.page===max);
}
function jump(){get('catalog').scrollIntoView({block:'start'}); get('catalog').focus({preventScroll:true});}
function reset(fav=false){closeRecipe(false);view.onlyFav=fav;view.query='';view.filter='Все';view.page=1;get('search').value='';render();jump();}
let focusId=null, openingDaily=false;
function closeRecipe(restore=true){if(!view.open&&!dialog.open)return;view.open=null;combo.classList.remove('duo');side.hidden=true;side.replaceChildren();if(dialog.open){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');}get('dialogContent').replaceChildren();document.body.classList.remove('modal-open');$('.is-current')?.classList.remove('is-current');if(restore&&focusId)(openingDaily?$('#daily [data-open]'):document.querySelector(`.listing [data-open="${focusId}"]`))?.focus({preventScroll:true});openingDaily=false;}
function detail(r){return `<article class="detail"><div class="detail-cover">${art(r,false)}</div><div class="detail-actions">${bookmark(r)}<button type="button" class="circle close" data-close aria-label="Закрыть рецепт">${icons('close')}</button></div><div class="detail-main"><div class="card-category">${esc([r.category,...r.tags].join(' · '))}</div><h2 tabindex="-1" data-heading>${esc(r.short)}</h2>${r.short===r.base?'':`<p class="base-name">${esc(r.base)}</p>`}<p class="base-name">${esc(r.description)}</p><div class="meta">${meta(r,view.mult)}</div><div class="detail-cols"><div><h3>Ингредиенты</h3><div class="batches" aria-label="Множитель порции">${[.5,1,2].map(n=>`<button type="button" class="small-button" data-mult="${n}" aria-pressed="${n===view.mult}">${num.format(n)}×</button>`).join('')}</div><ul class="ingredients">${r.ingredients.map(([name,quantity,unit])=>`<li><span>${esc(name)}</span><strong>${num.format(quantity*view.mult)} ${esc(unit)}</strong></li>`).join('')}</ul><p class="tip">Для половины яйца взбейте целое и отмерьте половину.</p></div><div><h3>Приготовление</h3><ol class="instructions">${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p class="serve"><strong>Подача.</strong> ${esc(r.serve)}</p></div></div></div></article>`}
function openRecipe(id, {keep=false, focus=true,daily=false}={}){const r=byId.get(id);if(!r)return;view.open=id;focusId=id;if(!keep){view.mult=1;openingDaily=daily;}
 const wide=!openingDaily&&media.matches&&typeof dialog.showModal==='function';const target=wide?side:get('dialogContent');
 target.innerHTML=detail(r);
 $('.is-current')?.classList.remove('is-current');document.querySelector(`[data-id="${id}"]`)?.classList.add('is-current');
 if(wide){get("dialogContent").replaceChildren();if(dialog.open)dialog.close();document.body.classList.remove('modal-open');combo.classList.add('duo');side.hidden=false;if(!keep){side.scrollTop=0;const top=side.getBoundingClientRect().top;if(top>innerHeight-130||top<0)results.scrollIntoView({block:'start'});}}
 else {side.replaceChildren();combo.classList.remove('duo');side.hidden=true;if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}document.body.classList.add('modal-open');if(!keep)dialog.scrollTop=0;}
 if(focus)target.querySelector('[data-heading]').focus({preventScroll:true});
}
if(media.addEventListener)media.addEventListener('change',()=>view.open&&openRecipe(view.open,{keep:true}));else media.addListener(()=>view.open&&openRecipe(view.open,{keep:true}));
dialog.addEventListener('cancel',e=>{e.preventDefault();closeRecipe()});dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeRecipe();}});
get('filters').innerHTML=filterNames.map(f=>`<button type="button" class="chip" data-filter="${f}" aria-pressed="${f===view.filter}">${f}</button>`).join('');
get('edition').innerHTML=`${recipes.length} РЕЦЕПТОВ<br><span>В ЭТОМ ВЫПУСКЕ</span>`;
const dock=get('bottomLayer'), searchBox=get('quickSearch'), search=get('search'), dockSearch=get('dockSearch');
function showSearch(show,restore=false){
 searchBox.hidden=!show;dock.classList.toggle('search-open',show);dockSearch.setAttribute('aria-expanded',String(show));
 if(show){setNetworkNotice(false);search.focus();}else if(restore)dockSearch.focus();
}
function changeQuery(value){view.query=value;view.page=1;render();}
get('searchForm').addEventListener('submit',e=>{e.preventDefault();showSearch(false);jump();});
search.addEventListener('input',e=>changeQuery(e.target.value));
get('clearSearch').addEventListener('click',()=>{search.value='';changeQuery('');search.focus();});
get('removeQuery').addEventListener('click',()=>{search.value='';changeQuery('');get('catalog').focus({preventScroll:true});});
get('sort').addEventListener('change',e=>{view.sort=e.target.value;view.page=1;render()});
dockSearch.addEventListener('click',()=>showSearch(searchBox.hidden,true));get('dismissSearch').addEventListener('click',()=>showSearch(false,true));
get('dockCatalog').addEventListener('click',()=>{showSearch(false);reset()});
get('favToggle').addEventListener('click',()=>{showSearch(false);reset(!view.onlyFav)});
for(const link of [get('nav-catalog'),get('hero-link')])link.addEventListener('click',e=>{e.preventDefault();showSearch(false);reset()});
get('up').addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:0,behavior:'auto'})});
if(window.visualViewport){const fit=()=>{const v=window.visualViewport;dock.style.setProperty('--keyboard-gap',`${v.scale===1?Math.max(0,innerHeight-v.height-v.offsetTop):0}px`);};visualViewport.addEventListener('resize',fit);visualViewport.addEventListener('scroll',fit);fit();}
const dailyIds=['milk-blue','kefir-plain','butter-apple','ricotta-rasp','oat-banana','saltcorn-scallion','coconut-pumpkin','buckwheat-poppy','saltkefir-mushroom','milk-cherry','chickpea-carrot','rye-pepper','yogurt-pear','whole-dates','oatmilk-cocoa','potato-spinach','ricotta-plain','coconut-cranberry'];
const dailyPool=dailyIds.map(id=>byId.get(id)).filter(Boolean);let dailyDay='';
function daily(){
 const d=new Date(),date=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');if(date===dailyDay||!dailyPool.length)return;dailyDay=date;
 let stored=null;try{stored=JSON.parse(localStorage.getItem('stopka.daily.v1')||'null');}catch{}
 // Shuffle a local-date seed for a deterministic fallback across reloads without storage.
 let hash=2166136261;for(const ch of date)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
 const choice=stored?.date===date?dailyPool.find(r=>r.id===stored.id):null;
 let r=choice;
 if(!r){const pool=dailyPool.filter(item=>item.id!==stored?.id);r=pool[Math.floor(Math.random()*pool.length)]||dailyPool[(hash>>>0)%dailyPool.length];}
 try{localStorage.setItem('stopka.daily.v1',JSON.stringify({date,id:r.id}));}catch{}
 const el=get('daily');el.innerHTML=`<figure>${art(r,false)}</figure><div><div class="eyebrow"><span></span> РЕКОМЕНДАЦИЯ ДНЯ</div><h2 id="daily-title">${esc(r.name)}</h2><p>${esc(r.description)}</p><div class="meta">${meta(r)}</div></div><div class="daily-actions"><button class="daily-open" type="button" data-open="${r.id}" data-daily>Открыть рецепт ${icons('arrow')}</button>${bookmark(r)}</div>`;el.hidden=false;
}
daily();setInterval(daily,60_000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)daily()});
let promptEvent=null;const install=get('install'), installDialog=get('installDialog');
if(location.hostname!=='appassets.androidplatform.net'&&['http:','https:'].includes(location.protocol)&&!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone)install.hidden=false;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;install.hidden=false});
addEventListener('appinstalled',()=>{install.hidden=true;promptEvent=null});
install.addEventListener('click',async()=>{if(promptEvent){const event=promptEvent;promptEvent=null;await event.prompt();}else if(typeof installDialog.showModal==='function')installDialog.showModal()});
get('closeInstall').addEventListener('click',()=>installDialog.close());
const webBuild=location.hostname!=='appassets.androidplatform.net'&&['https:','http:'].includes(location.protocol);
const notice=get('networkNotice'), badge=get('offlineBadge'), status=get('networkStatus'), retry=get('networkRetry');
let connection=null, pendingConnection=null, useCache=false, recheck=0;
function networkText(){get('networkMessage').textContent=useCache?'Открыта сохранённая копия. Рецепты, поиск и избранное доступны без интернета.':'Эта страница уже открыта. Для первого полного сохранения каталога понадобится связь.';}
function setNetworkNotice(open){notice.hidden=!open;badge.hidden=connection!==false||open;if(open)networkText();}
function setConnection(online,reopen=false){
 const changed=connection!==online;connection=online;
 if(online){if(changed&&connection===true){setNetworkNotice(false);if(status.textContent)status.textContent='Связь с сервером восстановлена.';}} 
 else {if(changed||reopen){if(!searchBox.hidden)badge.hidden=false;else setNetworkNotice(true);}status.textContent='Нет связи с сервером.';}
}
async function probe(reopen=false){
 if(!webBuild)return;if(navigator.onLine===false){setConnection(false,reopen);return;}
 if(pendingConnection)return pendingConnection;
 retry.disabled=true;const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),3800);
 pendingConnection=(async()=>{try{const url=new URL('connection.json',location.href);url.searchParams.set('_',Date.now());const r=await fetch(url,{cache:'no-store',signal:controller.signal});if(!r.ok||((await r.json()).app!=='stopka'))throw Error('offline');setConnection(true);}catch{setConnection(false,reopen);}finally{clearTimeout(timeout);retry.disabled=false;pendingConnection=null;}})();return pendingConnection;
}
if(webBuild){
 get('networkDismiss').addEventListener('click',()=>{setNetworkNotice(false);badge.focus();});
 badge.addEventListener('click',()=>{showSearch(false);setNetworkNotice(true);retry.focus();});
 retry.addEventListener('click',()=>probe(true));
 const checkSoon=()=>{clearTimeout(recheck);recheck=setTimeout(()=>probe(),650);};
 addEventListener('online',()=>{if(pendingConnection)pendingConnection.then(checkSoon);else checkSoon();});addEventListener('offline',()=>setConnection(false));
 addEventListener('focus',()=>probe());document.addEventListener('visibilitychange',()=>{if(!document.hidden)probe();});
 let lastProbe=0;
 setInterval(()=>{const now=Date.now(),period=connection===false?2500:30000;if(!document.hidden&&now-lastProbe>=period){lastProbe=now;probe();}},1250);
 if('serviceWorker' in navigator){
  const ready=async()=>{if(!('caches' in window))return;try{const saved=await caches.match(new URL('./',location.href));useCache=Boolean(saved);if(!notice.hidden)networkText();}catch{}};
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(ready).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',ready);
 }
 probe();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.filter){view.filter=b.dataset.filter;view.page=1;render();}
 else if(b.hasAttribute('data-reset'))reset();
 else if(b.dataset.page&&!b.disabled){closeRecipe(false);view.page=+b.dataset.page;render();jump();}
 else if(b.dataset.open){showSearch(false);openRecipe(b.dataset.open,{daily:b.hasAttribute('data-daily')});}
 else if(b.hasAttribute('data-close'))closeRecipe();
 else if(b.dataset.mult&&view.open){view.mult=+b.dataset.mult;openRecipe(view.open,{keep:true,focus:false});(media.matches&&!openingDaily?side:dialog).querySelector(`[data-mult="${view.mult}"]`)?.focus({preventScroll:true});}
 else if(b.dataset.save){const id=b.dataset.save;if(saves.has(id))saves.delete(id);else saves.add(id);try{localStorage.setItem('stopka.saved.v1',JSON.stringify([...saves]));}catch{}if(view.onlyFav)render();else favorites();for(const save of document.querySelectorAll(`[data-save="${id}"]`)){save.setAttribute('aria-pressed',String(saves.has(id)));save.setAttribute('aria-label',`${saves.has(id)?'Убрать из избранного':'В избранное'}: ${byId.get(id).name}`);}}
});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!dialog.open&&!installDialog.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,[contenteditable=true]')){e.preventDefault();showSearch(true);}if(e.key==='Escape'&&!searchBox.hidden){showSearch(false,true);return;}if(e.key==='Escape'&&view.open&&!dialog.open&&!installDialog.open)closeRecipe();});
render();
})();
