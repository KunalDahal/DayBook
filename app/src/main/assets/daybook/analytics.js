'use strict';
// A disposable, local SQLite projection. Only counts and tracking values go in.
let reportsDB,reportDirty=true;
const reportReady=initSqlJs().then(SQL=>{reportsDB=new SQL.Database()});
const clockText=v=>String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');
const clockMinutes=v=>Number(v.slice(0,2))*60+Number(v.slice(3));
function habitValue(h,v){
 if(h.tracking==='time')return clockText(v);
 if(h.tracking==='duration'&&Number.isInteger(v)&&v>=60)return Math.floor(v/60)+' h'+(v%60?' '+v%60+' min':'');
 return v+' '+h.unit;
}
function habitGoal(h){
 if(h.type==='yn')return 'Yes or no';
 const mode=h.tracking==='time'?(h.mode==='At most'?'By':'At or after'):h.mode;
 return mode+' '+habitValue(h,h.target);
}
function habitKind(h){
 if(h.type==='yn')return 'Yes or no';
 if(h.tracking==='time')return 'Time of day';
 if(h.tracking==='duration'||/^(minutes?|mins?|hours?|hrs?|seconds?|secs?)$/i.test(h.unit))return 'Duration';
 return 'Quantity';
}
function wordCount(x){
 if(!written(x))return null;
 const t=document.createElement('template');
 let count=0;
 for(const p of x.pages){
   t.innerHTML=p.h||'';
   for(const el of t.content.querySelectorAll('.m,video,button'))el.remove();
   for(const el of t.content.querySelectorAll('br,div,p,li,td,th,h1,h2,h3,blockquote'))el.after(' ');
   count+=(t.content.textContent.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’\-]*/gu)||[]).length;
 }
 return count;
}
const dayDiff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
function habitRecord(d,h,v){
 const {frequency,days,times}=h.raw;
 const age=dayDiff(d,h.start||d);
 const eligible=age>=0&&!h.paused&&h.due!==false&&(frequency!=='every'||age%days===0);
 const state=h.paused||v==null?'unknown':v==='s'?'skip':met(h,v)?'done':'miss';
 const cycle=frequency==='week'?periodStart(d,'Weekly'):frequency==='month'?periodStart(d,'Monthly'):
   frequency==='period'?add(d,-(age%days)):d;
 const quota=['week','month','period'].includes(frequency)?times:1;
 return [d,h.id,cycle,quota,+eligible,state,typeof v==='number'?v:null,h.target??null];
}
function buildReports(){
 if(!reportDirty)return;
 const db=reportsDB;
 const inserts=[];
 function insert(table,n){
   const stmt=db.prepare('INSERT INTO '+table+' VALUES('+Array(n).fill('?').join(',')+')');
   inserts.push(stmt);
   return values=>stmt.run(values);
 }
 db.run('BEGIN');
 try{
   db.run(`DROP TABLE IF EXISTS days; DROP TABLE IF EXISTS moods; DROP TABLE IF EXISTS expenses;
    DROP TABLE IF EXISTS attempts; DROP TABLE IF EXISTS habits;
    CREATE TABLE days(d TEXT PRIMARY KEY, water INT, goal INT, low INT, ml INT, words INT, picture INT, spent INT);
    CREATE TABLE moods(d TEXT,slot INT,mood INT);
    CREATE TABLE expenses(d TEXT,idx INT,cents INT);
    CREATE TABLE attempts(d TEXT,id TEXT,cycle TEXT,quota INT,eligible INT,state TEXT,value REAL,target REAL);`);
   const dayRow=insert('days',8),moodRow=insert('moods',3),expenseRow=insert('expenses',3),habitRow=insert('attempts',8);
   for(const [d,x] of Object.entries(S.days)){
     if(d>today)continue;
     const bottles=water(d);
     const g=goalOf(d);
     dayRow([d,x.waterLogged||bottles?bottles:null,g.count,g.min,g.ml,wordCount(x),x.picture?1:null,x.exp.length?Math.round(sum(d)*100):null]);
     x.mood.forEach((m,i)=>{if(m!=null)moodRow([d,i,m])});
     x.exp.forEach((e,i)=>expenseRow([d,i,Math.round(Number(e[1])*100)]));
     for(const h of detailsFor(d))habitRow(habitRecord(d,h,x.hab[h.id]));
   }
   // Flexible schedules have a quota, not a daily obligation. Count successes
   // first, then explicit misses and skips. Leave the remaining slots unlogged.
   db.run(`CREATE TABLE habits AS
    SELECT *, (eligible AND position<=quota) AS due FROM (
      SELECT *,row_number() OVER (PARTITION BY id,cycle ORDER BY eligible DESC,
        CASE state WHEN 'done' THEN 1 WHEN 'miss' THEN 2 WHEN 'skip' THEN 3 ELSE 4 END,
        CASE WHEN state='unknown' THEN d END DESC,d) AS position FROM attempts);
    CREATE INDEX byDate ON habits(d,id);
    COMMIT`);
   reportDirty=false;
 }catch(err){db.run('ROLLBACK');throw err}
 finally{inserts.forEach(s=>s.free())}
}
function query(sql,args=[]){
 const statement=reportsDB.prepare(sql),rows=[];
 try{
   statement.bind(args);
   while(statement.step())rows.push(statement.getAsObject());
   return rows;
 }finally{statement.free()}
}
const habitTotals=`count(*) scheduled,count(CASE WHEN state='done' THEN 1 END) done,
 count(CASE WHEN state='miss' THEN 1 END) missed,count(CASE WHEN state='skip' THEN 1 END) skipped,
 count(CASE WHEN state='unknown' THEN 1 END) missing`;
