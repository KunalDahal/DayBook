'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const paths={
home:'M3 10 12 2l9 8v10q0 1-1 1h-5v-7H9v7H4q-1 0-1-1z',
journal:'M12 6Q8 3 2 5v15q5-2 10 1 4-3 10-1V5Q16 3 12 6v15',
cal:'M4 5h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M2 10h20M7 14h1m4 0h1m4 0h.2M7 17h1m4 0h1',
leaf:'M12 22v-5C12 8 8 8 2 8q0 10 10 9M12 14C12 5 16 3 22 3q0 10-10 11',
stats:'M3 21V10h4v11zM10 21V3h4v18zM17 21V7h4v14z',
books:'M3 4h4v16H3zM8 3h4v17H8zM14 5l4-1 4 15-4 1zM3 8h4m1 8h4m5-1 3-1',
star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
wallet:'M20 8V6q0-1-1-1H5a3 3 0 0 0-3 3v10q0 3 3 3h15q2 0 2-2V10q0-2-2-2H5M22 12h-5a2.5 2.5 0 0 0 0 5h5',
settings:'M10 2h4l.6 2.6 2 .9 2.6-1.1 2.1 3.5-2 2 .1 3.6 2 2.1-2.2 3.6-2.5-1-2.1 1L14 22h-4l-.6-2.8-2.1-1-2.5 1-2.2-3.6 2-2.1.1-3.6-2-2 2.1-3.5 2.6 1.1 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
sun:'M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',arrow:'M3 12h18m-7-7 7 7-7 7',check:'m4 12 5 5L20 6',plus:'M5 12h14M12 5v14',x:'M6 6l12 12M18 6 6 18',menu:'M3 6h18M3 12h18M3 18h18',
pen:'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20zM14 6l4 4M4 16l4 4',
heart:'M12 21S2 14 2 8c0-6 7-8 10-2 3-6 10-4 10 2 0 6-10 13-10 13Z',
drop:'M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13ZM8 15q0 3 3 4',
lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
more:'M5 12h.1M12 12h.1M19 12h.1',quote:'M3 18v-6Q3 5 10 5v3q-4 0-4 4h4v6zM14 18v-6q0-7 7-7v3q-4 0-4 4h4v6z',
trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',photo:'M2 4h20v16H2zM2 17l6-6 4 4 3-3 7 7M17 8h.1',
cloud:'M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9M8 15l3 3 5-6',
};
function icon(n,w=21,f='none'){return `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="${f}" stroke="currentColor" stroke-width="${n=='more'?3.5:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`}
const logo=`<svg width="44" height="44" viewBox="0 0 48 48" stroke="#302822" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" fill="none"><path fill="#fffaf0" d="M6 21Q5 11 9 5q5 0 12 8q4-1 7 0Q35 4 40 6q3 6 2 16 9 20-18 20T6 21Z"/><path stroke="none" fill="#ec9852" d="M7 21Q6 11 10 6q5 2 10 8l7-1Q22 24 7 21"/><path stroke="none" fill="#60564c" d="M29 14Q36 6 39 7q3 5 2 15-9-1-12-8"/><path d="M14 26q2 3 4 0m12 0q2 3 4 0m-13 5q2 2 3-1 1 3 3 1M2 28l7 1m-6 5 6-2m37-4-7 1m6 5-6-2"/></svg>`;
const art=i=>`<i aria-hidden="true" class="art" style="--x:${i%2*100}%;--y:${Math.floor(i/2)*50}%"></i>`;
function btn(a,t,i='',c='',label='',extra=''){return `<button type="button" data-a="${a}" data-i="${esc(i)}" class="${c}" ${label?`title="${esc(label)}" aria-label="${esc(label)}"`:''} ${extra}>${t}</button>`}
const ic=(a,n,label,i='',c='',dis=false)=>btn(a,icon(n,18),i,'icon '+c,label,dis?'disabled':'');
const MOODS='Happy,Sad,Calm,Anxious,Stressed,Angry,Grateful,Motivated,Tired,Lonely,Excited,Overwhelmed,Confident,Peaceful,Neutral'.split(','),faces='😊 😢 😌 😟 😫 😠 🥹 💪 😴 🥺 🤩 🤯 😎 🕊️ 😐'.split(' ');
const slots=['Morning','Afternoon','Evening','Night'],hours=[5,10,15,18],tints=['#ffedc7','#e5efd6','#ffe1d0','#e7e5f6'];
const now=()=>new Date(Date.now()+19800000).toISOString(),date=()=>now().slice(0,10),hour=()=>+now().slice(11,13),add=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10),fmt=(d,o)=>new Date(d).toLocaleDateString('en-GB',{timeZone:'UTC',...o}),nice=(d,short=false)=>fmt(d,{weekday:short?'short':'long',day:'numeric',month:short?'short':'long',year:'numeric'}),week=(n=7)=>Array.from({length:n},(_,i)=>add(day,i-n+1)),money=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
const blank=()=>({mood:[null,null,null,null],water:Array(prefs.water.count).fill(false),quote:'',exp:[],hab:{},pages:[]});
function toast(t,delay=3000){clearTimeout(tm);$('#toast').hidden=false;$('#toast').textContent=t;if(delay)tm=setTimeout(()=>$('#toast').hidden=true,delay)}
function modal(title,html){dlg.innerHTML=`<div class="head"><h2 id="modalTitle">${title}</h2>${ic('close','x','Close')}</div>${html}`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
dlg.addEventListener('click',e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}});
const navs=[['cal','Calendar','cal'],['week','Insights','stats'],['books','Books','books'],['bucket','Bucket list','star'],['entertainment','Entertainment','film'],['letters','Letters to Myself','mail'],['settings','Settings','settings']];
let trail=[],period='Weekly';
const activeDay=()=>day===date(),canWrite=()=>(view==='journal'&&activeDay())||view==='letter';
function sidebar(){
 const current=['home','journal'].includes(view)?'cal':view==='letter'?'letters':view;
 const link=([v,t,n])=>btn('go',icon(n,22,current===v?'#b3c796':'none')+t,v,'nav '+(current===v?'active':''),'',current===v?'aria-current="page"':'');
 $('aside').innerHTML=btn('go',logo+'Daybook','cal','brand')+`<nav>${navs.slice(0,-1).map(link).join('')}</nav><div class="foot">${art(4)}<div class="settings">${link(navs.at(-1))}${link(['about','About','info'])}</div></div>`
}
function pageHeader(){
 if(!['home','journal','letter'].includes(view))return '';
 let prev=trail.at(-1),label=prev?.view==='home'?'day':prev?.view==='journal'?'Journal':navs.find(n=>n[0]===prev?.view)?.[1]||'calendar';
 return `<header class="top row ${view==='cal'?'calTop':''}">${view==='home'?ic('go','cal','Calendar','cal','round')+ic('go','stats','Insights','week','round')+ic('go','star','Bucket list','bucket','round'):['journal','letter'].includes(view)?btn('back',icon('left',17)+' Back','','btn','Back to '+label):''}<div class="grow"></div>${['home','journal'].includes(view)?`<b>${nice(day,innerWidth<600)}</b>`:''}</header>`
}
function calendar(){
 const start=month+'-01',pad=(new Date(start).getUTCDay()+6)%7,count=new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate();
 const cells=Array.from({length:count},(_,i)=>{
  const d=month+'-'+String(i+1).padStart(2,'0');
  return dateTile(d,i+1)
 }).join('');
 return `<div class="hero monthHero">${btn('calendarView',icon('filter',18)+'<span>'+calendarMode+'</span>','','btn calendarFilter','Calendar view')}<div><h1>${btn('jump',fmt(start,{month:'long',year:'numeric'})+icon('right',21),'','monthTitle','Choose month')}</h1><div class="row monthNav">${ic('mon','left','Previous month',-1,'round')}${btn('today','Today','','btn')}${ic('mon','right','Next month',1,'round',month>=today.slice(0,7))}</div></div></div>
 ${calendarMode==='Daily picture'?'<h2 class="photoMonth">A Day in Pictures</h2>':''}<section class="card monthGrid" aria-label="Calendar">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(d=>'<b>'+d+'</b>').join('')}${'<i></i>'.repeat(pad)}${cells}</section>`
}

