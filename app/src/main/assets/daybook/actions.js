async function action(e){
if(e.target.closest('.paper'))return;let b=e.target.closest('[data-a]');if(!b||b.disabled)return;
await initialized;
if(today!==date()){await rollover();return} if(!b.isConnected)return;let {a,i=''}=b.dataset,[k,v]=i.split(','),h=S.habits.find(h=>h.id==i);
if(!['close','menu','cmd'].includes(a))await flush();switch(a){
case 'close':return dlg.close();
case 'menu':return document.body.classList.toggle('open');
case 'go':if(i==='week')await Promise.all([historyDays(),reportReady]);if(i==='letters')S.letters=await rpc('letters');return go(i);
case 'calendarView':return calendarOptions();
case 'setView':dlg.close();if(i!=='Default')await historyDays();calendarMode=i;return render();
case 'showPhoto':return fullPhoto(i);
case 'pickPhoto':return pickPhoto();
case 'bookDetails':return bookDetails(+i);
case 'newTitle':return titleForm();
case 'titleDetails':return titleForm(S.titles[+i]);
case 'newLetter':return newLetter();
case 'openLetter':return openLetter(i);
case 'sealLetter':return sealLetter();
case 'back':return back();
case 'today':return choose(today);
case 'jump':return form('Choose month',field('Month','m',month,'month',`max="${today.slice(0,7)}" required`),'Show dates',x=>{if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(x.m)||x.m>today.slice(0,7))throw Error('Choose a valid month.');month=x.m;render()});
case 'visit':return choose(i);
case 'habitDetails':return habitDetails(i);
case 'period':period=i;return render();
case 'step':anchor=movePeriod(anchor,+i);return render();
case 'current':anchor=today;return render();
case 'edith':return habitForm(h);


case 'mon':{let t=new Date(month+'-01');t.setUTCMonth(t.getUTCMonth()+ +i);month=t.toISOString().slice(0,7);return render()}
case 'choose':return choose(i);
case 'write':go('journal');return restoreRange();
case 'mood':return mood(+i);
case 'setMood':
  current();dlg.close();
  return change('mood',{slot:slots[k].toLowerCase(),mood:v===''?null:+v+1},day);
case 'water':return change('water',{number:+i+1,checked:!current().water[i]},day);
case 'tick':return logValue(i,current().hab[i]==='y'?'unknown':'yes');
case 'status':dlg.close();return logValue(k,({s:'skip',p:'paused',y:'yes',n:'no'})[v]||'unknown');
case 'log':return logHabit(h);
case 'info':await historyDays(add(today,-27));return info(h);
case 'newh':return habitForm();
case 'delh':return confirmDelete('this habit from your routine',()=>change('habit.delete',{id:i}));
case 'waterSettings':return form('Water',field('Bottles per day','count',prefs.water.count,'number','min="1" max="12" step="1" required')+field('Bottle size (ml)','ml',prefs.water.ml,'number','min="50" max="5000" step="1" required')+field('Minimum bottles','min',prefs.water.min,'number','min="1" max="12" step="1" required')+'<small>Applies from today. Earlier days keep their own goal.</small>','Save',async x=>{
  prefs.water=await rpc('water.save',{count:+x.count,ml:+x.ml,min:+x.min});await loadDay(today);render();
});
case 'themeSettings':return modal('Theme','<div class="stack">'+THEMES.map(t=>btn('setTheme',esc(t.name),t.id,t.id===prefs.theme?'soft':'btn','',`aria-pressed="${t.id===prefs.theme}"`)).join('')+'</div>');
case 'setTheme':prefs.theme=await rpc('theme.save',{theme:i});applyTheme(i);dlg.close();return render();
case 'filters':return filterForm();
case 'rename':return form('Greeting',field('Name','name',S.name,'text','maxlength="16"'),'Save',async x=>{
  S.name=await rpc('rename',{name:x.name});render();
});
case 'quote':return form('Quote of the day','<textarea name="q" autofocus rows="4" placeholder="A line to remember…" required>'+esc(current().quote)+'</textarea>','Save quote',x=>{
  must(x.q);return change('quote',{text:x.q},day);
});
case 'exp':{
  const old=current().exp[i]||[];
  return form(i===''?'Add expense':'Edit expense',field('Note','n',old[0],'text','required autofocus')+field('Amount (₹)','m',old[1],'number','min="0.01" step="0.01" required'),'Save expense',x=>{
    must(x.n&&+x.m>0);return change(i===''?'expense':'expense.edit',{index:+i,text:x.n,amount:x.m},day);
  });
}
case 'removeExp':return confirmDelete('expense',()=>change('expense.delete',{index:+i},day));
case 'newItem':return itemForm();
case 'editWish':return itemForm(i);
case 'wishDetails':return wishDetails(+i);
case 'done':{
  const name=S.bucket[i].n,checked=!S.bucket[i].done;
  b.disabled=true;
  try{await change('bucket.check',{id:name,checked})}finally{b.disabled=false}
  const at=S.bucket.findIndex(k=>k.n===name);
  if(dlg.open&&b.isConnected&&at>=0)wishDetails(at,checked);
  return;
}
case 'delItem':{
  const book=view==='books';
  return confirmDelete(book?'book':'wish',()=>book?change('book.delete',{id:S.books[i].id}):change('bucket.delete',{id:S.bucket[i].n}));
}
case 'turnPage':return turnPage(+i);
case 'removePage':return confirmDelete('page '+(+i+1),async()=>{
  const pages=current().pages;
  pages.splice(+i,1);
  page=Math.max(0,Math.min(+i,pages.length-1));
  render();queueSave();await flush();
});
case 'newpage':return newPage();
case 'cmd':return command(i,i==='formatBlock'?'blockquote':null);
case 'table':return command('insertHTML','<table>'+('<tr>'+'<td><br></td>'.repeat(3)+'</tr>').repeat(3)+'</table><br>');
case 'link':return form('Insert link',field('Link text','text',range?.toString()||'','text','required')+field('Web address','url','https://','url','required'),'Insert',x=>{
  if(!/^https?:\/\//i.test(x.url))throw Error('Enter a web address.');
  dlg.close();command('insertHTML','<a href="'+esc(x.url)+'">'+esc(x.text)+'</a>');
});
case 'attach':return attach();
case 'med':return med(i);
case 'moveText':return moveText();
case 'backup':if(await rpc('backup',{day:today}))toast('Backup saved');return;
case 'restore':return modal('Restore backup?', '<p>Restore today’s entry and habits from a Daybook backup? Earlier days will stay locked. Books and wishes will stay as they are.</p><div class="bar sub">'+btn('close','Cancel','','btn')+btn('restoreNow','Choose backup','','primary')+'</div>');
case 'restoreNow':{
  dlg.close();
  if(await rpc('restore',{day:today})){await loadDay(today);render();toast('Today restored')}
  return;
}
}}
document.addEventListener('click',e=>action(e).catch(report));
document.addEventListener('change',e=>{
  const el=e.target, {tool,page:i,book}=el.dataset, x=el.value;
  if(el.id==='pagePicker'){
    flush().then(()=>{if(el.isConnected)turnPage(+x)}).catch(err=>{el.value=page;report(err)});
    return;
  }
  if(canWrite()&&tool&&x!==''){
    if(tool==='lh'||tool==='ls'){
      const p=current().pages[page]??={h:''};
      p[tool]=+x;editor().style[tool==='lh'?'lineHeight':'letterSpacing']=x+(tool==='ls'?'px':'');keep();
    }else command(tool,x);
    syncTools();
  }
});
function habitForm(old){
  const kinds=['Every day','Every N days','N times per week','N times per month','N times in M days'];
  const freq=['daily','every','week','month','period'];
  const submit=old?'Save changes':'Add habit';
  form(old?'Edit habit':'New habit',
    field('Habit name','n',old?.n,'text','required autofocus')+
    sel('Tracking','type',['Yes or no','Measurable','Duration','Time of day'],old?.tracking==='duration'?'Duration':old?.tracking==='time'?'Time of day':old?.type==='num'?'Measurable':'Yes or no')+
    field('Question (optional)','q',old?.q)+field('Goal','goal',old?.goal)+
    '<div id="measure" hidden class="stack">'+sel('Goal','mode',['At least','At most'],old?.mode)+
    '<div class="row">'+field('Target','target',old?.target,'number','min="0" step="any"')+field('Unit','unit',old?.unit)+field('Target time','clock',clockText(old?.target??420),'time')+'</div></div>'+
    sel('Frequency','freq',kinds,kinds[freq.indexOf(old?.raw.frequency)])+
    '<div class="row" id="freq">'+field('N','N',old?.raw.times||old?.raw.days||3,'number','min="1" required')+
    field('M','M',old?.raw.days||7,'number','min="1" required')+'</div><div class="row">'+
    field('Notes','notes',old?.notes)+field('Colour','c',old?.c||'#cddfae','color')+'</div>',
    submit,x=>{
      const measure=f.type.value!=='Yes or no';
      const tracking=({'Duration':'duration','Time of day':'time'})[f.type.value]||'';
      const frequency=freq[kinds.indexOf(x.freq)];
      const habit={name:x.n,question:x.q,goal:x.goal||'',notes:x.notes,color:x.c,
        kind:measure?'measure':'yesNo',tracking,unit:tracking?'minutes':x.unit||'',target:tracking==='time'?clockMinutes(x.clock):measure?+x.target:null,direction:f.mode.selectedIndex===1?'most':'least',
        frequency,days:frequency==='every'?+x.N:+x.M||0,times:frequency==='every'?0:+x.N||0};
      return change(old?'habit.edit':'habit.add',{id:old?.id,habit});
    });
  const f=dlg.querySelector('form').elements;
  if(old&&peek(today).hab[old.id]!=null)f.type.disabled=true;
  function sync(){
    const num=f.type.value!=='Yes or no',clock=f.type.value==='Time of day',duration=f.type.value==='Duration';
    $('#measure').hidden=!num;f.goal.parentElement.hidden=num;
    for(const [el,on] of [[f.clock,clock],[f.target,num&&!clock],[f.unit,num&&!clock&&!duration]]){
      el.required=on;el.disabled=!on;el.parentElement.hidden=!on;
    }
    f.target.parentElement.firstChild.textContent=duration?'Target in minutes':'Target';
    f.mode.options[0].textContent=clock?'At or after':'At least';
    f.mode.options[1].textContent=clock?'By':'At most';
    $('#freq').hidden=!f.freq.value.includes('N');f.M.parentElement.hidden=!f.freq.value.includes('M');
    f.N.disabled=$('#freq').hidden;f.M.disabled=f.M.parentElement.hidden;
  }
  f.type.onchange=()=>{f.mode.selectedIndex=f.type.value==='Time of day'?1:0;sync()};
  f.freq.onchange=sync;sync();
}
function itemForm(i=''){
  const book=view==='books',k=S.bucket[i]||{};
  let picture;
  form(book?'Add book':i===''?'Add wish':'Edit wish',
    field(book?'Book title':'Wish','n',book?'':k.n,'text','required autofocus')+
    (book?field('Author','a','','text','required')+'<div class="row">'+field('Year','y','','number','required min="1" max="9999"')+field('Genre','g','','text','required')+'</div>'+field('Total pages','t','','number','min="1" required')+field('Caption','caption'):field('Caption','c',k.c))+
    '<label>Picture (optional)<button type="button" class="btn" id="picture">Choose file</button></label>','Save',x=>{
      must(x.n);
      if(book){Object.assign(find.books,{q:'',status:'All',genre:'All'});return change('book.add',{name:x.n,author:x.a,year:+x.y,genre:x.g,pages:+x.t,caption:x.caption,picture})}
      return change('bucket.save',{id:k.n||'',name:x.n,caption:x.c,picture});
    });
  $('#picture').onclick=async()=>{
    const result=await rpc('picture');
    if(result){picture=result.key;$('#picture').textContent=result.name}
  };
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')document.body.classList.remove('open');
  if(dlg.open||!canWrite()||!(e.ctrlKey||e.metaKey))return;
  if(!e.altKey&&!e.shiftKey&&e.target===editor()){
    const style={b:'bold',i:'italic',u:'underline'}[e.key.toLowerCase()];
    if(style){e.preventDefault();if(!e.repeat)command(style);return}
  }
  if(e.key==='s'){e.preventDefault();flush().then(()=>toast('Saved',1200)).catch(report)}
  if(e.key==='Enter'){e.preventDefault();action({target:$('[data-a="newpage"]')}).catch(report)}
});
const initialized=init();
initialized.catch(e=>toast(e.message,0));
