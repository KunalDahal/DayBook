'use strict';
// Photos, GIFs and videos on a page. Tap to select, drag to move, two fingers to
// resize and rotate. The keyboard stays closed while you do any of this.
Object.assign(paths,{play:'M8 5v14l11-7Z',pause:'M8 5v14M16 5v14',
  soundOn:'M4 9v6h4l5 4V5L8 9Zm12-1q3 4 0 8m3-11q5 7 0 14',soundOff:'M4 9v6h4l5 4V5L8 9Zm12 0 5 6m0-6-5 6'});

const mediaMenu=document.createElement('div');
mediaMenu.id='mediaMenu';mediaMenu.hidden=true;
mediaMenu.innerHTML=['To front','To back','Delete'].map(k=>btn('med',k,k,k==='Delete'?'warn':'')).join('');
document.body.append(mediaMenu);

let gesture=null;
const layer=m=>+m.style.zIndex||0;
const turn=m=>+m.dataset.r||0;

function hideKeyboard(){
  const a=document.activeElement;
  if(a?.matches('input,textarea,[contenteditable="true"]'))a.blur();
  window.Native?.hideKeyboard?.();
}
function selectMedia(m){
  pick?.classList.remove('sel');pick=m||null;pick?.classList.add('sel');placeMenu();
}
// Top right of the selected item, kept clear of the toolbar and the bottom tabs.
function placeMenu(){
  if(!pick?.isConnected||gesture?.moved){mediaMenu.hidden=true;return}
  const r=pick.getBoundingClientRect(),tools=$('.toolbox')?.getBoundingClientRect();
  const top=Math.max(8,tools?tools.bottom+6:0),bottom=innerHeight-($('#tabs')?.offsetHeight||0)-8;
  if(r.bottom<top||r.top>bottom){mediaMenu.hidden=true;return}
  mediaMenu.hidden=false;
  const w=mediaMenu.offsetWidth,h=mediaMenu.offsetHeight;
  const y=r.top-h-8>=top?r.top-h-8:r.top+8;
  mediaMenu.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';
  mediaMenu.style.top=Math.max(top,Math.min(y,bottom-h))+'px';
}
addEventListener('scroll',placeMenu,true);
addEventListener('resize',placeMenu);

// Hit testing by shape, so items behind the text can still be picked.
function inside(m,x,y){
  const r=m.getBoundingClientRect(),a=-turn(m)*Math.PI/180;
  const dx=x-r.left-r.width/2,dy=y-r.top-r.height/2;
  return Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<=m.offsetWidth/2&&Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<=m.offsetHeight/2;
}
function mediaAt(paper,x,y){
  let top=null;
  for(const m of paper.querySelectorAll('.m'))if(inside(m,x,y)&&(!top||layer(m)>=layer(top)))top=m;
  return top;
}
function textAt(paper,x,y){
  const walk=document.createTreeWalker(paper,NodeFilter.SHOW_TEXT),span=document.createRange();
  for(let n;(n=walk.nextNode());){
    if(!n.data.trim()||n.parentElement.closest('.m'))continue;
    span.selectNodeContents(n);
    for(const r of span.getClientRects())if(x>=r.left-4&&x<=r.right+4&&y>=r.top&&y<=r.bottom)return true;
  }
  return false;
}
function controlAt(m,x,y){
  return [...(m?.querySelectorAll('.vbtn,.motion')||[])].find(b=>{
    const r=b.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
  });
}

