'use strict';
// Android replacement for the Windows host (main.dart) and the Go + MongoDB backend.
(()=>{
const listeners=[];
let push;
window.chrome=window.chrome||{};
window.chrome.webview={addEventListener:(_,f)=>listeners.push(f),postMessage:m=>push(JSON.parse(JSON.stringify(m)))};
const pending=new Map();let seq=0;
window.nativeDone=(id,error,value)=>{const p=pending.get(id);if(!p)return;pending.delete(id);error?p.no(Error(error)):p.ok(value)};
const host=(op,args={})=>new Promise((ok,no)=>{const id=++seq;pending.set(id,{ok,no});Native.run(id,op,JSON.stringify(args))});
const get=(k,d)=>{const s=Native.get(k);return s==null?d:JSON.parse(s)};
const put=(k,v)=>{const e=Native.put(k,JSON.stringify(v));if(e)throw Error(e)};
const dayKeys=()=>JSON.parse(Native.keys()).filter(k=>k.startsWith('day-')).map(k=>k.slice(4)).sort();

const SLOTS=['morning','afternoon','evening','night'],STARTS=[5,10,15,18],WATER=['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const MONEY=/^[0-9]{1,12}([.][0-9]{1,2})?$/,MEDIA=/^[0-9]{8}-[0-9]{6}-[a-f0-9]{24}[.](jpg|png|gif|webp|mp4|webm|mov)$/;
const ist=()=>new Date(Date.now()+19800000).toISOString();
const plus=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!isNaN(Date.parse(s))&&plus(s,0)===s;
const filled=(...a)=>a.every(s=>typeof s==='string'&&s.trim()!=='');
const newId=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');
const need=(ok,msg='Check the required fields and values')=>{if(!ok)throw Error(msg)};
const imageId=f=>MEDIA.test(f||'')?f.split('.')[0].split('-')[2]:'';
const validName=s=>filled(s)&&s.length<=220&&!s.startsWith('system.')&&!/[$\0]/.test(s);
const byName=(a,b)=>a.name<b.name?-1:a.name>b.name?1:0;

const DEFAULT_WATER={count:4,ml:750,min:2};
const validWater=w=>!!w&&[w.count,w.ml,w.min].every(Number.isInteger)&&w.count>=1&&w.count<=WATER.length&&w.ml>=50&&w.ml<=5000&&w.min>=1&&w.min<=w.count;
const waterPrefs=()=>get('water',DEFAULT_WATER);
const newWater=()=>({one:false,two:false,three:false,four:false,...waterPrefs()});
const blankDay=d=>({
  mood:{morning:null,afternoon:null,evening:null,night:null},water:newWater(),
  quote:{text:null},expense:{entries:[]},text:{html:''},media:{items:[]},picture:{file:null,date:d}});
function initialize(today){
  const days=dayKeys().filter(d=>d<=today);
  const create=d=>{if(!Native.get('day-'+d))put('day-'+d,{docs:blankDay(d),habits:null})};
  if(days.length)for(let d=plus(days.at(-1),1);d<today;d=plus(d,1))create(d);
  create(today);
  // Carry habit definitions forward from the last day that has them.
  const current=get('day-'+today);
  if(current.habits)return;
  const prev=dayKeys().filter(d=>d<today&&get('day-'+d).habits).at(-1);
  if(!prev){current.habits=[];put('day-'+today,current);return}
  const rows=get('day-'+prev).habits.map(r=>({...r,status:null,value:null}));
  for(let d=plus(prev,1);d<=today;d=plus(d,1)){
    const row=get('day-'+d,{docs:blankDay(d),habits:null});
    if(!row.habits){row.habits=rows;put('day-'+d,row)}
  }
}
const met=r=>r.status==='yes'||r.status==='measure'&&
  (r.habit.direction==='least'?r.value>=r.habit.target:r.habit.direction==='most'&&r.value<=r.habit.target);
function habitDay(day){
  const rows=(get('day-'+day)?.habits||[]).map(r=>({...r})),periods={};
  for(const r of rows){
    const h=r.habit,elapsed=Math.round((Date.parse(day)-Date.parse(r.start))/864e5);
    let since;
    if(h.frequency==='every'){r.due=elapsed%h.days===0;continue}
    else if(h.frequency==='week')since=plus(day,-((new Date(day).getUTCDay()+6)%7));
    else if(h.frequency==='month')since=day.slice(0,7)+'-01';
    else if(h.frequency==='period')since=plus(day,-(elapsed%h.days));
    else continue;
    periods[r._id]=since<r.start?r.start:since;r.completed=0;
  }
  const starts=Object.values(periods).sort();
  if(!starts.length)return rows;
  for(const d of dayKeys().filter(d=>d<=day&&d>=starts[0]))
    for(const log of get('day-'+d).habits||[]){
      const r=rows.find(x=>x._id===log._id);
      if(r&&periods[r._id]&&d>=periods[r._id]&&met(log))r.completed++;
    }
  return rows;
}
const read=(day,today,hour)=>({day,today,unlocked:SLOTS.filter((_,i)=>hour>=STARTS[i]),...(get('day-'+day)?.docs||{}),habits:habitDay(day)});

function validValue(h,v){
  if(typeof v!=='number'||!isFinite(v)||v<0)return false;
  if(!h.tracking)return true;
  if(h.unit!=='minutes')return false;
  return h.tracking==='duration'||h.tracking==='time'&&v<1440&&Number.isInteger(v);
}
function cleanHabit(x){
  need(x&&typeof x==='object');
  const h={};
  for(const k of ['name','question','kind','frequency','color','notes','goal','unit','direction','tracking'])h[k]=String(x[k]??'');
  h.times=Math.trunc(x.times||0);h.days=Math.trunc(x.days||0);h.target=x.target??null;
  need(filled(h.name)&&/^#[0-9a-fA-F]{6}$/.test(h.color));
  need({daily:true,every:h.days>=1,week:h.times>=1,month:h.times>=1,period:h.times>=1&&h.days>=1}[h.frequency]);
  need(h.days<=100000&&h.times<=100000);
  if(h.kind==='yesNo')need(!h.tracking);
  else need(h.kind==='measure'&&filled(h.unit)&&validValue(h,h.target)&&['least','most'].includes(h.direction));
  return h;
}
function content(q){
  need((q.html||'').length<=14<<20,'Journal text is too large');
  for(const m of q.media||[]){
    need(MEDIA.test(m.file)&&m.width>0&&m.height>0&&m.width<=50000&&m.height<=50000&&!(m.motion<0));
    need(Native.mediaExists(m.file),'missing media: '+m.file);
  }
}
const poster=async q=>q.staged?(await host('commit',{token:q.staged,imageOnly:true})).file:'';
function progress(q,category){
  const n=k=>Math.trunc(q[k]||0),done=q.status==='Completed';
  let p={},reading=false;
  if(['Anime Series','Series','Donghua'].includes(category)){
    const ts=n('totalSeasons'),te=n('totalEpisodes'),cs=n('currentSeason'),ce=n('currentEpisode'),fin=n('completedSeasons');
    need(ts>=1&&te>=1&&cs>=0&&cs<=ts&&ce>=0&&ce<=te&&fin>=0&&fin<=ts&&fin<=cs&&!(ce>0&&cs===0),'Check the season and episode counts against the totals');
    p={totalSeasons:ts,totalEpisodes:te,currentSeason:done?ts:cs,currentEpisode:done?te:ce,completedSeasons:done?ts:fin};
  }else if(['Manga','Manhwa','Light Novel'].includes(category)){
    reading=true;
    const tv=n('totalVolumes'),tc=n('totalChapters'),cv=n('currentVolume'),cc=n('currentChapter');
    need(tv>=1&&tc>=1&&cv>=0&&cv<=tv&&cc>=0&&cc<=tc&&!(cc>0&&cv===0),'Check the volume and chapter counts against the totals');
    p={totalVolumes:tv,totalChapters:tc,currentVolume:done?tv:cv,currentChapter:done?tc:cc};
  }else need(['Movie','Anime Movie'].includes(category));
  need(['Planned','Completed','On Hold','Dropped',reading?'Reading':'Watching'].includes(q.status));
  p.status=q.status;
  if(q.review!=null)p.review=q.review;
  return p;
}

async function call(q){
  const stamp=ist(),today=stamp.slice(0,10),hour=+stamp.slice(11,13);
  initialize(today);
  const day=q.day||today;
  need(isDate(day)&&day<=today);
  if(q.op==='day')return read(day,today,hour);
  need(day===today,'Past days are read only');
  const stillToday=()=>need(ist().slice(0,10)===today,'Past days are read only');
  const change=f=>{const r=get('day-'+today);f(r);put('day-'+today,r)};
  switch(q.op){
  case 'dates':return dayKeys();
  case 'greeting':return get('greeting','');
  case 'rename':need(typeof q.name==='string'&&q.name.length<=16,'Name too long');put('greeting',q.name);return q.name;
  case 'import':return host('commit',{token:q.staged,imageOnly:false});
  case 'journal':content(q);return change(r=>{r.docs.text={html:q.html||''};r.docs.media={items:q.media||[]}});
  case 'photo':{
    const file=await poster(q);need(file,'Select a supported image or video');stillToday();
    return change(r=>r.docs.picture={file,date:today,imageId:imageId(file),pictureId:newId(),createdAt:stamp.slice(0,19)+'+05:30'});
  }
  case 'mood':
    need(q.mood==null||Number.isInteger(q.mood)&&q.mood>=1&&q.mood<=15);
    need(SLOTS.filter((_,i)=>hour>=STARTS[i]).includes(q.slot),'Mood cycle is locked');
    return change(r=>r.docs.mood[q.slot]=q.mood??null);
  case 'prefs':return {water:waterPrefs(),theme:get('theme','cipla-cat')};
  case 'theme.save':need(/^[a-z0-9-]+$/.test(q.theme));put('theme',q.theme);return q.theme;
  case 'water.save':{
    const w={count:q.count,ml:q.ml,min:q.min};
    need(validWater(w),'Use 1–12 bottles, 50–5000 ml, and a minimum no higher than the bottle count');
    put('water',w);change(r=>Object.assign(r.docs.water,w));return w;
  }
  case 'water':
    need(Number.isInteger(q.number)&&q.number>=1&&q.number<=(get('day-'+today).docs.water.count||4)&&typeof q.checked==='boolean');
    return change(r=>{r.docs.water[WATER[q.number-1]]=q.checked;r.docs.water.logged=true});
  case 'quote':need(filled(q.text),'A quote cannot be empty');return change(r=>r.docs.quote={text:q.text});
  case 'expense':case 'expense.edit':case 'expense.delete':return change(r=>{
    const e=r.docs.expense.entries;
    if(q.op!=='expense')need(Number.isInteger(q.index)&&q.index>=0&&q.index<e.length);
    if(q.op==='expense.delete')return void e.splice(q.index,1);
    need(MONEY.test(q.amount)&&+q.amount>0&&filled(q.text));
    const entry={note:q.text,amount:String(q.amount)};
    q.op==='expense'?e.push(entry):e[q.index]=entry;
  });
  case 'habit.add':{const habit=cleanHabit(q.habit);return change(r=>r.habits.push({_id:newId(),habit,start:today,status:null,value:null}))}
  case 'habit.delete':need(q.id);return change(r=>r.habits=r.habits.filter(h=>h._id!==q.id));
  case 'habit.edit':case 'habit.log':return change(r=>{
    const row=r.habits.find(h=>h._id===q.id);need(row,'Entry not found');
    if(q.op==='habit.edit'){
      const h=cleanHabit(q.habit);
      need(row.status==null||row.habit.kind===h.kind&&row.habit.tracking===h.tracking);
      return void(row.habit=h);
    }
    const s=q.status;
    if(s==='yes'||s==='no')need(row.habit.kind==='yesNo');
    else if(s==='measure')need(row.habit.kind==='measure'&&validValue(row.habit,q.value));
    else need(['skip','paused','unknown'].includes(s));
    row.status=s==='unknown'?null:s;row.value=s==='measure'?q.value:null;
  });
  case 'books':return get('books',[]);
  case 'book.add':{
    need(filled(q.name,q.author,q.genre)&&q.year>=1&&q.year<=9999&&q.pages>=1);
    const file=await poster(q),books=get('books',[]);
    books.push({id:newId(),name:q.name,author:q.author,genre:q.genre,year:q.year,pages:q.pages,page:0,caption:q.caption||'',review:'',poster:file,imageId:imageId(file),added:Date.now()});
    return put('books',books.sort(byName));
  }
  case 'book.delete':case 'book.page':{
    const books=get('books',[]),b=books.find(x=>x.id===q.id);need(b);
    if(q.op==='book.delete')return put('books',books.filter(x=>x!==b));
    need(Number.isInteger(q.page)&&q.page>=0&&[undefined,'','Reading','Read'].includes(q.status));
    need(q.page<=b.pages,'Page must be within the book');
    b.page=q.status==='Read'?b.pages:q.page;b.status=b.page===b.pages?'Read':'Reading';
    if(q.review!=null){need(b.status==='Read','Finish the book before writing a review');b.review=q.review}
    return put('books',books);
  }
  case 'bucket':return get('bucket',[]);
  case 'bucket.delete':case 'bucket.check':case 'bucket.save':{
    const list=get('bucket',[]),item=list.find(x=>x.name===q.id);
    if(q.op==='bucket.delete'){need(item);return put('bucket',list.filter(x=>x!==item))}
    if(q.op==='bucket.check'){need(item&&typeof q.checked==='boolean');item.status=q.checked;return put('bucket',list)}
    need(validName(q.name)&&(!q.id||item));
    need(q.id===q.name||!list.some(x=>x.name===q.name),'That name is already used');
    const image=await poster(q);
    if(item){item.name=q.name;item.caption=q.caption||'';if(image)item.image=image}
    else list.push({name:q.name,caption:q.caption||'',image,status:false});
    return put('bucket',list.sort(byName));
  }
  case 'entertainment':return get('titles',[]);
  case 'title.add':case 'title.update':{
    const titles=get('titles',[]),create=q.op==='title.add',old=titles.find(t=>t._id===q.id);
    need(create||old,'Entry not found');
    const category=create?q.category:old.category,p=progress(q,category);
    p.lastActivity=today;
    if(!create){Object.assign(old,p);return put('titles',titles)}
    need(filled(q.name,q.synopsis));
    need(!titles.some(t=>t.category===category&&t.name===q.name),'This title already exists. Update its progress instead.');
    need(q.staged,'Choose a poster');
    const file=await poster(q),id=newId();
    titles.push({review:'',...p,_id:id,name:q.name,category,synopsis:q.synopsis,poster:file,imageId:imageId(file)});
    put('titles',titles);return id;
  }
  case 'letters':return get('letters',[]).map(({html,media,...l})=>({...l,locked:l.sealed&&l.openingDate>today}))
    .sort((a,b)=>a.createdAt<b.createdAt?1:-1);
  case 'letter.create':{
    need(filled(q.name));need(isDate(q.openingDate)&&q.openingDate>today,'Choose a future opening date');
    const letters=get('letters',[]),id=newId();
    letters.push({_id:id,title:q.name,creationDate:today,openingDate:q.openingDate,createdAt:stamp,updatedAt:stamp,sealed:false,html:'',media:[]});
    put('letters',letters);return id;
  }
  case 'letter.read':case 'letter.save':case 'letter.seal':{
    const letters=get('letters',[]),l=letters.find(x=>x._id===q.id),locked='This letter is sealed or unavailable';
    need(l,locked);
    if(q.op==='letter.seal'){
      need(isDate(q.openingDate)&&q.openingDate>today,'Choose a future opening date');
      need(!l.sealed&&l.html!=='',locked);
      l.sealed=true;l.openingDate=q.openingDate;
    }else{
      need(!l.sealed||l.openingDate<=today,locked);
      if(q.op==='letter.read')return l;
      content(q);l.html=q.html||'';l.media=q.media||[];
    }
    l.updatedAt=stamp;return put('letters',letters);
  }
  case 'backup':return backup(today,hour);
  case 'restore':return restore(today,hour,stillToday);
  }
  need(false);
}

// Same ZIP layout as the Windows app.
async function backup(today,hour){
  const entries={},exclude=[];
  for(const d of dayKeys())entries['days/'+d+'.json']=JSON.stringify(read(d,today,hour));
  const letters=get('letters',[]).map(l=>{
    if(!l.sealed||l.openingDate<=today)return l;
    for(const m of l.media||[])exclude.push(m.file,m.file.replace(/\.\w+$/,'.mp4'));
    const {html,media,...meta}=l;return meta;
  });
  Object.assign(entries,{'books.json':JSON.stringify(get('books',[])),'entertainment.json':JSON.stringify(get('titles',[])),
    'letters.json':JSON.stringify(letters),'bucket.json':JSON.stringify(get('bucket',[]))});
  return host('backup',{name:'Daybook-'+today+'.zip',entries,exclude});
}
async function restore(today,hour,stillToday){
  const text=await host('restoreOpen',{entry:'days/'+today+'.json'});
  if(text===false)return false;
  const d=JSON.parse(text);need(d&&d.day===today);
  const moods={},water={};
  SLOTS.forEach((s,i)=>{const v=d.mood?.[s]??null;need(v===null||Number.isInteger(v)&&v>=1&&v<=15&&hour>=STARTS[i]);if(hour>=STARTS[i])moods[s]=v});
  for(const [i,s] of WATER.entries()){
    const v=d.water?.[s]??(i<4?null:false);need(typeof v==='boolean');water[s]=v;
  }
  const goal={count:d.water.count??4,ml:d.water.ml??750,min:d.water.min??2};
  need(validWater(goal));Object.assign(water,goal);
  water.logged=!!d.water.logged;
  const entries=(d.expense?.entries||[]).map(e=>{need(MONEY.test(e.amount)&&+e.amount>0&&filled(e.note));return {note:e.note,amount:String(e.amount)}});
  const habits=(d.habits||[]).map(r=>{
    need(/^[a-f0-9]{24}$/.test(r._id)&&isDate(r.start)&&r.start<=today);
    const h=cleanHabit(r.habit),s=r.status??null;
    if(s==='yes'||s==='no')need(h.kind==='yesNo');
    else if(s==='measure')need(h.kind==='measure'&&validValue(h,r.value));
    else need(s===null||s==='skip'||s==='paused');
    return {_id:r._id,habit:h,start:r.start,status:s,value:r.value??null};
  });
  const items=d.media?.items||[],files=[],picture=d.picture?.file;
  if(picture){need(MEDIA.test(picture)&&/\.(jpg|png|gif|webp)$/.test(picture));files.push(picture)}
  for(const m of items){need(MEDIA.test(m.file));files.push(m.file);if(m.motion>0)files.push(m.file.replace(/\.\w+$/,'.mp4'))}
  await host('restoreMedia',{files});
  stillToday();
  const q={html:d.text?.html||'',media:items};content(q);
  const r=get('day-'+today);
  Object.assign(r.docs,{water,expense:{entries},text:{html:q.html},media:{items}});
  Object.assign(r.docs.mood,moods);
  if(filled(d.quote?.text))r.docs.quote={text:d.quote.text};
  if(picture)r.docs.picture={file:picture,date:today,imageId:imageId(picture),pictureId:d.picture.pictureId||d.picture.pictureid||newId(),createdAt:d.picture.createdAt||''};
  r.habits=habits;put('day-'+today,r);
  return true;
}

let queue=Promise.resolve(),picked=null,pickKey=0;
const run=q=>{const job=queue.then(()=>call(q));queue=job.catch(()=>{});return job};
async function dispatch(op,args){
  delete args.staged;
  // Pickers run outside the queue so autosave is never blocked by them.
  if(op==='picture'){
    const p=await host('pick',{imageOnly:true});
    if(!p)return null;
    picked=p;return {key:++pickKey,name:p.name};
  }
  if(args.picture!=null){need(picked&&args.picture===pickKey,'Please choose the picture again.');args.staged=picked.token}
  if(op==='import'){
    const p=args.data!=null?await host('stage',{data:args.data}):await host('pick',{imageOnly:false});
    if(!p)return null;
    args.staged=p.token;delete args.data;
  }
  return run({...args,op});
}
push=async({id,op,fields})=>{
  const data={id};
  try{data.value=await dispatch(op,fields)}catch(e){data.error=e.message||String(e)}
  listeners.forEach(f=>f({data}));
};
})();
