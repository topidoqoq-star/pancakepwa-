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
function favorites(){get('favToggle').setAttribute('aria-pressed',String(view.onlyFav));const c=get('favCount');c.textContent=String(saves.size);c.hidden=saves.size===0;}
function render(){
 const terms=norm(view.query).trim().split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
 const found=recipes.filter(r=>(!view.onlyFav||saves.has(r.id))&&(view.filter==='Все'||r.category===view.filter||r.tags.includes(view.filter))&&terms.every(t=>matches(t,index.get(r.id))));
 if(view.sort==='fast')found.sort((a,b)=>a.time-b.time);
 if(view.sort==='az')found.sort((a,b)=>collator.compare(a.name,b.name));
 const total=found.length,max=Math.max(1,Math.ceil(total/pageSize));view.page=Math.min(max,Math.max(1,view.page));const start=(view.page-1)*pageSize;
 get('clearSearch').hidden=!view.query;get('shortcut').hidden=!!view.query;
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
let focusId=null;
function closeRecipe(restore=true){if(!view.open&&!dialog.open)return;view.open=null;combo.classList.remove('duo');side.hidden=true;side.replaceChildren();if(dialog.open){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');}get('dialogContent').replaceChildren();document.body.classList.remove('modal-open');$('.is-current')?.classList.remove('is-current');if(restore&&focusId)document.querySelector(`[data-open="${focusId}"]`)?.focus({preventScroll:true});}
function detail(r){return `<article class="detail"><div class="detail-cover">${art(r,false)}</div><div class="detail-actions">${bookmark(r)}<button type="button" class="circle close" data-close aria-label="Закрыть рецепт">${icons('close')}</button></div><div class="detail-main"><div class="card-category">${esc([r.category,...r.tags].join(' · '))}</div><h2 tabindex="-1" data-heading>${esc(r.short)}</h2>${r.short===r.base?'':`<p class="base-name">${esc(r.base)}</p>`}<p class="base-name">${esc(r.description)}</p><div class="meta">${meta(r,view.mult)}</div><div class="detail-cols"><div><h3>Ингредиенты</h3><div class="batches" aria-label="Множитель порции">${[.5,1,2].map(n=>`<button type="button" class="small-button" data-mult="${n}" aria-pressed="${n===view.mult}">${num.format(n)}×</button>`).join('')}</div><ul class="ingredients">${r.ingredients.map(([name,quantity,unit])=>`<li><span>${esc(name)}</span><strong>${num.format(quantity*view.mult)} ${esc(unit)}</strong></li>`).join('')}</ul><p class="tip">Для половины яйца взбейте целое и отмерьте половину.</p></div><div><h3>Приготовление</h3><ol class="instructions">${r.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p class="serve"><strong>Подача.</strong> ${esc(r.serve)}</p></div></div></div></article>`}
function openRecipe(id, {keep=false, focus=true}={}){const r=byId.get(id);if(!r)return;view.open=id;focusId=id;if(!keep)view.mult=1;
 const wide=media.matches&&typeof dialog.showModal==='function';const target=wide?side:get('dialogContent');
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
get('searchForm').addEventListener('submit',e=>e.preventDefault());
get('search').addEventListener('input',e=>{view.query=e.target.value;view.page=1;render()});
get('clearSearch').addEventListener('click',()=>{view.query='';view.page=1;get('search').value='';render();get('search').focus()});
get('sort').addEventListener('change',e=>{view.sort=e.target.value;view.page=1;render()});
get('favToggle').addEventListener('click',()=>reset(!view.onlyFav));
for(const link of [get('nav-catalog'),get('hero-link')])link.addEventListener('click',e=>{e.preventDefault();reset()});
get('up').addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:0,behavior:'auto'})});
let promptEvent=null;const install=get('install'), installDialog=get('installDialog');
if(location.hostname!=='appassets.androidplatform.net'&&['http:','https:'].includes(location.protocol)&&!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone)install.hidden=false;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;install.hidden=false});
addEventListener('appinstalled',()=>{install.hidden=true;promptEvent=null});
install.addEventListener('click',async()=>{if(promptEvent){const event=promptEvent;promptEvent=null;await event.prompt();}else if(typeof installDialog.showModal==='function')installDialog.showModal()});
get('closeInstall').addEventListener('click',()=>installDialog.close());
if(location.hostname!=='appassets.androidplatform.net'&&'serviceWorker' in navigator&&['https:','http:'].includes(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.filter){view.filter=b.dataset.filter;view.page=1;render();}
 else if(b.hasAttribute('data-reset'))reset();
 else if(b.dataset.page&&!b.disabled){closeRecipe(false);view.page=+b.dataset.page;render();jump();}
 else if(b.dataset.open)openRecipe(b.dataset.open);
 else if(b.hasAttribute('data-close'))closeRecipe();
 else if(b.dataset.mult&&view.open){view.mult=+b.dataset.mult;openRecipe(view.open,{keep:true,focus:false});(media.matches?side:dialog).querySelector(`[data-mult="${view.mult}"]`)?.focus({preventScroll:true});}
 else if(b.dataset.save){const id=b.dataset.save;if(saves.has(id))saves.delete(id);else saves.add(id);try{localStorage.setItem('stopka.saved.v1',JSON.stringify([...saves]));}catch{}if(view.onlyFav){render();}else{favorites();for(const save of document.querySelectorAll(`[data-save="${id}"]`)){save.setAttribute('aria-pressed',String(saves.has(id)));save.setAttribute('aria-label',`${saves.has(id)?'Убрать из избранного':'В избранное'}: ${byId.get(id).name}`);}}}
});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!dialog.open&&!installDialog.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,[contenteditable=true]')){e.preventDefault();get('search').focus();}if(e.key==='Escape'&&view.open&&!dialog.open&&!installDialog.open)closeRecipe();});
render();
})();