// Videos get two small buttons instead of the large built-in player.
const isVideo=m=>/\.(mp4|mov|webm)$/.test(m.dataset.file||'');
function videoButtons(m){
  const v=m.querySelector('video'),bar=m.querySelector('.vbtns');if(!v||!bar)return;
  const [play,sound]=bar.children;
  const set=(b,glyph,label)=>{if(b.dataset.glyph===glyph)return;b.dataset.glyph=glyph;b.innerHTML=icon(glyph,18);b.setAttribute('aria-label',label)};
  set(play,v.paused?'play':'pause',v.paused?'Play video':'Pause video');
  set(sound,v.muted?'soundOff':'soundOn',v.muted?'Turn sound on':'Mute');
}
function decorate(){
  for(const m of document.querySelectorAll('.paper .m')){
    if(!isVideo(m))continue;
    const v=m.querySelector('video');if(!v)continue;
    if(v.controls)v.controls=false;
    v.playsInline=true;
    if(!m.querySelector('.vbtns')){
      const bar=document.createElement('span');bar.className='vbtns';
      bar.innerHTML='<span class="vbtn" role="button" data-v="play"></span><span class="vbtn" role="button" data-v="sound"></span>';
      m.append(bar);
    }
    videoButtons(m);
  }
}
function useControl(b){
  if(b.matches('.motion')){b.click();return}
  const m=b.closest('.m'),v=m.querySelector('video');
  if(b.dataset.v==='sound'){
    if(v.paused){v.muted=false;v.play().catch(report)}else v.muted=!v.muted;
  }else if(v.paused)v.play().catch(report);else v.pause();
  videoButtons(m);
}
for(const type of ['play','pause','volumechange','ended'])document.addEventListener(type,e=>{const m=e.target.closest?.('.m');if(m)videoButtons(m)},true);
// Show the first frame, not a blank box.
document.addEventListener('loadedmetadata',e=>{if(e.target.matches?.('.paper video')&&!e.target.currentTime)e.target.currentTime=.001;placeMenu()},true);
document.addEventListener('load',placeMenu,true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const v of document.querySelectorAll('video'))v.pause()});
// Past days and mouse clicks. Touches on a page being written are handled below.
document.addEventListener('click',e=>{
  const paper=e.target.closest('.paper');if(!paper||!e.isTrusted)return;
  const b=controlAt(mediaAt(paper,e.clientX,e.clientY),e.clientX,e.clientY);
  if(b?.matches('.vbtn'))useControl(b);
});

new MutationObserver(()=>{gesture=null;selectMedia(null)}).observe($('#screen'),{childList:true});
new MutationObserver(decorate).observe($('#screen'),{childList:true,subtree:true});

// Lift an item out of the text so it can sit anywhere on the page.
function float(m){
  if(m.style.position==='absolute')return;
  // Hold the page's height, or it shrinks and the item jumps away from the finger.
  const paper=m.closest('.paper');paper.style.minHeight=paper.offsetHeight+'px';
  const left=m.offsetLeft,top=m.offsetTop,width=m.offsetWidth;
  Object.assign(m.style,{position:'absolute',margin:'0',float:'none',left:left+'px',top:top+'px',width:width+'px'});
}
function place(m,left,top){
  const limit=m.offsetParent?.clientWidth||m.offsetWidth;
  m.style.left=Math.max(0,Math.min(left,limit-m.offsetWidth))+'px';
  m.style.top=Math.max(0,top)+'px';
}
function med(k){
  const m=pick;if(!m?.isConnected||!canWrite())return;
  if(k==='Delete'){m.remove();selectMedia(null);keep();return}
  float(m);
  const others=[...editor().querySelectorAll('.m')].filter(o=>o!==m).map(layer);
  m.style.zIndex=k==='To front'?Math.max(0,...others)+1:Math.min(0,...others)-1;
  keep();placeMenu();
}

const fingers=t=>{
  const [a,b]=t;
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
    size:Math.hypot(b.clientX-a.clientX,b.clientY-a.clientY)||1,angle:Math.atan2(b.clientY-a.clientY,b.clientX-a.clientX)};
};
function grab(g){g.left=g.m.offsetLeft;g.top=g.m.offsetTop}
function startPinch(m,touches){
  clearTimeout(gesture?.timer);
  selectMedia(m);hideKeyboard();
  gesture={mode:'pinch',m,paper:m.closest('.paper'),start:fingers(touches),width:m.offsetWidth,height:m.offsetHeight,r:turn(m)};
  grab(gesture);
}
function pinch(g,touches){
  const now=fingers(touches),m=g.m,floating=m.style.position==='absolute';
  const width=Math.max(isVideo(m)?110:60,Math.min(g.width*now.size/g.start.size,g.paper.clientWidth));
  let angle=(now.angle-g.start.angle)*180/Math.PI;
  angle=((angle+540)%360)-180;
  let r=g.r+angle;
  if(Math.abs(r-Math.round(r/90)*90)<5)r=Math.round(r/90)*90; // easy to set straight
  r=Math.round((r+360)%360);
  g.moved=true;placeMenu();
  m.style.width=width+'px';m.dataset.r=r;m.style.transform='rotate('+r+'deg)';
  if(floating)place(m,g.left+g.width/2+now.x-g.start.x-width/2,g.top+g.height/2+now.y-g.start.y-m.offsetHeight/2);
}

