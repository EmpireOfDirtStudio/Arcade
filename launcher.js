'use strict';
(() => {
  const $=id=>document.getElementById(id),games=Array.isArray(ELSWEYR_GAMES)?ELSWEYR_GAMES:[],container=$('games');
  const entry=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
  const visible=games.filter(g=>g&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(g.slug)&&typeof g.title==='string');
  const cards=visible.map(game=>{
    const card=entry('a','game');card.href='./games/'+game.slug+'/';card.setAttribute('aria-label','Play '+game.title);
    const image=entry('img','art');image.src='./games/'+game.slug+'/cover.png';image.alt='Gameplay from '+game.title;image.width=960;image.height=480;image.loading='lazy';card.append(image);
    const info=entry('div','info'),heading=entry('div','infoline');heading.append(entry('h3','',game.title),entry('span','version','v'+game.version));info.append(heading,entry('p','genre',game.genre),entry('p','description',game.description),entry('span','play','[ PLAY GAME ]'));card.append(info);container.append(card);
    return {card,match:[game.title,game.genre,game.description].join(' ').toLowerCase()};
  });
  $('catalog-count').textContent=cards.length+' '+(cards.length===1?'GAME':'GAMES')+' AVAILABLE';
  $('search-label').hidden=cards.length<5;
  function filter(){const q=$('search').value.trim().toLowerCase();let count=0;for(const item of cards){const show=item.match.includes(q);item.card.hidden=!show;if(show)count++;}$('empty').hidden=count!==0;}
  $('search').addEventListener('input',filter);filter();
})();
