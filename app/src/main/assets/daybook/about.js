'use strict';
paths.info='M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7h.1';
function about(){
  const shots=[['today','Today'],['calendar','Calendar'],['journal','Journal'],['insights','Insights'],['books','Books']]
    .map(([f,t])=>'<figure><img loading="lazy" src="about/'+f+'.webp" alt="'+t+' screen"><figcaption>'+t+'</figcaption></figure>').join('');
  return intro('About')+'<div class="stack about"><section class="card center"><img class="aboutLogo" src="logo.png" alt=""><h2>Daybook</h2><small>Version '+esc(Native.version())+'</small>'+
    '<p>A private diary that stays on your phone. Write your journal, check in with your mood, track water, habits and expenses, keep your books and shows, and seal letters to your future self.</p></section>'+
    '<section class="card center"><small>Developer</small><h2>Kunal Dahal</h2></section>'+
    '<section class="card center"><small>License</small><h2>MIT</h2><p>Open source. Copyright © 2026 Kunal Dahal.</p></section>'+
    '<section class="card"><h2>A look inside</h2><div class="shots">'+shots+'</div></section></div>';
}
