'use strict';
Object.assign(paths,{
  film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4M7 12h10',
  mail:'M2 5h20v14H2zM2 6l10 8L22 6M2 19l7-7m6 0 7 7',
  filter:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M7 4h4v4H7zM14 10h4v4h-4zM8 16h4v4H8z'
});
let calendarMode='Default',activeLetter=null;
const modes=['Default','Mood','Daily picture','Expenses','Water'];
function calendarOptions(){
  modal('Calendar view','<div class="stack">'+modes.map((m,i)=>btn('setView',
    icon(['cal','heart','photo','wallet','drop'][i],19)+m,m,m===calendarMode?'soft':'btn')).join('')+'</div>');
}
function dateTile(d,n){
  const x=peek(d),current=d===today,photo=calendarMode==='Daily picture'&&x.picture;
  let extra='';
  if(d<=today){
    if(calendarMode==='Mood')extra='<span class="moodStrip">'+x.mood.map((m,i)=>
      '<span title="'+slots[i]+' · '+(m===null?'Unlogged':MOODS[m])+'">'+(m===null?'·':faces[m])+'</span>').join('')+'</span>';
    if(calendarMode==='Expenses')extra='<span class="cost">'+money(sum(d))+'</span>';
    if(calendarMode==='Water'){const n=water(d);extra='<span class="amountWater">'+(n>4?bottle(true)+'×'+n:bottle(true).repeat(n)||'—')+'</span>';}
    if(photo)extra='<img loading="lazy" src="'+photo+'" alt="">';
  }
  return btn(photo?'showPhoto':'choose','<span>'+n+'</span>'+extra,d,
    'dateCell '+(current?'current ':'')+(photo?'photoTile':''),nice(d),
    d>today?'disabled':current?'aria-current="date"':'');
}
function dailyPicture(){
  const img=peek(day).picture;
  const controls=activeDay()?btn('pickPhoto',icon('photo',18)+(img?' Replace':' Add photo'),'','soft'):'';
  return '<section class="card dailyPhoto">'+head('photo','Daily picture','#ffc98e',controls)+
    (img?btn('showPhoto','<img src="'+img+'" alt="Daily picture">',day,'dayImage','View full photo'):
    '<div class="noPhoto">'+icon('photo',30)+'<span>No photo for this day</span></div>')+'</section>';
}
async function pickPhoto(){
  const target=day;
  current();
  const picture=await rpc('picture');
  if(picture)await change('photo',{picture:picture.key},target);
}
function fullPhoto(d){
  modal(nice(d),'<img class="fullPhoto" src="'+peek(d).picture+'" alt="Daily picture">'+
    '<div class="bar sub">'+btn('choose','Open day',d,'soft')+'</div>');
}
function hero(kind,title,subtitle,actions){
  return '<header class="illustration '+kind+'"><div><h1>'+title+'</h1><p>'+subtitle+'</p><div>'+actions+'</div></div></header>';
}
function pills(a,items,selected){
  return '<div class="row wrap filterRow">'+items.map(label=>btn(a,label,label,label===selected?'soft':'btn','','aria-pressed="'+(selected===label)+'"')).join('')+'</div>';
}
const meter=p=>'<div class="track"><div style="width:'+Math.min(100,Math.max(0,p))+'%"></div></div>';
const longText=(label,key,text='',rows=3)=>'<label>'+label+'<textarea name="'+key+'" rows="'+rows+'">'+esc(text)+'</textarea></label>';
function cover(b){
  return b.img?'<img src="'+b.img+'" alt="">':'<span class="cloth">'+icon('journal',36)+'<strong>'+esc(b.n)+'</strong><small>'+esc(b.a)+'</small></span>';
}
const find={
  books:{q:'',status:'All',genre:'All',sort:'Date added',order:'Descending'},
  entertainment:{q:'',category:'All',status:'All',sort:'Last activity',order:'Descending'}
};
const text=(...a)=>a.join(' ').toLocaleLowerCase();
const byText=(a,b)=>String(a).localeCompare(String(b),undefined,{sensitivity:'base',numeric:true});
const bookSorts={'Date added':(a,b)=>a.added-b.added,'Title':(a,b)=>byText(a.n,b.n),'Author':(a,b)=>byText(a.a,b.a),'Year':(a,b)=>a.y-b.y,'Pages':(a,b)=>a.t-b.t,'Progress':(a,b)=>a.pg/a.t-b.pg/b.t};
// Titles are stored in the order they were added, so the index is the date added.
const titleSorts={'Last activity':(a,b)=>byText(a.lastActivity,b.lastActivity)||a.at-b.at,'Date added':(a,b)=>a.at-b.at,'Title':(a,b)=>byText(a.name,b.name),'Progress':(a,b)=>progress(a)-progress(b)};
function matches(list,state,haystack,sorts){
  const words=text(state.q).split(/\s+/).filter(Boolean),sign=state.order==='Ascending'?1:-1;
  return list.filter(x=>words.every(w=>haystack(x).includes(w))).sort((a,b)=>sign*sorts[state.sort](a,b)||a.at-b.at);
}
function bookResults(){
  const s=find.books;
  const list=matches(S.books.map((b,at)=>({...b,at})).filter(b=>
    (s.status==='All'||(s.status==='Not started'?b.pg===0:b.s===s.status))&&(s.genre==='All'||b.g===s.genre)),
    s,b=>text(b.n,b.a,b.g,b.y,b.caption,b.review),bookSorts);
  const cards=list.map(b=>btn('bookDetails',
    '<div class="ledge"><div class="boundBook">'+cover(b)+'</div></div><strong>'+esc(b.n)+'</strong><small>'+esc(b.a)+'</small>'+
    meter(b.pg/b.t*100)+'<small>'+b.pg+' / '+b.t+' pages</small>',b.at,'bookTile',b.n)).join('');
  return resultCount(list.length,S.books.length)+(cards?'<div class="shelves">'+cards+'</div>':'<div class="card empty">'+art(4)+(S.books.length?'No books match.':'No books yet.')+'</div>');
}
const resultCount=(n,total)=>'<p class="resultCount" role="status"><small>Showing '+n+' of '+total+'</small></p>';
function finder(state,label){
  const active=['category','status','genre'].filter(k=>state[k]&&state[k]!=='All').map(k=>state[k]);
  return '<div class="finder"><input type="search" id="search" value="'+esc(state.q)+'" placeholder="'+label+'" aria-label="'+label+'" autocomplete="off">'+
    btn('filters',icon('filter',18)+' Filter','',active.length?'soft':'btn')+'</div><p class="findState"><small>'+
    esc([...active,'Sorted by '+state.sort.toLowerCase()+', '+state.order.toLowerCase()].join(' · '))+'</small></p>';
}
function bookshelf(){
  return hero('library','Books',S.books.length+' on your shelves',btn('newItem',icon('plus',17)+' Add book','','primary'))+
    finder(find.books,'Search books')+'<div id="results">'+bookResults()+'</div>';
}
function filterForm(){
  const books=view==='books',s=find[view],defaults=books?{status:'All',genre:'All',sort:'Date added',order:'Descending'}:{category:'All',status:'All',sort:'Last activity',order:'Descending'};
  const top=books?
    sel('Status','status',['All','Reading','Read','Not started'],s.status)+sel('Genre','genre',['All',...[...new Set(S.books.map(b=>b.g))].sort(byText)],s.genre):
    sel('Category','category',['All',...categories],s.category)+sel('Status','status',['All','Planned','Watching','Reading','Completed','On Hold','Dropped'],s.status);
  form('Filter and sort',top+sel('Sort by','sort',Object.keys(books?bookSorts:titleSorts),s.sort)+sel('Order','order',['Ascending','Descending'],s.order),
    'Apply',x=>{Object.assign(s,x);render()},btn('resetFilters','Reset','','ghost'));
  dlg.querySelector('[data-a=resetFilters]').onclick=()=>{Object.assign(s,defaults);dlg.close();render()};
}
document.addEventListener('input',e=>{
  if(e.target.id!=='search')return;
  find[view].q=e.target.value;
  $('#results').innerHTML=view==='books'?bookResults():titleResults();
});
function bookDetails(index){
  const b=S.books[index],done=b.s==='Read';
  form(esc(b.n),'<div class="bookFocus"><div class="boundBook">'+cover(b)+'</div><div class="stack"><b>'+esc(b.a)+'</b><small>'+esc(b.g)+' · '+b.y+'</small>'+
    '<strong id="pageCount"></strong><div id="pageMeter"></div>'+field('Current page','pg',b.pg,'number','min="0" max="'+b.t+'" required')+
    '<label class="complete"><input type="checkbox" name="finished" '+(done?'checked':'')+'> Completed</label></div></div>'+
    '<p class="caption">'+esc(b.caption)+'</p>'+longText('My review','review',b.review,6),
    'Save changes',async x=>{
      const read=x.finished||+x.pg===b.t;
      await change('book.page',{id:b.id,page:read?b.t:+x.pg,status:read?'Read':'Reading',review:read?x.review:undefined});
    },ic('delItem','trash','Remove book',index,'round'));
  const f=dlg.querySelector('form').elements;
  function sync(){
    const p=Math.min(b.t,Math.max(+f.pg.value,0));
    f.finished.checked=p===b.t;
    f.review.parentElement.hidden=p!==b.t;
    $('.caption').hidden=p===b.t||!b.caption;
    $('#pageCount').textContent=p+' of '+b.t+' pages · '+Math.round(p/b.t*100)+'%';
    $('#pageMeter').innerHTML=meter(p/b.t*100);
  }
  f.pg.oninput=sync;
  f.finished.onchange=()=>{f.pg.value=f.finished.checked?b.t:Math.min(b.pg,b.t-1);sync()};
  sync();
}

