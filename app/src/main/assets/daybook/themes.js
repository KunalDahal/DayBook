'use strict';
// To add a theme: add themes/<id>.css and one line here. See docs/THEMES.md.
const THEMES=[{id:'cipla-cat',name:'cipla-cat',css:'themes/cipla-cat.css'}];
const themeOf=id=>THEMES.find(t=>t.id===id)||THEMES[0];
const themeName=id=>themeOf(id).name;
function applyTheme(id){
  document.querySelector('#theme').href=themeOf(id).css;
  document.documentElement.dataset.theme=themeOf(id).id;
}