function detailsFor(d){return Object.values(peek(d).habitInfo||{});}
function pastDay(){
 let x=peek(day);
 const entries=archivePage(x.pages);
 const habits=detailsFor(day).map(h=>{let v=x.hab[h.id];return `<div class="bar line"><b>${esc(h.n)}</b><span>${v==null?'Unlogged':v==='p'?'Paused':v==='s'?'Skipped':v==='n'?'Missed':v==='y'?'Done':esc(habitValue(h,v))}</span></div>`}).join('');
 return `<div class="card archiveCard">${head('journal','Journal','#efc598',`<span class="badge">${icon('lock',14)} Read only</span>`)}${entries}</div>${dailyPicture()}
 <div class="grid sub"><section class="card">${moodCard()}</section><section class="card water">${waterCard()}</section>
 <section class="card">${head('leaf','Habits','#b8d58a')}${habits||'<small>No habits recorded.</small>'}</section>
 <section class="card expense">${expenses()}</section></div><section class="card quote sub">${quote()}</section>`
}
function settings(){
 return intro('Settings')+`<div class="stack"><section class="card">${head('leaf','Habits','#b8d58a',btn('newh',icon('plus',17)+' Add habit','','primary'))}<div>${S.habits.map(h=>`<div class="row habit"><span class="hsym" style="--tone:${/^#[a-f0-9]{6}$/i.test(h.c)?h.c:'#dce5c5'}">${icon('leaf')}</span><div class="grow"><b>${esc(h.n)}</b><br><small>${esc(h.freq)} · ${h.type==='num'?esc(habitGoal(h)):'Yes or no'}</small></div>${ic('edith','pen','Edit '+h.n,h.id,'round')}${ic('delh','trash','Remove '+h.n,h.id,'round')}</div>`).join('')||'<p>No habits yet.</p>'}</div></section>
 <section class="card">${head('drop','Water','#8dc9e8',btn('waterSettings',icon('pen',15)+' Change','','btn'))}<p>${prefs.water.count} bottles a day · ${litres(prefs.water.ml)} each · minimum ${prefs.water.min}</p></section>
 <section class="card"><div class="bar"><h2>Theme</h2>${btn('themeSettings',esc(themeName(prefs.theme))+icon('right',15),'','btn')}</div></section>
 <section class="card"><div class="bar"><h2>Greeting</h2>${btn('rename',esc(S.name||'Set name')+icon('pen',15),'','btn')}</div></section>
 <section class="card">${head('wallet','Backups','#ffd1a2')}<p class="small">Your entries are stored locally. Restoring a backup can only update today’s entries.</p><div class="group sub">${btn('backup','Export backup','','soft')}${btn('restore','Restore backup','','btn')}</div></section>
 <section class="card"><div class="bar"><h2>About Daybook</h2>${btn('go',icon('info',18)+' About','about','btn')}</div></section></div>`
}
function go(v){
 if(view==='letter'&&v!=='letter'){activeLetter=null;view='letters';trail.pop()}

 if(v==='journal'&&!activeDay())v='home';
 if(v==='cal'){trail=[];if(view==='cal')month=today.slice(0,7)}
 else if(view!==v)trail.push({view,day,month,period,anchor,y:scrollY});
 if(v==='week'&&view!=='week')anchor=today;
 view=v;page=0;document.body.classList.remove('open');dlg.close();render();scrollTo(0,0);
}
function back(){
 if(view==='letter')activeLetter=null;let prev=trail.pop();if(!prev)return go('cal');
 ({view,day,month,period,anchor}=prev);page=0;render();scrollTo(0,prev.y)
}

