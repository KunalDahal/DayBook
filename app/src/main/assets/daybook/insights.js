'use strict';
const palette=['#719268','#e29767','#6c9fb6','#ba7e94','#e3b348','#8b82ba','#50a08d','#c16c58','#98a94f','#a08265','#5d78a6','#de96bd','#8a935f','#8bc3ba','#a19f99'];
const reportNumber=n=>n==null?'—':n.toLocaleString('en-IN',{maximumFractionDigits:1});
const percent=n=>n==null?'—':reportNumber(n)+'%';
const rupees=n=>n==null?'—':money(n);
const daysOfWeek=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const noChart=(label='No records in this period')=>'<div class="noChart">'+label+'</div>';
const plotCard=(title,body,note='')=>`<section class="card plotCard"><h3>${title}</h3>${note?'<small>'+note+'</small>':''}${body}</section>`;
const pair=(a,b)=>'<div class="plotPair">'+a+b+'</div>';
const statLine=items=>'<dl class="statLine">'+items.map(([k,v])=>`<div><dt>${k}</dt><dd>${v??'—'}</dd></div>`).join('')+'</dl>';
const reportFolded=new Set();
document.addEventListener('toggle',e=>{
 const id=e.target.dataset?.report;
 if(id)e.target.open?reportFolded.delete(id):reportFolded.add(id);
},true);
function reportSection(id,glyph,title,color,body){
 return `<details class="reportGroup" data-report="${id}" ${reportFolded.has(id)?'':'open'}>
 <summary><span style="background:${color}">${icon(glyph,22)}</span><h2>${title}</h2>${icon('right',19)}</summary>
 <div class="reportContent">${body}</div></details>`;
}
function rangeName(dates){
 const [a,b]=dates;
 return a===b?nice(a,true):shortDate(a)+(a.slice(0,4)!==b.slice(0,4)?' '+a.slice(0,4):'')+' – '+shortDate(b)+' '+b.slice(0,4);
}
function biggest(rows,key,low=false){
 return rows.filter(r=>r[key]!=null).sort((a,b)=>low?a[key]-b[key]:b[key]-a[key])[0];
}
function peak(rows,key,format,low=false){
 const r=biggest(rows,key,low);
 return r?shortDate(r.d)+' · '+format(r[key]):'—';
}
function difference(n,p,format=reportNumber,unit=''){
 if(n==null||p==null)return 'No comparison';
 const delta=Math.round((n-p)*100)/100;
 return !delta?'No change':(delta>0?'↑ ':'↓ ')+format(Math.abs(delta))+unit;
}
function topMoods(rows){
 if(!rows.length)return '—';
 const tied=rows.filter(m=>m.n===rows[0].n);
 return tied.length>2?tied.length+' tied':tied.map(m=>faces[m.mood]+' '+MOODS[m.mood]).join(' / ');
}
function glance({current:s,previous:p,prev,until}){
 const entries=[
 ['Most frequent mood',topMoods(s.moods),s.logs+' check-ins','Previously '+topMoods(p.moods),'#fcead7'],
 ['Habit completion',percent(completion(s.habits)),s.habits.done+' of '+s.habits.scheduled+' scheduled',difference(completion(s.habits),completion(p.habits),reportNumber,' pts'),'#e4eecf'],
 ['Average water',reportNumber(s.avgWater),'Bottles per logged day',difference(s.avgWater,p.avgWater,reportNumber,' bottles'),'#e2f1f5'],
 ['Journal entries',s.entries||'—','Days with an entry',difference(s.entries||null,p.entries||null,reportNumber,' days'),'#f0e8f7'],
 ['Total expenses',rupees(s.spent),s.expenseDays+' days with expenses',difference(s.spent,p.spent,money),'#fae4db'],
 ['Picture days',s.pictures||'—','Days with a photo',difference(s.pictures||null,p.pictures||null,reportNumber,' days'),'#f6edcc']
 ];
 return '<div class="metrics">'+entries.map(([title,value,unit,change,tint])=>`<div class="stat" style="background:${tint}"><b>${title}</b><h2>${value}</h2><small>${unit}</small><small>${change}</small></div>`).join('')+
 '</div><small>Compared with '+rangeName([prev,until])+'. A dash means there’s no log or no comparable value.</small>';
}
// Keep gaps in the date axis. Only actual records can produce a bar or a point.
// Charts are drawn at their real on-screen size, so text and shapes are never stretched.
function plot(labels,values,{bar=false,max,format=reportNumber,tint='#719268',guides=[],caption='',histogram=false,categories=false,whole=false,x='',y=''}={}){
 if(!values.some(v=>v!=null))return noChart();
 const unit=format===money?'money':format===percent?'percent':'number';
 const spec={labels,values:values.map(v=>v??null),bar,max,unit,tint,guides,histogram,categories,whole,y,caption:caption||'Recorded values'};
 return `<day-plot data-spec="${esc(JSON.stringify(spec))}"></day-plot>${x?'<div class="plotX">'+x+'</div>':''}`;
}
const shortMoney=n=>n>=1e7?'₹'+reportNumber(n/1e7)+'Cr':n>=1e5?'₹'+reportNumber(n/1e5)+'L':n>=1e3?'₹'+reportNumber(n/1e3)+'k':money(n);
// Round, evenly spaced steps for the vertical axis. Counts never get fractions.
function axisTicks(values,max,whole){
 const limit=max||Math.max(0,...values.filter(v=>v!=null))||1;
 const raw=limit/4,power=10**Math.floor(Math.log10(raw));
 let step=(whole?[1,2,5,10]:[1,2,2.5,5,10]).map(m=>m*power).find(s=>s>=raw*.999);
 if(whole)step=Math.max(1,step);
 const count=Math.ceil(limit/step-1e-9);
 return Array.from({length:count+1},(_,i)=>+(i*step).toFixed(6));
}
function drawPlot({labels,values,bar,max,unit,tint,guides,histogram,categories,whole,y:title,caption},width){
 const format={money,percent,number:reportNumber}[unit],short=unit==='money'?shortMoney:format;
 const textWidth=t=>String(t).length*6.8;
 const height=232,top=24,base=height-32,n=values.length;
 const ticks=axisTicks(values,max,whole),ceiling=ticks.at(-1);
 const left=Math.ceil(Math.max(...ticks.map(t=>textWidth(short(t)))))+(title?30:10);
 const longest=Math.max(...labels.map(textWidth));
 // Long ranges scroll sideways instead of squeezing bars or names together.
 const slot=categories?longest-1:bar?14:3;
 const w=Math.max(width-left,Math.ceil(n*slot)+16);
 const dx=(w-16)/n,px=i=>8+(i+.5)*dx,py=v=>base-(base-top)*v/ceiling;
 const text=(tx,ty,t,anchor='middle',extra='')=>`<text x="${tx}" y="${ty}" text-anchor="${anchor}" ${extra}>${esc(t)}</text>`;
 const gridline=(t,i)=>`<line x1="0" x2="${w}" y1="${py(t)}" y2="${py(t)}" class="${guides.includes(t)?'goal':i?'grid':'base'}"/>`;
 let marks=ticks.map(gridline).join('');
 const xLabel=(i,t)=>{
   const half=textWidth(t)/2,at=px(i);
   marks+=`<line x1="${at}" x2="${at}" y1="${base}" y2="${base+4}" class="base"/>`+
     (at<half?text(0,base+20,t,'start'):at+half>w?text(w,base+20,t,'end'):text(at,base+20,t));
 };
 if(!categories&&dx<10){
   // A season or a year: name the months instead of crowding it with dates.
   let month='',edge=-40;
   labels.forEach((label,i)=>{
     const name=label.split(' ')[1];
     if(name!==month&&px(i)-edge>=40){xLabel(i,name);edge=px(i)}
     month=name;
   });
 }else{
   const every=categories?1:Math.max(1,Math.ceil((longest+12)/dx));
   labels.forEach((label,i)=>{if((n-1-i)%every===0)xLabel(i,label)});
 }
 const bw=Math.max(2,histogram?Math.min(120,dx-6):Math.min(46,dx*.64));
 // Number every point only when the widest one fits, never just some of them.
 const numbered=values.every(v=>v==null||dx>=textWidth(short(v))+6);
 values.forEach((v,i)=>{
   if(v==null)return;
   const tip='<title>'+esc(labels[i])+' · '+format(v)+'</title>';
   if(bar){
     // A logged zero keeps a faint stub so it differs from a day with no log.
     const h=v?Math.max(3,base-py(v)):3,r=Math.min(6,bw/2,h);
     marks+=`<path d="M${px(i)-bw/2} ${base}v${r-h}q0 ${-r} ${r} ${-r}h${bw-2*r}q${r} 0 ${r} ${r}v${h-r}z" fill="${tint}" ${v?'':'opacity=".45"'}>${tip}</path>`;
   }else{
     if(i&&values[i-1]!=null)marks+=`<line x1="${px(i-1)}" y1="${py(values[i-1])}" x2="${px(i)}" y2="${py(v)}" stroke="${tint}" stroke-width="2.5"/>`;
     marks+=`<circle cx="${px(i)}" cy="${py(v)}" r="${Math.max(2.5,Math.min(4.5,dx*.4))}" fill="${tint}" stroke="white" stroke-width="${dx<8?0:1.5}">${tip}</circle>`;
   }
   if(numbered&&(v||!bar))marks+=text(px(i),py(v)-9,short(v),'middle','class="value"');
 });
 const axis=ticks.map(t=>text(left-8,py(t)+4,short(t),'end')).join('')+
   (title?text(0,0,title,'middle',`class="axisName" transform="translate(12 ${(top+base)/2}) rotate(-90)"`):'');
 return `<svg class="plotAxis" aria-hidden="true" width="${left}" height="${height}">${axis}</svg><div class="plotScroll"><svg role="img" aria-label="${esc(caption)}" width="${w}" height="${height}">${marks}</svg></div>`;
}
// Draws when first shown (folded sections, dialogs) and again when the width changes.
customElements.define('day-plot',class extends HTMLElement{
 connectedCallback(){
   this.observer=new ResizeObserver(()=>{
     const width=Math.floor(this.clientWidth);
     if(!width||width===this.drawn)return;
     this.drawn=width;
     const spec=JSON.parse(this.dataset.spec);
     this.innerHTML=drawPlot(spec,width);
     // Long date ranges open on the newest dates.
     if(!spec.categories)this.lastChild.scrollLeft=this.lastChild.scrollWidth;
   });
   this.observer.observe(this);
 }
 disconnectedCallback(){this.observer.disconnect()}
});
function ring(items,center,unit){
 const total=items.reduce((n,i)=>n+i.n,0);
 if(!total)return noChart();
 let angle=0;
 const stops=items.map((item,i)=>{
   const start=angle;angle+=100*item.n/total;
   return (item.color||palette[i%palette.length])+' '+start+'% '+angle+'%';
 });
 return `<div class="ringRow"><div class="ringPlot" style="background:conic-gradient(${stops.join(',')})"><div><strong>${center}</strong><small>${unit}</small></div></div>
 <div class="ringList">${items.map((item,i)=>`<div><i style="background:${item.color||palette[i%palette.length]}"></i><span>${esc(item.label)}<small>${item.note||''}</small></span><b>${percent(item.n*100/total)}</b></div>`).join('')}</div></div>`;
}
function heatmap(daily,kind){
 const habits=kind==='habit',months=new Map();
 for(const r of daily){
   const key=r.d.slice(0,7);
   if(!months.has(key))months.set(key,[]);
   months.get(key).push(r);
 }
 const monthCards=Array.from(months.values(),rows=>{
   const pad=(new Date(rows[0].d).getUTCDay()+6)%7;
   const squares=rows.map(r=>{
     const score=habits?r.completion:r.words==null?null:100;
     const shade=score==null?'':score===0?'none':score<50?'low':score<100?'some':'full';
     const note=score==null?'No log':habits?percent(score)+' complete':r.words+' words';
     return btn('visit',Number(r.d.slice(8)),r.d,shade,nice(r.d)+' · '+note);
   });
   return `<div class="miniMonth"><b>${fmt(rows[0].d,{month:'long'})}</b><div>${daysOfWeek.map(d=>'<small>'+d[0]+'</small>').join('')}${'<i></i>'.repeat(pad)}${squares.join('')}</div></div>`;
 });
 return '<div class="heatCalendar">'+monthCards.join('')+'</div><div class="mapKey"><span>Unlogged</span>'+
 (habits?'<span class="none">0%</span><span class="low">Under 50%</span><span class="some">50–99%</span>':'')+
 '<span class="full">'+(habits?'100%':'Entry')+'</span></div>';
}
function moodTrend(daily,mood=-1){
 const counts=daily.map(r=>!r.logs||mood<0?r.logs:peek(r.d).mood.filter(v=>v===mood).length);
 return plot(daily.map(r=>shortDate(r.d)),counts,{max:4,whole:true,x:'Date',y:'Check-ins',tint:palette[mood]||'#c18353',caption:'Number of check-ins per day'});
}
document.addEventListener('change',e=>{
 if(e.target.id==='moodFilter')$('#moodChart').innerHTML=moodTrend(reportData().daily,+e.target.value);
});
function moodReport({daily,current:s,bySlot}){
 const slotsData=slots.map((_,i)=>bySlot.filter(m=>m.slot===i));
 const frequent=slotsData.map(topMoods);
 const distribution=s.moods.map(m=>({label:faces[m.mood]+' '+MOODS[m.mood],n:m.n,color:palette[m.mood],note:m.n+' logged'}));
 const times=slotsData.map((group,i)=>{
   const count=group.reduce((sum,r)=>sum+r.n,0);
   return `<div class="slotStats"><div class="bar"><b>${slots[i]}</b><small>${count?frequent[i]+' · '+count:'No check-ins'}</small></div>
   <div>${group.map(r=>`<span style="width:${100*r.n/daily.length}%;background:${palette[r.mood]}" title="${MOODS[r.mood]} · ${r.n}"></span>`).join('')}</div></div>`;
 });
 const history=daily.map(r=>`<tr><th>${btn('visit',shortDate(r.d),r.d,'ghost')}</th>${peek(r.d).mood.map(m=>'<td>'+(m==null?'—':faces[m]+' '+MOODS[m])+'</td>').join('')}<td>${r.water??'—'}</td><td>${rupees(r.spent)}</td><td>${r.words==null?'—':r.words+' words'}</td></tr>`);
 const filter='<select id="moodFilter" aria-label="Mood to display"><option value="-1">All moods</option>'+
   MOODS.map((m,i)=>'<option value="'+i+'">'+faces[i]+' '+m+'</option>').join('')+'</select>';
 return pair(plotCard('Mood check-ins over time',filter+'<div id="moodChart">'+moodTrend(daily)+'</div>','How often you logged a mood, up to four times per day.'),
   plotCard('Mood distribution',ring(distribution,s.logs,'check-ins')))+
   pair(plotCard('Mood by time of day',times.join(''),'Each colour represents one mood. Empty space means no check-in.'),
    plotCard('Your most frequent moods',statLine([['Overall',topMoods(s.moods)],...slots.map((slot,i)=>[slot,frequent[i]])])))+
   historyTable('Daily history',['Day',...slots,'Bottles','Expenses','Journal'],history);
}
function historyTable(label,headers,rows){
 return `<details class="historyBlock"><summary>${label} ${icon('right',16)}</summary><div class="wide history"><table><thead><tr>${headers.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div></details>`;
}
function habitStatus(r){
 if(r.h.paused)return 'Paused';
 if(!r.eligible)return 'Off day';
 if(!r.due)return r.state==='unknown'?'Flexible day':'Extra · '+({done:'Done',miss:'Missed',skip:'Skipped'})[r.state];
 return {done:'Done',miss:'Missed',skip:'Skipped',unknown:'Unlogged'}[r.state];
}
function habitCounts(row){
 return statLine([['Completion',percent(completion(row))],['Scheduled',row.scheduled],['Completed',row.done],
 ['Missed',row.missed],['Skipped',row.skipped],['Unlogged',row.missing]]);
}
function habitButton(g,target=false){
 const h=g.h;
 const last=g.rows.filter(r=>r.eligible&&r.value!=null).at(-1);
 let score=completion(g),description=habitKind(h)+' · '+h.freq,result=g.scheduled?g.done+' of '+g.scheduled:'Not scheduled';
 if(target){
   score=targetProgress(last);
   description=last?shortDate(last.d)+' · '+habitGoal(last.h):habitGoal(h);
   result=last?habitValue(last.h,last.value):'No value logged';
   if(last&&last.h.tracking!=='time'&&last.h.mode!=='At most')result=last.value+' / '+last.target+' '+last.h.unit;
   if(last&&last.h.tracking==='time')score=null;
 }
 const status=target&&last&&last.h.tracking==='time'?(last.state==='done'?'Met':'Missed'):percent(score);
 return btn('habitDetails',`<span class="goalName"><strong>${esc(h.n)}</strong><small>${esc(description)}</small></span>
 <span class="goalBar"><span>${esc(result)}</span>${score==null?'':meter(score)}</span>
 <b>${status}</b>${icon('right',17)}`,g.id,'habitReportRow','View '+h.n);
}
function habitReport({current:s,daily,ds,weekly,groups}){
 const list=[...groups.values()],numeric=list.filter(g=>g.h.type==='num');
 const weeks=[...new Set(ds.map(d=>periodStart(d,'Weekly')))];
 const note='Completion is the share of scheduled goals you met. Off days and pauses don’t count. For flexible schedules, successes count first, up to the goal for that week, month or interval.';
 return habitCounts(s.habits)+'<small>'+note+'</small>'+
 plotCard('Completion by habit',list.length?list.map(g=>habitButton(g)).join(''):noChart('No habits scheduled in this period'),'Select a habit for its streaks, targets and daily results.')+
 pair(plotCard('Habit consistency',heatmap(daily,'habit'),'Select a date to open that day.'),
   plotCard('Weekly progress',plot(weeks.map(d=>shortDate(d)),weeks.map(d=>weekly.get(d)),{max:100,format:percent,x:'Week starting',y:'Completion',caption:'Weekly habit completion'}),'Weeks start on Monday. Only dates in this period count.'))+
 plotCard('Target progress',numeric.length?numeric.map(g=>habitButton(g,true)).join(''):noChart('No measurable habits in this period'),'Latest logged value for each measurable habit. A full bar means the goal was met.');
}
function habitDetails(id){
 const data=reportData(),g=data.groups.get(id);
 if(!g)return;
 const {run,longest}=habitStreaks(g.rows);
 const h=g.h;
 const timeline=g.rows.map(r=>{
   const result=r.value!=null?habitValue(r.h,r.value):r.state==='done'?'Yes':r.state==='miss'?'No':'—';
   const progress=targetProgress(r);
   const bar=progress!=null&&r.h.tracking!=='time'&&r.eligible?meter(progress):'';
   return `<tr><th>${shortDate(r.d)}</th><td>${esc(r.h.type==='yn'?'Yes':habitGoal(r.h))}</td>
     <td>${esc(result)}${bar}</td><td><span class="outcome ${r.due?r.state:''}">${habitStatus(r)}</span></td></tr>`;
 }).reverse();
 const line=g.rows.map(r=>r.due&&['done','miss'].includes(r.state)?targetProgress(r)??(r.state==='done'?100:0):null);
 modal(esc(h.n),`<div class="habitDetail reportContent">
 <small>${esc(habitKind(h))} · ${esc(h.freq)} · ${rangeName(data.range)}</small>
 ${statLine([['Current streak',run],['Longest streak',longest],['Successful days',g.done],['Missed days',g.missed],['Completion',percent(completion(g))],['Scheduled',g.scheduled],['Skipped',g.skipped],['Unlogged',g.missing],['Paused',g.rows.filter(r=>r.h.paused).length]])}
 <small>Streaks count consecutive successes in this period. Skips and days off don’t break a streak. Past gaps break it without counting as misses.</small>
 ${plotCard('Progress over time',plot(g.rows.map(r=>shortDate(r.d)),line,{max:100,format:percent,x:'Date',y:'Target met',caption:'Target progress over time'}),'100% means the goal was met. Blank dates have no scheduled result.')}
 <h3>Target history</h3><div class="wide history"><table><thead><tr><th>Day</th><th>Goal that day</th><th>Recorded</th><th>Result</th></tr></thead>
 <tbody>${timeline.join('')}</tbody></table></div></div>`);
}
function waterReport({current:s,daily}){
 const top=Math.max(s.goal||prefs.water.count,s.highWater||0),latest=[...daily].reverse().find(r=>r.goal)||{goal:prefs.water.count,low:prefs.water.min};
 const goals=[{label:'Below minimum',n:s.waterDays-s.minimum,color:'#e9ad76'},{label:'Minimum met',n:s.minimum-s.fullDays,color:'#91c6d2'},{label:'Full goal',n:s.fullDays,color:'#537f98'}];
 return pair(plotCard('Daily water consumption',plot(daily.map(r=>shortDate(r.d)),daily.map(r=>r.water),{bar:true,guides:[latest.low,latest.goal],max:top,whole:true,x:'Date',y:'Bottles',tint:'#7ab5cc',caption:'Daily bottles'}),latest.low+' bottles minimum · '+latest.goal+' bottles full goal'),
 plotCard('Water goals',ring(goals.map(g=>({...g,note:g.n+' days'})),s.waterDays,'days logged')))+
 statLine([['Bottles per logged day',reportNumber(s.avgWater)],['Water per logged day',s.waterDays?litres(Math.round(s.avgMl)):null],['Minimum met',s.waterDays?s.minimum+' days':null],['Full goal met',s.waterDays?s.fullDays+' days':null],
 ['Highest',peak(daily,'water',reportNumber)],['Lowest',peak(daily,'water',reportNumber,true)]]);
}
function expenseReport({current:s,previous:p,costs,weekdays,daily}){
 const items=costs.map(e=>({label:peek(e.d).exp[e.idx][0],note:shortDate(e.d)+' · '+money(e.amount),n:e.amount}));
 const byDay=daysOfWeek.map((_,i)=>weekdays.find(r=>+r.wd===(i+1)%7)?.cost);
 return `<h3 class="reportSub">Expenses</h3>`+
 statLine([['Total',rupees(s.spent)],['Per logged day',rupees(s.dailySpend)],['Highest day',peak(daily,'spent',money)],
 ['Lowest day',peak(daily,'spent',money,true)],['Largest expense',items.length?esc(items[0].label)+' · '+money(items[0].n):null],['vs previous period',difference(s.spent,p.spent,money)]])+
 pair(plotCard('Expense trend',plot(daily.map(r=>shortDate(r.d)),daily.map(r=>r.spent),{format:money,x:'Date',y:'Spent',tint:'#c57851',caption:'Daily spending'})),
 plotCard('Share of spending',ring(items,items.length,'expenses'),'Each slice is one recorded expense.'))+
 plotCard('Spending by day of week',plot(daysOfWeek,byDay,{bar:true,categories:true,format:money,x:'Weekday',y:'Spent',tint:'#e19b74',caption:'Amount spent by weekday'}));
}
function journalReport({current:s,daily,weekdays}){
 const bins=[0,50,100,250,500,1000],counts=bins.map((n,i)=>daily.filter(r=>r.words!=null&&r.words>=n&&r.words<(bins[i+1]??Infinity)).length);
 let n=0;
 const cumulative=daily.map(r=>r.words==null?null:++n);
 const most=weekdays.filter(r=>r.entries&&r.entries===Math.max(...weekdays.map(v=>v.entries)));
 const active=most.map(r=>daysOfWeek[(+r.wd+6)%7]).join(', ');
 return '<h3 class="reportSub">Journal</h3>'+
 statLine([['Entries',s.entries||null],['Words written',reportNumber(s.words)],['Words per entry',reportNumber(s.meanWords)],
 ['Longest entry',peak(daily,'words',n=>n+' words')],['Most active weekday',active||null]])+
 pair(plotCard('Journal activity',heatmap(daily,'journal'),'All pages from the same day count as one entry.'),
 plotCard('Writing consistency',plot(daily.map(r=>shortDate(r.d)),cumulative,{whole:true,x:'Date',y:'Days written',tint:'#8e80b4',caption:'Running count of days with entries'}),'Running count of days with an entry.'))+
 plotCard('Entry length',s.entries?plot(['0–49','50–99','100–249','250–499','500–999','1000+'],counts,{bar:true,histogram:true,categories:true,whole:true,x:'Words per entry',y:'Entries',tint:'#a898c7',caption:'Number of entries by word count'}):noChart(),'Number of entries by word count.');
}
function insights(){
 if(!reportsDB)return '<div class="card">Loading Insights…</div>';
 const data=reportData(),{first,next,last}=data;
 const full=period==='Daily'?nice(first,true):period==='Weekly'?rangeName([first,add(first,6)]):fmt(first,period==='Yearly'?{year:'numeric'}:{month:'long',year:'numeric'});
 const mode='<div class="group modes">'+['Daily','Weekly','Monthly','Yearly'].map(p=>btn('period',p,p,p===period?'active':'','','aria-pressed="'+(p===period)+'"')).join('')+'</div>';
 return hero('insight','Insights',full,mode)+`<div class="stack reports">
 <div class="bar wrap"><div class="row">${ic('step','left','Previous period',-1,'round')}<h3>${period} summary</h3>${ic('step','right','Next period',1,'round',next>today)}</div>${next<=today?btn('current','Current period','','btn'):`<small>Through ${shortDate(last)}</small>`}</div>
 ${reportSection('summary','sun','Life at a glance','#ffe3a6',glance(data))}
 ${reportSection('mood','heart','Mood analytics','#ffc9b3',moodReport(data))}
 ${reportSection('habits','leaf','Habit analytics','#d7e9b4',habitReport(data))}
 ${reportSection('water','drop','Hydration analytics','#bbdeec',waterReport(data))}
 ${reportSection('finance','journal','Financial & journal analytics','#e5d6ed',expenseReport(data)+journalReport(data))}
 </div>`;
}