const listen=(type,fn)=>document.addEventListener(type,fn,{passive:false,capture:true});
listen('touchstart',e=>{
  if(e.target.closest('#mediaMenu'))return;
  const paper=e.target.closest('.paper');
  if(!paper){selectMedia(null);return}
  if(!canWrite()||!paper.isContentEditable)return;
  activate(paper);
  const [t]=e.touches,x=t.clientX,y=t.clientY;
  if(e.touches.length>1){
    const mid=fingers(e.touches);
    const m=pick||gesture?.m||mediaAt(paper,mid.x,mid.y)||mediaAt(paper,x,y);
    if(!m)return;
    e.preventDefault();startPinch(m,e.touches);return;
  }
  clearTimeout(gesture?.timer);gesture=null;
  const top=mediaAt(paper,x,y);
  const control=controlAt(top,x,y);
  if(control){gesture={mode:'control',control,x,y};return}
  const onPick=pick&&paper.contains(pick)&&inside(pick,x,y)&&(!top||top===pick||layer(top)<=layer(pick));
  const covered=top&&layer(top)<0&&textAt(paper,x,y);
  if(onPick){
    e.preventDefault();hideKeyboard();
    gesture={mode:'drag',m:pick,x,y,covered:layer(pick)<0&&textAt(paper,x,y)};grab(gesture);
  }else if(top){
    // A tap selects. A swipe still scrolls. Holding picks it up, even through text.
    gesture={mode:covered?'text':'tap',m:top,x,y};
    gesture.timer=setTimeout(()=>{
      if(!gesture||!top.isConnected)return;
      selectMedia(top);hideKeyboard();getSelection().removeAllRanges();
      gesture.mode='drag';grab(gesture);
    },420);
  }else gesture={mode:'text',x,y};
});
listen('touchmove',e=>{
  const g=gesture;if(!g)return;
  if(g.mode==='pinch'){e.preventDefault();if(e.touches.length>1&&g.m.isConnected)pinch(g,e.touches);return}
  if(g.mode==='done'){e.preventDefault();return}
  const dx=e.touches[0].clientX-g.x,dy=e.touches[0].clientY-g.y,far=Math.hypot(dx,dy)>8;
  if(g.mode!=='drag'){if(far){clearTimeout(g.timer);gesture=null}return}
  e.preventDefault();
  if(!g.m.isConnected||!g.moved&&!far)return;
  g.moved=true;placeMenu();float(g.m);place(g.m,g.left+dx,g.top+dy);
});
function finish(e){
  const g=gesture;if(!g)return;
  clearTimeout(g.timer);
  const tapped=e.type==='touchend';
  if(g.mode==='pinch'||g.mode==='done'){
    if(e.cancelable)e.preventDefault();
    if(g.mode==='pinch'&&e.touches.length<2){keep();gesture={mode:'done'}}
    if(!e.touches.length)gesture=null;
    placeMenu();return;
  }
  gesture=null;
  if(g.mode==='text'){if(tapped)selectMedia(null);return}
  if(e.cancelable)e.preventDefault(); // no tap reaches the page, so no keyboard
  if(g.mode==='control'){if(tapped){hideKeyboard();useControl(g.control)}return}
  if(g.mode==='tap'){if(tapped){selectMedia(g.m);hideKeyboard()}return}
  if(g.moved)keep();
  else if(tapped&&g.covered)selectMedia(null);
  placeMenu();
}
listen('touchend',finish);
listen('touchcancel',finish);
document.addEventListener('contextmenu',e=>{if(gesture||e.target.closest('.m'))e.preventDefault()});

// Mouse, for a tablet or desktop-mode screen.
document.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse')return;
  const paper=e.target.closest('.paper');
  if(!paper){if(!e.target.closest('#mediaMenu'))selectMedia(null);return}
  if(!canWrite()||!paper.isContentEditable)return;
  activate(paper);
  const m=mediaAt(paper,e.clientX,e.clientY);
  if(controlAt(m,e.clientX,e.clientY))return;
  if(!m||layer(m)<0&&textAt(paper,e.clientX,e.clientY)){selectMedia(null);return}
  e.preventDefault();selectMedia(m);hideKeyboard();
  const g={m,x:e.clientX,y:e.clientY};grab(g);
  const move=q=>{
    const dx=q.clientX-g.x,dy=q.clientY-g.y;
    if(!canWrite()||!m.isConnected||!g.moved&&Math.hypot(dx,dy)<5)return;
    g.moved=true;float(m);place(m,g.left+dx,g.top+dy);placeMenu();
  };
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);if(g.moved)keep()};
  addEventListener('pointermove',move);addEventListener('pointerup',up);
});
