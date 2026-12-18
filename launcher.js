'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const games=typeof ELSWEYR_GAMES!=='undefined'&&Array.isArray(ELSWEYR_GAMES)?ELSWEYR_GAMES:[];
  const container=$('games'), seen=new Set();
  const entry=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
  const visible=games.filter(g=>{
    if(!g||typeof g.slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(g.slug)||seen.has(g.slug)||!['title','version','genre','description'].every(k=>typeof g[k]==='string'&&g[k].trim()))return false;
    seen.add(g.slug);return true;
  });
  const cards=visible.map(game=>{
    const card=entry('a','game');card.href='./games/'+game.slug+'/';card.setAttribute('aria-label','Play '+game.title);
    const image=entry('img','art');image.src='./games/'+game.slug+'/cover.png'+(typeof game.coverRevision==='string'&&/^[a-z0-9-]+$/.test(game.coverRevision)?'?v='+game.coverRevision:'');image.alt=(game.coverRevision?'Cover artwork for ':'Gameplay from ')+game.title;image.width=960;image.height=480;image.loading='lazy';image.decoding='async';
    image.addEventListener('error',()=>{image.hidden=true;card.classList.add('missing-art');},{once:true});
    card.append(image);
    const info=entry('div','info'),heading=entry('div','infoline');heading.append(entry('span','version',game.version),entry('h3','',game.title));info.append(heading,entry('p','genre',game.genre),entry('p','description',game.description),entry('span','play','PLAY GAME'));card.append(info);container.append(card);
    return {card,match:[game.title,game.version,game.genre,game.description].join(' ').toLowerCase()};
  });
  if(!cards.length)return; // Keep direct fallback links if the catalog is missing or invalid.
  $('fallback').hidden=true;
  $('catalog-count').textContent=cards.length+' '+(cards.length===1?'GAME':'GAMES')+' AVAILABLE';
  $('search-label').hidden=cards.length<5;
  function filter(){const q=$('search').value.trim().toLowerCase();let count=0;for(const item of cards){const show=item.match.includes(q);item.card.hidden=!show;if(show)count++;}$('empty').hidden=count!==0;}
  $('search').addEventListener('input',filter);filter();
})();
