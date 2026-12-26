'use strict';
// Only the desktop host reads and writes persistent data.
const waiting = new Map();
let sequence=0;
function rpc(op,fields={}){
  return new Promise((resolve,reject)=>{
    const id=++sequence;
    waiting.set(id,{resolve,reject});
    chrome.webview.postMessage({id,op,fields});
  });
}
chrome.webview.addEventListener('message',({data})=>{
  const request=waiting.get(data.id);
  if(!request)return;
  waiting.delete(data.id);
  if(data.error)request.reject(Error(data.error));
  else request.resolve(data.value);
});
let today,day,month,anchor,view='cal',page=0,range,pick,tm;
let prefs={water:{count:4,ml:750,min:2},theme:'cipla-cat'};
let S={days:{},books:[],bucket:[],habits:[],name:''};
const mediaPath=name=>/^\d{8}-\d{6}-[0-9a-f]{24}\.(jpg|png|webp|gif|mov|mp4|webm)$/.test(name)?'../../data/media/'+name:'';
const peek=d=>S.days[d]||blank();
function current(){
  if(view==='letter')return activeLetter;
  if(!activeDay()||day!==today)throw Error('This day is read only.');
  return S.days[day];
}
const sum=d=>peek(d).exp.reduce((t,x)=>t+Math.round(Number(x[1])*100),0)/100;
const water=d=>peek(d).water.filter(Boolean).length;
const goalOf=d=>peek(d).goal||prefs.water;
const dlg=document.querySelector('#dialog');
function fromHabit(row){
  const h=row.habit;
  const freq={daily:'Every day',every:'Every '+h.days+' days',week:h.times+' times per week',month:h.times+' times per month',period:h.times+' times in '+h.days+' days'};
  return {start:row.start,due:row.due,paused:row.status==='paused'||!!(row.paused||h.paused),tracking:h.tracking||"",id:row._id,n:h.name,q:h.question,c:h.color,goal:h.goal,notes:h.notes,
    target:h.target,unit:h.unit,mode:h.direction==='most'?'At most':'At least',
    type:h.kind==='measure'?'num':'yn',freq:freq[h.frequency],raw:h,
    progress:row.due===false?' · Off day':row.completed!=null?' · '+row.completed+'/'+h.times:''};
}
async function loadDay(d){
  const r=await rpc('day',{day:d});
  const x=blank();
  x.mood=slots.map(s=>{const n=r.mood?.[s.toLowerCase()];return n==null?null:n-1});
  x.goal={count:r.water?.count??4,ml:r.water?.ml??750,min:r.water?.min??2};
  x.water=['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'].slice(0,x.goal.count).map(key=>!!r.water?.[key]);
  x.waterLogged=!!r.water?.logged||x.water.some(Boolean);
  x.picture=mediaPath(r.picture?.file);
  x.quote=r.quote?.text??'';
  x.exp=(r.expense?.entries||[]).map(e=>[e.note,e.amount]);
  x.habitInfo={};
  for(const row of r.habits){
    x.habitInfo[row._id]=fromHabit(row);
    x.hab[row._id]=({skip:'s',paused:'p',yes:'y',no:'n',measure:row.value})[row.status]??null;
  }
  x.pages=loadPages(r.text?.html,r.media?.items||[]);
  S.days[d]=x;
  reportDirty=true;
  if(d===today)S.habits=Object.values(x.habitInfo);
}
async function historyDays(since=''){
  const dates=await rpc('dates');
  for(const d of dates)if(d>=since&&d<=today&&!S.days[d])await loadDay(d);
}
async function shelvesData(){
  S.books=(await rpc('books')).map(b=>({id:b.id,n:b.name,caption:b.caption||'',review:b.review||'',a:b.author,y:b.year,g:b.genre,t:b.pages,pg:b.page,
    s:b.status||(b.page===b.pages?'Read':'Reading'),added:b.added||0,img:mediaPath(b.poster)}));
  S.titles=await rpc('entertainment');
  S.letters=await rpc('letters');
  S.bucket=(await rpc('bucket')).map(b=>({n:b.name,c:b.caption,img:mediaPath(b.image),done:b.status}));
}
async function change(op,fields={},target=today){
  if(target!==today||target!==date())throw Error('This day is read only.');
  await rpc(op,{...fields,day:target});
  if(op.startsWith('title.')||op.startsWith('book.')||op.startsWith('bucket.'))await shelvesData();
  else await loadDay(target);
  render();
}
async function choose(d){
  if(d>today)return;
  if(!S.days[d])await loadDay(d);
  day=d;month=d.slice(0,7);go('home');
}
function logValue(id,status,value){
  current();
  return change('habit.log',{id,status,value},day);
}
let switching=false, hourSeen;
async function rollover(){
  if(!today||switching||today===date())return;
  switching=true;
  const old=today;
  const next=date();
  dlg.close();
  if(view==='letter')await flush();
  clearTimeout(pendingSave);
  document.querySelectorAll('[contenteditable]').forEach(el=>el.removeAttribute('contenteditable'));
  try{
    await loadDay(next);
    await loadDay(old);
    today=next;
    S.letters=await rpc('letters');
    S.habits=Object.values(peek(today).habitInfo);
    if(month===old.slice(0,7))month=today.slice(0,7);
    if(anchor===old)anchor=today;
    render();
    toast('A new day has started. Yesterday is read only.');
  }finally{switching=false;}
}
async function init(){
  day=today=anchor=date();month=day.slice(0,7);hourSeen=hour();
  render();
  prefs=await rpc('prefs');
  applyTheme(prefs.theme);
  S.name=await rpc('greeting');
  await loadDay(day);
  await shelvesData();
  render();
  setInterval(()=>{
    rollover().catch(report);
    if(hourSeen!==hour()){
      hourSeen=hour();
      if($('#moods'))$('#moods').innerHTML=moodCard();
    }
  },1000);
  addEventListener('focus',()=>rollover().catch(report));
}
function report(e){toast(e.message||String(e),6000)}
addEventListener('unhandledrejection',e=>report(e.reason));
document.addEventListener('beforeinput',e=>{
  if(e.target.closest('.paper')&&!canWrite()){e.preventDefault();rollover()}
});
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()});
document.addEventListener('auxclick',e=>e.preventDefault());
