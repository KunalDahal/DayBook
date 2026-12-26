Object.assign(paths,{
 undo:'M9 5 3 11l6 6M4 11h10q7 0 7 8',redo:'m15 5 6 6-6 6m5-6H10q-7 0-7 8',
 alignL:'M3 5h18M3 10h12M3 15h18M3 20h10',alignC:'M3 5h18M6 10h12M3 15h18M7 20h10',alignR:'M3 5h18M9 10h12M3 15h18M11 20h10',
 bullets:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',numbers:'M9 6h12M9 17h12M2 4l2-1v6M2 15q2-3 4 0l-4 5h4',
 table:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
 link:'M10 14l4-4M8 10l-3 3c-5 5 1 11 6 6l3-3M16 14l3-3c5-5-1-11-6-6l-3 3',erase:'M3 14 14 3l7 7-11 11H8L3 16ZM8 9l7 7M10 21h11'
});
function pageControls(count){
 if(count<2)return '<b>Page 1</b>';
 const options=Array.from({length:count},(_,i)=>
   `<option value="${i}" ${i===page?'selected':''}>Page ${i+1} of ${count}</option>`).join('');
 return `<div class="row pager" role="group" aria-label="Journal pages">
   ${ic('turnPage','left','Previous page',page-1,'round',page===0)}
   <select aria-label="Go to page" id="pagePicker">${options}</select>
   ${ic('turnPage','right','Next page',page+1,'round',page===count-1)}
 </div>`;
}
function archivePage(pages){
 if(!pages.length)return `<div class="empty">${art(5)}No journal entry for this day.</div>`;
 page=Math.min(page,pages.length-1);
 const p=pages[page];
 return `<article class="readPage">
   ${pages.length>1?'<div class="paperTitle">'+pageControls(pages.length)+'</div>':''}
   <div class="paper archive" aria-label="Journal page ${page+1}" style="line-height:${+p.lh||1.7};letter-spacing:${+p.ls||0}px">${safe(p.h,true)}</div>
 </article>`;
}
function writingPage(pages){
 page=Math.min(page,Math.max(0,pages.length-1));
 const p=pages[page];
 return `<section class="card sheet"><div class="bar paperTitle">${pageControls(pages.length)}${ic('removePage','trash','Remove page '+(page+1),page)}</div><div class="paper" data-sheet="${page}" role="textbox" aria-multiline="true" aria-label="Journal page ${page+1}" contenteditable="true" style="line-height:${+p?.lh||1.7};letter-spacing:${+p?.ls||0}px">${safe(p?.h)}</div></section>`
}
function turnPage(index,focus=false){
 const writing=canWrite();
 if(!writing&&(view!=='home'||activeDay()))return;
 const pages=writing?current().pages:peek(day).pages;
 if(!Number.isInteger(index)||index<0||index>=pages.length)return;
 page=index;
 if(writing){
   range=null;selectMedia(null);
   $('#sheets').innerHTML=writingPage(pages);
   resizePaper(editor());
   if(focus)restoreRange();
   syncTools();
 }else{
   $('.readPage').outerHTML=archivePage(pages);
   resizePaper($('.archive'));
 }
 const sheet=writing?$('.sheet'):$('.archiveCard');
 const top=writing?$('.toolbox').offsetHeight+12:0;
 if(sheet.getBoundingClientRect().top<top)sheet.scrollIntoView({block:'start'});
}
function journal(){
 const pages=current().pages,cmd=(id,label,glyph)=>btn('cmd',paths[glyph]?icon(glyph,18):glyph,id,'tool',label),
 select=(tool,label,options)=>`<select data-tool="${tool}" title="${label}" aria-label="${label}">${options.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select>`,
 group=(name,...items)=>`<div class="toolgroup" role="group" aria-label="${name}">${items.join('')}</div>`;
 return (view==='letter'?letterHeading():intro('Journal','',btn('newpage',icon('plus',17)+' Add page','','primary')))+`<div class="toolbox" aria-label="Formatting ribbon"><div id="tools">
 ${group('History',cmd('undo','Undo','undo'),cmd('redo','Redo','redo'))}
 ${group('Text',select('formatBlock','Paragraph style',[['div','Paragraph'],['h1','Title'],['h2','Heading'],['h3','Subheading'],['blockquote','Quote']]),select('fontName','Font',[['Georgia','Georgia'],['Nunito','Nunito'],['Caveat','Caveat'],['Arial','Arial'],['monospace','Mono']]),select('fontSize','Text size',[[1,'10'],[2,'13'],[3,'16'],[4,'18'],[5,'24'],[6,'32'],[7,'48']]))}
 ${group('Emphasis',cmd('bold','Bold (Ctrl+B)','<b>B</b>'),cmd('italic','Italic (Ctrl+I)','<i>I</i>'),cmd('underline','Underline (Ctrl+U)','<u>U</u>'),cmd('strikeThrough','Strike through','<s>S</s>'),'<input type="color" value="#302b26" data-tool="foreColor" title="Text colour" aria-label="Text colour">',cmd('removeFormat','Clear text formatting','erase'))}
 <div class="break"></div>
 ${group('Alignment',cmd('justifyLeft','Align left','alignL'),cmd('justifyCenter','Align centre','alignC'),cmd('justifyRight','Align right','alignR'))}
 ${group('Lists',cmd('insertUnorderedList','Bullet list','bullets'),cmd('insertOrderedList','Numbered list','numbers'),cmd('formatBlock','Block quote','quote'))}
 ${group('Spacing',select('lh','Line spacing',[1,1.3,1.7,2,2.2].map(v=>[v,'Line '+v])),select('ls','Letter spacing',[0,1,2,4].map(v=>[v,'Text +'+v])))}
 ${group('Insert',btn('link',icon('link',17)+' Link'),btn('table',icon('table',17)+' Table'),btn('attach',icon('photo',17)+' Media','','soft'),btn('moveText',icon('pen',16),'','tool','Move selected text'))}
 </div></div><div id="sheets">${writingPage(pages)}</div><div class="bar sub">${btn('back',icon('left',16)+(view==='letter'?' Back to letters':' Back to day'),'','btn')}</div>`
}
const editor=()=>canWrite()?$('.paper[data-sheet="'+page+'"]'):null;
function resizePaper(p){
 if(!p)return;p.style.height='';let bottom=0;
 p.querySelectorAll('.m').forEach(m=>{if(m.style.position==='absolute')bottom=Math.max(bottom,m.offsetTop+m.offsetHeight+32)});
 if(bottom>p.clientHeight)p.style.height=Math.max(p.scrollHeight,bottom)+'px'
}
document.addEventListener('load',e=>{if(e.target.matches?.('.paper img'))resizePaper(e.target.closest('.paper'))},true);
document.addEventListener('loadedmetadata',e=>resizePaper(e.target.closest('.paper')),true);
function syncTools(){
 const p=editor();if(!p)return;
 for(let b of all('#tools [data-a="cmd"]')){
  const c=b.dataset.i;if(['removeFormat','undo','redo','formatBlock'].includes(c))continue;
  b.setAttribute('aria-pressed',String(document.queryCommandState(c)))
 }
 let pageData=current().pages[page];
 for(let el of all('#tools select')){
  const t=el.dataset.tool;
  let v=t==='lh'?pageData?.lh||1.7:t==='ls'?pageData?.ls||0:document.queryCommandValue(t);
  if(t==='fontName')v=String(v).replace(/['"]/g,'');
  if(t==='fontSize'&&(!v||v==='3')&&getComputedStyle(p).fontSize==='18px'&&!getSelection().anchorNode?.parentElement?.closest('font[size]'))v='4';
  let match=Array.from(el.options).find(o=>o.value===String(v));
  el.value=match?.value||el.options[0].value
 }
}
function activate(p){
 if(!canWrite()||!p)return;
 if(+p.dataset.sheet!==page){page=+p.dataset.sheet;range=null;selectMedia(null)}
}
function restoreRange(){
 const p=editor();if(!p)return;
 const s=getSelection();
 // Replacing a live caret clears WebView's pending typing styles.
 if(s.rangeCount&&p.contains(s.getRangeAt(0).commonAncestorContainer)){
   range=s.getRangeAt(0).cloneRange();
   if(document.activeElement!==p)p.focus({preventScroll:true});
   return;
 }
 if(!range||!p.contains(range.commonAncestorContainer)){range=document.createRange();range.selectNodeContents(p);range.collapse(false)}
 p.focus({preventScroll:true});
 s.removeAllRanges();s.addRange(range.cloneRange());
}
function command(c,x){
 if(!canWrite())return;
 restoreRange();
 const typing=getSelection().isCollapsed&&['bold','italic','underline','strikeThrough'].includes(c);
 document.execCommand(c,false,x);
 const s=getSelection();
 if(s.rangeCount&&editor().contains(s.getRangeAt(0).commonAncestorContainer))range=s.getRangeAt(0).cloneRange();
 if(!typing)keep();
 syncTools();
}
function keep(p=editor()){
 if(!canWrite()||!p?.isConnected)return;
 let i=+p.dataset.sheet,copy=p.cloneNode(true);copy.querySelectorAll('.sel').forEach(e=>e.classList.remove('sel'));
 // Video buttons and a playing motion photo are on screen only, never saved.
 copy.querySelectorAll('.vbtns').forEach(e=>e.remove());
 copy.querySelectorAll('.m img').forEach(img=>{img.hidden=false;img.parentElement.querySelectorAll('video').forEach(v=>v.remove())});
 current().pages[i]={...current().pages[i],h:copy.innerHTML};resizePaper(p);
 queueSave()
}
function newPage(){
 if(!canWrite())return;
 const pages=current().pages;
 pages[0]??={h:''};
 pages.push({h:''});
 turnPage(pages.length-1,true);
 queueSave();
}
document.addEventListener('selectionchange',()=>{
 if(!canWrite())return;let s=getSelection();if(!s.rangeCount)return;
 let r=s.getRangeAt(0),node=r.commonAncestorContainer,p=(node.nodeType===1?node:node.parentElement)?.closest('.paper');
 if(p){activate(p);range=r.cloneRange();syncTools()}
});
document.addEventListener('focusin',e=>{if(e.target.matches('.paper')&&canWrite()){activate(e.target);syncTools()}});
document.addEventListener('input',e=>{let p=e.target.closest('.paper');if(p&&canWrite()){activate(p);keep(p)}});
document.addEventListener('mousedown',e=>{if(e.target.closest('.toolbox button'))e.preventDefault()});
document.addEventListener('paste',e=>{if(!canWrite()||!e.target.closest('.paper'))return;activate(e.target.closest('.paper'));e.preventDefault();let f=e.clipboardData.files[0];if(f)attach(f);else command('insertText',e.clipboardData.getData('text/plain'))});
document.addEventListener('drop',e=>{e.preventDefault();if(!canWrite()||!e.target.closest('.paper'))return;activate(e.target.closest('.paper'));if(e.dataTransfer.files[0])attach(e.dataTransfer.files[0])});
function mediaNode(m){
  const el=document.createElement('span');
  el.className='m';
  el.contentEditable='false';
  el.dataset.file=m.file;
  el.dataset.motion=m.motion||0;
  el.dataset.r=m.rotation||0;
  if(!mediaPath(m.file))return el;
  const video=/\.(mp4|mov|webm)$/.test(m.file);
  const child=document.createElement(video?'video':'img');
  if(video)child.preload='auto';
  child.src=mediaPath(m.file);
  el.append(child);
  if(m.motion){
    const play=document.createElement('button');
    play.className='motion';play.textContent='Play motion';
    el.append(play);
  }
  return el;
}
function safe(html,readonly=false){
  const t=document.createElement('template');
  t.innerHTML=html||'';
  for(const el of t.content.querySelectorAll('*')){
    if(!/^(DIV|P|H[1-6]|BR|SPAN|A|B|I|STRONG|EM|U|S|STRIKE|FONT|OL|UL|LI|BLOCKQUOTE|TABLE|TBODY|TR|TD|TH|SUB|SUP|PRE|CODE|HR|IMG|VIDEO|BUTTON)$/.test(el.tagName)){
      el.remove();continue;
    }
    for(const a of [...el.attributes]){
      if(a.name==='href'&&el.tagName==='A'&&/^https?:\/\//i.test(a.value))continue;
      if(a.name==='src'&&/^(IMG|VIDEO)$/.test(el.tagName)&&a.value===mediaPath(a.value.split('/').pop()))continue;
      if(!/^(align|color|face|size|style|controls|class|data-r|data-file|data-motion)$/.test(a.name))el.removeAttribute(a.name);
    }
    if(!['m','motion','textBox'].includes(el.className))el.removeAttribute('class');
    if(el.className==='m'&&!readonly)el.contentEditable='false';
    if(el.hasAttribute('style')){
      const keep=['color','background-color','font-size','font-style','font-family','font-weight','text-decoration','text-align','line-height','letter-spacing'];
      if(['m','textBox'].includes(el.className))keep.push('left','top','position','transform','float','z-index','width','height','margin','display');
      for(const k of Array.from(el.style))if(!keep.includes(k)||/url\(/i.test(el.style[k]))el.style.removeProperty(k);
      if(!['absolute','relative'].includes(el.style.position))el.style.position='';
    }
  }
  return t.innerHTML;
}
function loadPages(html,media){
  if(!html)return [];
  const t=document.createElement('template');
  t.innerHTML=html;
  // The first Diary editor saved a single article and numbered media slots.
  for(const slot of t.content.querySelectorAll('[data-index]')){
    const m=media[+slot.dataset.index];
    if(!m){slot.remove();continue}
    const el=mediaNode(m);
    el.style.cssText=slot.style.cssText;
    if(!el.style.width)el.style.width=m.width+'px';
    if(!slot.hasAttribute('data-daybook')){
      el.style.zIndex=m.layer;
      el.style.transform='rotate('+m.rotation+'deg)';
      if(['front','behind'].includes(m.wrap))Object.assign(el.style,{position:'absolute',left:m.x+'px',top:m.y+'px'});
      if(['left','right'].includes(m.wrap))el.style.float=m.wrap;
    }
    slot.replaceWith(el);
  }
  const pages=[...t.content.children].filter(e=>e.matches('section[data-page]'));
  if(pages.length){
    const sheets=pages.map(el=>({h:safe(el.innerHTML),lh:+el.dataset.lh||1.7,ls:+el.dataset.ls||0,placements:[]}));
    for(const item of media||[])sheets[item.page]?.placements.push(item);
    return sheets;
  }
  for(const article of t.content.querySelectorAll('article'))article.replaceWith(...article.childNodes);
  for(const box of t.content.querySelectorAll('section.box')){
    const div=document.createElement('div');div.className='textBox';div.style.cssText=box.style.cssText;
    div.append(...box.childNodes);box.replaceWith(div);
  }
  return [{h:safe(t.innerHTML),placements:media||[]}];
}
function snapshot(){
  const media=[];
  const html=current().pages.map((p,i)=>{
    const section=document.createElement('section');
    section.dataset.page=i;section.dataset.lh=p.lh||1.7;section.dataset.ls=p.ls||0;
    section.innerHTML=safe(p.h);
    // Only the active page is mounted. Retain measured media on other pages.
    const live=i===page?all('.paper[data-sheet="'+i+'"] .m'):[];
    const placements=[];
    section.querySelectorAll('.m').forEach((el,j)=>{
      if(!mediaPath(el.dataset.file)){el.remove();return}
      const item=live[j],child=item?.firstElementChild,s=el.style;
      const cached=p.placements?.[j];
      const info=!item&&cached?.file===el.dataset.file?{...cached,page:i}:
        {file:el.dataset.file,page:i,layer:+s.zIndex||0,rotation:+el.dataset.r||0,motion:+el.dataset.motion||0,
        naturalwidth:child?.naturalWidth||child?.videoWidth||0,naturalheight:child?.naturalHeight||child?.videoHeight||0,
        width:item?.offsetWidth||parseFloat(s.width)||240,height:item?.offsetHeight||150,
        x:item?.offsetLeft||0,y:item?.offsetTop||0,align:s.margin||'',
        wrap:s.position==='absolute'?(+s.zIndex<0?'behind':'front'):s.float||'inline'};
      placements.push(info);
      const marker=document.createElement('span');
      marker.dataset.daybook=1;
      marker.dataset.index=media.push(info)-1;
      marker.style.cssText=el.style.cssText;
      el.replaceWith(marker);
    });
    p.placements=placements;
    return section.outerHTML;
  }).join('');
  return {day,html,media};
}
let pendingSave,revision=0,persisted=0,saving=null;
function queueSave(){
  if(view==='journal')reportDirty=true;
  revision++;clearTimeout(pendingSave);
  pendingSave=setTimeout(()=>flush().catch(report),300);
}
async function flush(){
  clearTimeout(pendingSave);
  if(saving)await saving;
  if(persisted===revision||!canWrite())return;
  const n=revision;
  const payload=snapshot();
  if(view==='letter'){
    delete payload.day;payload.id=activeLetter._id;
  }
  saving=rpc(view==='letter'?'letter.save':'journal',payload).then(()=>persisted=n);
  try{await saving}finally{saving=null}
  if(revision!==n)await flush();
}
async function attach(file){
  const dest=editor();
  if(!dest)return;
  try{
    let data;
    if(file){
      if(file.size>30*1024*1024)throw Error('Please use Media to select this large file.');
      data=await new Promise((ok,no)=>{
        const reader=new FileReader();
        reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=()=>no(Error('Cannot read file.'));
        reader.readAsDataURL(file);
      });
    }
    const result=await rpc('import',{day:view==='letter'?date():day,data});
    if(!result||dest!==editor()||!dest.isConnected)return;
    command('insertHTML',mediaNode(result).outerHTML+'&nbsp;');
    hideKeyboard();
  }catch(err){report(err)}
}
document.addEventListener('click',e=>{
  if(!e.target.closest('.paper .motion'))return;
  const box=e.target.closest('.m');
  if(box.querySelector('video'))return;
  const video=document.createElement('video');
  video.src=mediaPath(box.dataset.file).replace(/\.(jpg|webp)$/,'.mp4');
  video.playsInline=true;box.querySelector('img').hidden=true;box.prepend(video);
  video.onended=video.onerror=()=>{video.remove();box.querySelector('img').hidden=false};
  video.play();
});
function moveText(){
  if(!canWrite()||!range||range.collapsed){toast('Select text first.');return}
  restoreRange();
  const box=document.createElement('div');box.className='textBox';
  box.append(range.extractContents());editor().append(box);range=null;keep();
}
document.addEventListener('pointerdown',e=>{
  const box=e.target.closest('.textBox');
  if(!canWrite()||!box||e.clientY-box.getBoundingClientRect().top>12)return;
  e.preventDefault();
  const x=box.offsetLeft,y=box.offsetTop;
  box.setPointerCapture(e.pointerId);
  box.onpointermove=p=>{
    if(!canWrite())return;
    box.style.left=Math.max(0,x+p.clientX-e.clientX)+'px';
    box.style.top=Math.max(0,y+p.clientY-e.clientY)+'px';
  };
  box.onlostpointercapture=()=>{box.onpointermove=null;keep()};
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush().catch(report)});

