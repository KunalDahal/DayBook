'use strict';
// Phone navigation, colour picker and Android Back.
(()=>{
const bar=document.createElement('div');bar.id='tabs';
const tabs=[['today','','Today','sun'],['go','letters','Letters to Myself','mail'],['go','books','Books','books'],['go','entertainment','Entertainment','film'],['go','settings','Settings','settings']];
bar.innerHTML=tabs.map(([a,v,t,n])=>btn(a,icon(n,25),v,'tab',t,'data-tab="'+t+'"')).join('');
document.body.append(bar);
function mark(){
  const current=['home','journal'].includes(view)?(day===today?'Today':''):view==='letter'?'Letters to Myself':({letters:'Letters to Myself',books:'Books',entertainment:'Entertainment',settings:'Settings'})[view];
  for(const b of bar.children)b.classList.toggle('on',b.dataset.tab===current);
}
new MutationObserver(mark).observe(document.querySelector('#screen'),{childList:true});

const colours=['#302b26','#9e3d28','#aa4d24','#e8894a','#f2c14e','#51683d','#7d9a57','#cddfae','#335f74','#6fa9c9','#6d5a93','#d9759a'];
let sheet=null;
const closeSheet=()=>{sheet?.remove();sheet=null};
// Android WebView has no colour chooser of its own.
document.addEventListener('click',e=>{
  const input=e.target.closest('input[type=color]');
  if(!input){if(!e.target.closest('#swatches'))closeSheet();return}
  e.preventDefault();closeSheet();
  sheet=document.createElement('div');sheet.id='swatches';
  for(const c of colours){
    const b=document.createElement('button');b.type='button';b.style.background=c;b.setAttribute('aria-label',c);
    b.onmousedown=ev=>ev.preventDefault();
    b.onclick=ev=>{ev.preventDefault();ev.stopPropagation();closeSheet();input.value=c;input.dispatchEvent(new Event('change',{bubbles:true}))};
    sheet.append(b);
  }
  (dlg.open?dlg:document.body).append(sheet);
},true);

window.mobileBack=()=>{
  if(sheet){closeSheet();return true}
  if(pick?.isConnected){selectMedia(null);return true}
  const list=document.querySelector('.picklist');if(list){document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}));list.remove();return true}
  if(dlg.open){dlg.close();return true}
  if(document.body.classList.contains('open')){document.body.classList.remove('open');return true}
  if(view==='cal')return false;
  flush().then(back,report);return true;
};
})();

// Android shrinks the page when the keyboard opens.
(()=>{
let full=innerHeight,width=innerWidth;
addEventListener('resize',()=>{
  if(innerWidth!==width){width=innerWidth;full=innerHeight}
  full=Math.max(full,innerHeight);
  const editing=document.activeElement?.matches('input,textarea,[contenteditable]');
  document.body.classList.toggle('typing',!!editing&&full-innerHeight>150);
});
})();
