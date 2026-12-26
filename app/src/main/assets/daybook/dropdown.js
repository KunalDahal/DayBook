'use strict';
// The desktop web view is drawn off screen, so Chromium's own <select> popup
// (a separate native window) never shows. This draws the list inside the page.
// The <select> stays the source of truth: values, FormData and change events work as before.
(()=>{
  let menu=null,owner=null,active=-1,typed='',typedAt=0,swallow=false;
  const usable=el=>el instanceof HTMLSelectElement&&!el.disabled&&!el.multiple&&el.size<2;
  // Close if a re-render removes the select underneath an open list.
  const watcher=new MutationObserver(()=>{if(owner&&!owner.isConnected)close()});

  function close(){
    if(!menu)return;
    watcher.disconnect();
    menu.remove();
    owner.removeAttribute('aria-expanded');
    owner.removeAttribute('aria-activedescendant');
    menu=owner=null;
    typed='';
  }
  function highlight(i,scroll=true){
    const row=menu.children[i];
    if(!row||owner.options[i].disabled)return;
    menu.children[active]?.classList.remove('on');
    active=i;
    row.classList.add('on');
    owner.setAttribute('aria-activedescendant',row.id);
    if(scroll)row.scrollIntoView({block:'nearest'});
  }
  function choose(i){
    const el=owner;
    close();
    if(!el?.isConnected||el.disabled||!el.options[i]||el.options[i].disabled||el.selectedIndex===i)return;
    el.selectedIndex=i;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function place(){
    const r=owner.getBoundingClientRect(),gap=6,edge=8;
    menu.style.minWidth=r.width+'px';
    const below=innerHeight-r.bottom-gap-edge,above=r.top-gap-edge;
    const want=Math.min(menu.scrollHeight+2,320);
    const up=below<want&&above>below;
    const height=Math.min(want,Math.max(up?above:below,80));
    menu.style.maxHeight=height+'px';
    menu.style.top=(up?r.top-gap-height:r.bottom+gap)+'px';
    menu.style.left=Math.max(edge,Math.min(r.left,innerWidth-menu.offsetWidth-edge))+'px';
  }
  function open(el){
    close();
    owner=el;
    menu=document.createElement('div');
    menu.className='picklist';
    menu.setAttribute('role','listbox');
    menu.setAttribute('aria-label',el.getAttribute('aria-label')||el.name||'Options');
    Array.from(el.options).forEach((option,i)=>{
      const row=document.createElement('div');
      row.id='pick'+i;
      row.className='pick';
      row.textContent=option.textContent;
      row.setAttribute('role','option');
      row.setAttribute('aria-selected',String(i===el.selectedIndex));
      if(option.disabled)row.setAttribute('aria-disabled','true');
      row.onpointermove=()=>{if(active!==i)highlight(i,false)};
      row.onclick=()=>choose(i);
      menu.append(row);
    });
    // A modal dialog sits above the rest of the page, so its lists must live inside it.
    (el.closest('dialog')||document.body).append(menu);
    el.setAttribute('aria-expanded','true');
    place();
    active=-1;
    highlight(Math.max(0,el.selectedIndex));
    watcher.observe(document.body,{childList:true,subtree:true});
  }

  addEventListener('mousedown',e=>{
    swallow=false;
    if(menu?.contains(e.target)){
      // Keep focus and the journal's text selection; the list's own scrollbar must still drag.
      if(e.target!==menu)e.preventDefault();
      return;
    }
    const select=e.target.closest?.('select');
    if(e.button===0&&usable(select)){
      e.preventDefault();
      if(owner===select)return close();
      // Toolbar lists leave the caret in the journal so formatting still applies to it.
      if(!select.closest('.toolbox'))select.focus({preventScroll:true});
      return open(select);
    }
    if(!menu)return;
    // Clicking a dialog's backdrop first closes only the list, not the whole dialog.
    swallow=e.target.tagName==='DIALOG';
    close();
  },true);

  addEventListener('click',e=>{
    if(swallow){swallow=false;e.stopPropagation()}
  },true);

  addEventListener('keydown',e=>{
    if(!menu){
      if(usable(e.target)&&!e.ctrlKey&&!e.metaKey&&['Enter',' ','ArrowDown','ArrowUp','F4'].includes(e.key)){
        e.preventDefault();e.stopPropagation();open(e.target);
      }
      return;
    }
    if(e.ctrlKey||e.metaKey||e.key==='Tab')return close();
    const last=owner.options.length-1;
    const moves={ArrowDown:active+1,ArrowUp:active-1,PageDown:active+8,PageUp:active-8,Home:0,End:last};
    if(e.key==='Escape')close();
    else if(e.key==='Enter'||e.key===' ')choose(active);
    else if(e.key in moves)highlight(Math.max(0,Math.min(last,moves[e.key])));
    else if(e.key.length===1){
      typed=(Date.now()-typedAt>700?'':typed)+e.key.toLowerCase();
      typedAt=Date.now();
      const found=Array.from(owner.options).findIndex(o=>o.textContent.trim().toLowerCase().startsWith(typed));
      if(found>=0)highlight(found);
    }else return;
    e.preventDefault();e.stopPropagation();
  },true);

  addEventListener('scroll',e=>{if(menu&&!menu.contains(e.target))close()},true);
  addEventListener('close',close,true);
  addEventListener('resize',close);
  addEventListener('blur',close);
})();