const categories=['Movie','Series','Anime Series','Anime Movie','Manga','Manhwa','Donghua','Light Novel'];
const series=c=>['Series','Anime Series','Donghua'].includes(c);
const printed=c=>['Manga','Manhwa','Light Novel'].includes(c);
function progress(t){
  if(t.status==='Completed')return 100;
  if(series(t.category))return Math.round(100*t.currentEpisode/t.totalEpisodes);
  if(printed(t.category))return Math.round(100*t.currentChapter/t.totalChapters);
  return 0;
}
function titleResults(){
  const s=find.entertainment;
  const found=matches(S.titles.map((t,at)=>({...t,at})).filter(t=>
    (s.category==='All'||t.category===s.category)&&(s.status==='All'||t.status===s.status)),
    s,t=>text(t.name,t.category,t.synopsis,t.review||''),titleSorts);
  const list=found.map(t=>{
    const detail=series(t.category)?'S'+t.currentSeason+' · Ep '+t.currentEpisode+' / '+t.totalEpisodes:
      printed(t.category)?'Vol '+t.currentVolume+' · Ch '+t.currentChapter+' / '+t.totalChapters:'';
    return btn('titleDetails','<div class="poster"><img loading="lazy" src="'+mediaPath(t.poster)+'" alt=""><span>'+t.category+'</span>'+
      (detail?'<em>'+detail+'</em>':'')+'</div><strong>'+esc(t.name)+'</strong><div class="bar"><small>'+t.status+'</small>'+
      (detail?'<small>'+progress(t)+'%</small>':'')+'</div>'+(detail?meter(progress(t)):''),t.at,'posterCard',t.name);
  }).join('');
  return resultCount(found.length,S.titles.length)+(list?'<div class="posterGrid">'+list+'</div>':'<div class="card empty">'+icon('film',32)+'<p>'+(S.titles.length?'No titles match.':'No titles here yet.')+'</p></div>');
}
function gallery(){
  return hero('cinema','Entertainment',S.titles.length+' in your collection',btn('newTitle',icon('plus',17)+' Add title','','primary'))+
    finder(find.entertainment,'Search titles')+'<div id="results">'+titleResults()+'</div>';
}
function titleForm(t){
  const edit=!!t;
  let picture;
  const top=edit?'<div class="feature"><img src="'+mediaPath(t.poster)+'" alt=""><div><span class="badge">'+t.category+'</span><p>'+esc(t.synopsis)+'</p><small>Last activity · '+esc(t.lastActivity)+'</small></div></div>':
    field('Title','title','','text','required autofocus')+sel('Category','kind',categories,find.entertainment.category)+
    '<button type="button" class="btn" id="posterFile">Choose poster</button>'+longText('Synopsis','synopsis');
  form(edit?esc(t.name):'Add title',top+'<div id="tracking" class="stack"></div>'+longText('My review','review',t?.review,5),
    edit?'Save changes':'Add title',async x=>{
      const kind=t?.category||x.kind;
      if(!edit&&(!picture||!x.synopsis))throw Error('Add a poster and synopsis.');
      const data={id:t?._id,name:x.title,category:kind,picture,synopsis:x.synopsis,review:x.review,status:x.status};
      for(const input of dlg.querySelectorAll('#tracking input'))data[input.name]=+input.value;
      if(!edit)Object.assign(find.entertainment,{q:'',category:'All',status:'All'});
      await change(edit?'title.update':'title.add',data);
    });
  const f=dlg.querySelector('form').elements;
  function tracking(){
    const kind=t?.category||f.kind.value;
    const units=series(kind)?['Season','Episode']:printed(kind)?['Volume','Chapter']:[];
    let body=sel('Status','status',['Planned',printed(kind)?'Reading':'Watching','Completed','On Hold','Dropped'],t?.status);
    if(units.length){
      body+='<div class="progressInputs">';
      for(const u of units){
        const total='total'+u+'s',current='current'+u;
        body+=field('Total '+u.toLowerCase()+'s',total,t?.[total]??1,'number','min="1" required')+
          field('Current '+u.toLowerCase(),current,t?.[current]??0,'number','min="0" required');
      }
      if(series(kind))body+=field('Completed seasons','completedSeasons',t?.completedSeasons??0,'number','min="0" required');
      body+='</div><div id="titleProgress"></div>';
    }
    $('#tracking').innerHTML=body;
    function sync(){
      if(!units.length)return;
      const values={category:kind,status:f.status.value};
      for(const u of units){
        const total=f['total'+u+'s'],pos=f['current'+u];
        pos.max=total.value;
        if(f.status.value==='Completed')pos.value=total.value;
        values[total.name]=+total.value;values[pos.name]=+pos.value;
      }
      if(series(kind)){
        f.completedSeasons.max=f.totalSeasons.value;
        if(f.status.value==='Completed')f.completedSeasons.value=f.totalSeasons.value;
      }
      const pct=Math.min(100,progress(values)||0);
      $('#titleProgress').innerHTML='<small>'+pct+'% complete</small>'+meter(pct);
    }
    $('#tracking').oninput=sync;sync();
  }
  if(!edit){
    f.kind.onchange=tracking;
    $('#posterFile').onclick=async()=>{
      const result=await rpc('picture');
      if(result){picture=result.key;$('#posterFile').textContent=result.name}
    };
  }
  tracking();
}
function letterList(){
  const list=S.letters.map(l=>btn('openLetter',
    '<span class="stamp">'+icon(l.locked?'lock':'mail',24)+'</span><div class="grow"><h3>'+esc(l.title)+'</h3><small>Written '+shortDate(l.creationDate)+' '+l.creationDate.slice(0,4)+'</small></div>'+
    '<span class="badge">'+(!l.sealed?'Draft':l.locked?'Opens '+fmt(l.openingDate,{day:'numeric',month:'short',year:'numeric'}):'Ready to read')+'</span>',
    l._id,'card envelope',l.title,l.locked?'disabled':'')).join('');
  return hero('post','Letters to Myself','For a future day',btn('newLetter',icon('pen',17)+' Write a letter','','primary'))+
    '<div class="stack sub">'+(list||'<div class="card empty">No letters yet.</div>')+'</div>';
}
function newLetter(){
  form('Write a letter',field('Title','title','','text','required autofocus')+
    field('Opening date','openingDate',add(today,1),'date','required min="'+add(today,1)+'"'),'Start writing',async x=>{
      const id=await rpc('letter.create',{name:x.title,openingDate:x.openingDate});
      S.letters=await rpc('letters');await openLetter(id);
    });
}
async function openLetter(id){
  const l=await rpc('letter.read',{id});
  activeLetter={...l,pages:loadPages(l.html,l.media)};
  go('letter');
}
function letterHeading(){
  const l=activeLetter;
  return intro(esc(l.title),'Written '+nice(l.creationDate,true),
    '<div class="row wrap">'+btn('newpage',icon('plus',16)+' Add page','','soft')+
    (l.sealed?'':btn('sealLetter',icon('lock',16)+' Seal letter','','primary'))+'</div>');
}
function sealLetter(){
  const l=activeLetter;
  if(!written(l))throw Error('Write your letter before sealing it.');
  form('Seal letter','<p>You won’t be able to read or change this letter before the opening date.</p>'+
    field('Opening date','openingDate',l.openingDate>today?l.openingDate:add(today,1),'date','required min="'+add(today,1)+'"'),
    'Seal letter',async x=>{
      await flush();
      await rpc('letter.seal',{id:l._id,openingDate:x.openingDate});
      S.letters=S.letters.map(row=>row._id===l._id?
        {...row,sealed:true,locked:true,openingDate:x.openingDate}:row);
      back();
    });
}