function completion(row){
 return row&&row.scheduled>row.missing?100*row.done/row.scheduled:null;
}
function overview(range){
 const stats=query(`SELECT avg(water) avgWater,count(water) waterDays,min(water) lowWater,max(water) highWater,
    count(CASE WHEN water>=low THEN 1 END) minimum,count(CASE WHEN water>=goal THEN 1 END) fullDays,avg(water*ml) avgMl,max(goal) goal,
    count(words) entries,sum(words) words,avg(words) meanWords,count(picture) pictures,
    sum(spent)/100.0 spent,avg(spent)/100.0 dailySpend,count(spent) expenseDays
    FROM days WHERE d BETWEEN ? AND ?`,range)[0];
 const habits=query(`SELECT ${habitTotals} FROM habits WHERE due AND d BETWEEN ? AND ?`,range)[0];
 const moods=query('SELECT mood,count(*) n FROM moods WHERE d BETWEEN ? AND ? GROUP BY mood ORDER BY n DESC,mood',range);
 return {...stats,habits,moods,logs:moods.reduce((n,m)=>n+m.n,0)};
}
function reportData(){
 buildReports();
 const first=periodStart(anchor),next=movePeriod(first,1),last=next>today?today:add(next,-1);
 const range=[first,last],ds=dateList(...range),prev=movePeriod(first,-1);
 const until=next<=today?add(first,-1):[add(prev,ds.length-1),add(first,-1)].sort()[0];
 const current=overview(range),previous=overview([prev,until]);
 const rows=query(`SELECT d,water,goal,low,words,spent/100.0 spent,picture FROM days WHERE d BETWEEN ? AND ?`,range);
 const daily=new Map(rows.map(r=>[r.d,r]));
 const checkpoints=query('SELECT d,count(*) n FROM moods WHERE d BETWEEN ? AND ? GROUP BY d',range);
 for(const r of checkpoints)daily.get(r.d).logs=r.n;
 const bySlot=query('SELECT slot,mood,count(*) n FROM moods WHERE d BETWEEN ? AND ? GROUP BY slot,mood ORDER BY n DESC,mood',range);
 const costs=query('SELECT d,idx,cents/100.0 amount FROM expenses WHERE d BETWEEN ? AND ? ORDER BY cents DESC,d,idx',range);
 const weekdays=query(`SELECT strftime('%w',d) wd,sum(spent)/100.0 cost,count(words) entries FROM days
   WHERE d BETWEEN ? AND ? GROUP BY wd`,range);
 const activity=query(`SELECT d,${habitTotals} FROM habits WHERE due AND d BETWEEN ? AND ? GROUP BY d`,range);
 for(const r of activity)daily.get(r.d).completion=completion(r);
 const weekly=query(`SELECT date(d,'-6 days','weekday 1') monday,${habitTotals} FROM habits
   WHERE due AND d BETWEEN ? AND ? GROUP BY monday ORDER BY monday`,range);
 const groups=new Map();
 for(const r of query('SELECT * FROM habits WHERE d BETWEEN ? AND ? ORDER BY d',range)){
   const h=peek(r.d).habitInfo[r.id];
   if(!groups.has(r.id))groups.set(r.id,{id:r.id,rows:[],scheduled:0,done:0,missed:0,missing:0,skipped:0});
   const g=groups.get(r.id);
   g.h=h;
   g.rows.push({...r,h});
 }
 for(const r of query(`SELECT id,${habitTotals} FROM habits WHERE due AND d BETWEEN ? AND ? GROUP BY id`,range))Object.assign(groups.get(r.id),r);
 return {ds,range,first,last,next,prev,until,current,previous,bySlot,costs,weekdays,groups,
   daily:ds.map(d=>daily.get(d)||{d}),weekly:new Map(weekly.map(r=>[r.monday,completion(r)]))};
}
function habitStreaks(rows){
 let longest=0,run=0;
 for(const r of rows){
   if(!r.due||r.state==='skip'||(r.d===today&&r.state==='unknown'))continue;
   run=r.state==='done'?run+1:0;
   longest=Math.max(longest,run);
 }
 return {longest,run};
}
function targetProgress(r){
 if(!r||r.value==null)return null;
 if(r.state==='done')return 100;
 if(r.h.tracking==='time')return 0;
 if(r.h.mode==='At most')return r.value?100*r.target/r.value:100;
 return r.target?Math.min(100,100*r.value/r.target):100;
}