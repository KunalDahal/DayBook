# Adding a theme

1. Copy `app/src/main/assets/daybook/themes/cipla-cat.css` to `themes/<id>.css` and change the values. `<id>` uses lowercase letters, numbers and hyphens.
2. Add `{id:'<id>',name:'<Name>',css:'themes/<id>.css'}` to `THEMES` in `themes.js`.

The theme stylesheet loads last, so it can override any rule. Many colours are still written directly in the other stylesheets and in the SVG drawings, and the Android status bar colours are in `res/values/values.xml`. A theme that changes the whole look (such as dark mode) needs overrides for those too.