function render(){
 if(view==='journal'&&!activeDay()){view='home';if(trail.at(-1)?.view==='home')trail.pop()}
 range=pick=null;sidebar();
 const screens={home:activeDay()?home:pastDay,journal,cal:calendar,week:insights,books:bookshelf,entertainment:gallery,letters:letterList,letter:journal,bucket:collection,settings,about};
 $('#screen').innerHTML=pageHeader()+screens[view]();
 if(view==='home'&&!activeDay())document.querySelectorAll('.archive [contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));document.title='Daybook · '+(navs.find(n=>n[0]===view)?.[1]||(view==='journal'?'Journal':view==='about'?'About':nice(day)));
 if(canWrite()){syncTools();all('.paper').forEach(resizePaper)}
 if(view==='home'&&!activeDay())all('.archive').forEach(resizePaper)
}
const head=(n,t,col,right='')=>`<div class="head"><h2>${icon(n,24,col)}${t}</h2>${right}</div>`;
function moodCard(){let x=peek(day);return head('heart','Mood check-in','#ffa68b',`<small>${x.mood.filter(a=>a!=null).length} of 4 logged</small>`)+`<div class="moods">${slots.map((s,i)=>{let m=x.mood[i],lock=day!=date()||hour()<hours[i],l=day!=date()?'No entry':'Locked',title=lock?(day!=date()?'Past moods are read-only':'Unlocks at '+hours[i]+':00 IST'):'Log '+s.toLowerCase()+' mood';return btn('mood',s+art(i)+`<span class="${m!=null?'filled':''}">${m!=null?MOODS[m]:lock?icon('lock',13)+l:icon('plus',14)+' Log'}</span>`,i,'slot',title,`style="--tint:${tints[i]}" ${lock?'disabled':''}`)}).join('')}</div>`}
function bottle(on){return `<svg viewBox="0 0 64 100" stroke-linejoin="round" stroke-linecap="round" stroke="#354953" stroke-width="2.2" fill="none" aria-hidden="true"><ellipse cx="32" cy="94" rx="24" ry="4" fill="#d3e4e4" stroke="none"/><path d="M23 16v6C22 29 11 30 11 41L12 85q0 8 9 8h23q9 0 9-8l.5-44c0-11-11-12-12-19v-6Z" fill="#ffffffae"/><path stroke="none" fill="${on?'#82c7eb':'#d6eaf1'}" d="M14 ${on?39:80}q10-4 18 0t19 0v5L50 85q0 5-6 5H21q-6 0-6-5Z"/><rect x="19" y="6" rx="4" width="26" height="11" fill="${on?'#629cbf':'#a8cde0'}"/><path d="M25 9v5m5-5v5m5-5v5m5-5v5" stroke-width="1.3"/><path d="M18 41v10m0 6v2" stroke="white" stroke-width="3"/><path d="${on?'M24 62l6 6 12-15':'M32 51q-11 11-6 17a8 8 0 0 0 12 0q5-6-6-17Z'}" stroke="${on?'#224c66':'#6595ad'}" stroke-width="${on?3:1.6}" fill="${on?'none':'#baddec'}"/></svg>`}
const litres=ml=>ml<1000?ml+' ml':+(ml/1000).toFixed(2)+' L';
function waterCard(){const n=water(day),g=goalOf(day);return head('drop','Water','#8dc9e8',`<span class="badge blue">${n} / ${g.count} bottles</span>`)+`<div class="bottles">${peek(day).water.map((v,i)=>btn('water',bottle(v),i,'',(v?'Unmark':'Log')+' bottle '+(i+1)+', '+g.ml+' ml',`aria-pressed="${!!v}" ${activeDay()?"":"disabled"}`)).join('')}</div><div class="bar waterfoot"><b>${litres(n*g.ml)}</b><span>Goal · ${g.min===g.count?g.count:g.min+'–'+g.count} × ${litres(g.ml)}</span></div>`}
const met=(h,x)=>h.type=='yn'?x=='y':typeof x=='number'&&(h.mode=='At most'?x<=+h.target:x>=+h.target),mark=x=>x==null?'?':x==='p'?'Paused':x==='s'?'Skip':x==='y'?'✓':x==='n'?'×':x;
function habitsCard(){let x=peek(day).hab;
return head('leaf','Habits','#b8d58a')+`<div>${S.habits.map(h=>{let v=x[h.id],ok=met(h,v),yn=h.type=='yn',sub=yn?h.freq:habitGoal(h);return `<div class="row habit">${btn('info',`<span class="hsym" style="--tone:${/^#[a-f\d]{6}$/i.test(h.c)?h.c:'#ebe3d2'}">${icon(/read/i.test(h.n)?'journal':/study/i.test(h.n)?'pen':'leaf')}</span><span>${esc(h.n)}<small>${esc(sub+(h.progress||''))}</small></span>`,h.id,'grow hname')}${yn?btn('tick',ok?icon('check',18):mark(v),h.id,(v=='s'||v==='p'?'btn':'check')+(ok?' ok':''),(ok?'Unmark ':'Complete ')+h.n):btn('log',v==null?icon('plus',15)+' Log':v==='p'?'Paused':v=='s'?'Skipped':esc(habitValue(h,v)),h.id,'btn '+(ok?'yes':''),'Log '+h.n)}${ic('log','more','More options for '+h.n,h.id)}</div>`}).join('')||'<p class="empty">Add habits in Settings.</p>'}</div>`}
function expenses(full=activeDay()){let l=peek(day).exp;return head('wallet','Expenses','#ffb881',full?btn('exp',icon('plus',16)+' Add expense','','ghost'):'')+`<div class="bar"><span class="amount">${money(sum(day))}</span><small>${day==today?'Spent today':'Spent that day'}</small></div><div class="sub">${l.map(([n,m],i)=>`<div class="row line"><span class="grow">${esc(n)}</span><b>${money(m)}</b>${full?ic('exp','pen','Edit expense',i)+ic('removeExp','trash','Remove expense',i):''}</div>`).reverse().join('')||'<small>No expenses logged.</small>'}</div>`}
function quote(){return art(5)+head('quote','Quote of the day','#adc285',day==today?ic('quote','pen','Edit quote'):'')+btn('quote',esc(peek(day).quote||(day==today?'Add a line worth keeping…':'No quote this day.')),'','hand','',day==today?'':'disabled')}
function home(){let h=hour(),greet=h<5?'Still up':h<12?'Good morning':h<17?'Good afternoon':'Good evening',x=peek(day);
return `<div class="hero"><div><h1>${day==today?greet+(S.name?', '+esc(S.name):'')+(h<5?'?':'!'):fmt(day,{weekday:'long',day:'numeric',month:'long'})}</h1><div class="hand">${day==today?'One little moment at a time.':'A little look back.'}</div>${btn('write',icon('pen',18)+'Write in journal','','primary')}</div></div><div class="grid"><section id="moods" class="card">${moodCard()}</section><section id="water" class="card water">${waterCard()}</section><section id="habits" class="card">${habitsCard()}</section><section id="expenses" class="card expense">${expenses()}</section></div>${dailyPicture()}<section class="card quote" id="quote">${quote()}</section>`}
function intro(title,sub='',act=''){return `<div class="bar intro"><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${act}</div>`}
function plain(x){let t=document.createElement('template');t.innerHTML=x||'';return t.content.textContent}
function periodStart(d,p=period){
 if(p==='Daily')return d;
 if(p==='Yearly')return d.slice(0,4)+'-01-01';
 if(p==='Monthly')return d.slice(0,7)+'-01';
 return add(d,-((new Date(d).getUTCDay()+6)%7))
}
function movePeriod(d,n,p=period){
 const a=periodStart(d,p);if(p==='Daily')return add(a,n);if(p==='Weekly')return add(a,n*7);
 const v=new Date(a);v.setUTCMonth(v.getUTCMonth()+n*(p==='Yearly'?12:1));return v.toISOString().slice(0,10)
}
function dateList(a,b){let list=[];for(let d=a;d<=b;d=add(d,1))list.push(d);return list}
const pct=(n,d)=>d?Math.round(100*n/d)+'%':'—',shortDate=d=>fmt(d,{day:'numeric',month:'short'}),written=x=>x.pages.some(p=>p?.h&&(/<(img|video|table)\b/i.test(p.h)||plain(p.h).trim()));
const shelves=['Reading','Read'],opts=(a,v)=>a.map(s=>`<option ${s===v?'selected':''}>${esc(s)}</option>`).join('');
const wishPicture=k=>k.img?`<img src="${esc(k.img)}" alt="">`:`<span class="wishBlank">${icon('star',56,'#fff5dc')}</span>`;
const wishStamp=k=>k.done?`<span class="wishStamp">${icon('check',14)} Done</span>`:'';
function collection(){
 const cards=S.bucket.map((k,i)=>btn('wishDetails',
  `<span class="wishArt">${wishPicture(k)}${wishStamp(k)}<span class="wishHint">Open</span></span><span class="wishText"><strong>${esc(k.n)}</strong><small>${esc(k.c)}</small></span>`,
  i,'wishCard'+(k.done?' done':''),k.n+(k.done?' (completed)':''))).join('');
 return hero('wishes','Bucket list',S.bucket.filter(k=>k.done).length+' of '+S.bucket.length+' completed',btn('newItem',icon('plus',17)+' Add wish','','primary'))+
 (cards?'<div class="wishGrid">'+cards+'</div>':'<div class="card empty">'+art(5)+'What would you love to do someday?</div>')
}
function wishDetails(i,celebrate=false){
 const k=S.bucket[i];
 const burst=celebrate?'<span class="burst" aria-hidden="true">'+Array.from({length:18},(_,n)=>`<i style="--turn:${n*20}deg;--far:${n%3*34+90}px;--tone:${['#e8894a','#7d9a57','#f2c14e','#d9655f','#6fa9c9'][n%5]}"></i>`).join('')+'</span>':'';
 modal(esc(k.n),`<div class="wishFocus${k.done?' done':''}${celebrate?' celebrate':''}"><div class="wishBig">${wishPicture(k)}${wishStamp(k)}${burst}</div>${k.c?`<p class="caption">${esc(k.c)}</p>`:''}
 ${btn('done',icon('check',20)+(k.done?' Completed':' Mark as complete'),i,'wishToggle '+(k.done?'soft':'primary'),'',`aria-pressed="${!!k.done}"`)}
 ${k.done?'<small class="center">Tap Completed to move it back to your list.</small>':''}
 <div class="bar">${btn('delItem',icon('trash',16)+' Remove',i,'ghost')}${btn('editWish',icon('pen',16)+' Edit wish',i,'btn')}</div></div>`)
}
const field=(label,id,v='',type='text',attrs='')=>`<label>${label}<input name="${id}" value="${esc(v)}" type="${type}" ${attrs}></label>`,sel=(label,id,a,v)=>`<label>${label}<select name="${id}">${opts(a,v)}</select></label>`;
function form(t,html,submit,fn,extra=''){modal(t,`<form class="stack">${html}<div class="bar">${extra||btn('close','Cancel','','ghost')}<button class="primary">${submit}</button></div><small id="err" class="warn" hidden></small></form>`);let form=$('#dialog form');form.onsubmit=async e=>{e.preventDefault();if(today!==date()||((view==='home'||view==='journal')&&!activeDay())){rollover();return}let data=Object.fromEntries(new FormData(form));for(let k in data)if(typeof data[k]=='string')data[k]=data[k].trim();let b=form.querySelector('button.primary');b.disabled=true;try{await fn(data);dlg.close()}catch(e){b.disabled=false;$('#err').hidden=false;$('#err').textContent=e.message}}}
const must=v=>{if(!v)throw Error('Please fill in the required details.')};
function confirmDelete(t,f){modal('Remove '+t+'?',`<p>This action can’t be undone.</p><div class="bar sub">${btn('close','Cancel','','btn')}<button id="yes" class="danger">Remove</button></div>`);$('#yes').onclick=async()=>{dlg.close();try{await f();render()}catch(err){toast(err.message)}}}
function mood(i){if(day!=date()||hour()<hours[i])return;modal(slots[i]+' mood',`<div class="choices">${MOODS.map((m,j)=>btn('setMood',`<span>${faces[j]}</span>${m}`,i+','+j,peek(day).mood[i]==j?'active':'')).join('')}</div><div class="center sub">${btn('setMood','Clear mood',i+',','ghost')}</div>`)}
function logHabit(h){let v=peek(day).hab[h.id],choices=h.type=='yn'?[['y','Done'],['n','Missed'],['s','Skip'],['p','Pause today'],['','Clear']]:[['s','Skip today'],['p','Pause today'],['','Clear']];
let actions=`<div class="group">${choices.map(([a,t])=>btn('status',t,h.id+','+a,v===a?'soft':'btn')).join('')}</div><small>Pause removes today from the schedule. Skip keeps it on the schedule.</small>`;
if(h.type=='yn')return modal(esc(h.n),'<p>'+esc(h.q)+'</p>'+actions);
const clock=h.tracking==='time';
const value=typeof v==='number'?(clock?clockText(v):v):'';
form(esc(h.n),'<p>'+esc(h.q||habitGoal(h))+'</p>'+field(clock?'Actual time':esc(h.unit),'value',value,clock?'time':'number',(clock?'':'min="0" step="any" ')+'required autofocus')+actions,
 'Save',x=>logValue(h.id,'measure',clock?clockMinutes(x.value):+x.value))}
function info(h){modal(esc(h.n),`<div class="stack"><p>${esc(h.q)}</p><b>${esc(h.freq)} ${h.type=='num'?' · '+esc(habitGoal(h)):''}</b><p>${esc(h.notes)}</p><h3>Last 28 days</h3><div class="days">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(d=>'<small>'+d+'</small>').join('')}${'<i></i>'.repeat((new Date(week(28)[0]).getUTCDay()+6)%7)}${week(28).map(d=>`<span title="${nice(d)}" class="${peek(d).habitInfo?.[h.id]&&met(peek(d).habitInfo[h.id],peek(d).hab[h.id])?'yes':''}">${+d.slice(-2)}<br><b>${esc(mark(peek(d).hab[h.id]))}</b></span>`).join('')}</div><small>? Unlogged · × Missed · ✓ Done</small><div class="bar">${btn('close','Back','','btn')}${btn('log','Log habit',h.id,'primary')}</div></div>`)}
