import {MEME_COUNT} from './config.js';
function makeSprite(kind){
 const c=document.createElement('canvas');c.width=72;c.height=72;const g=c.getContext('2d');
 g.imageSmoothingEnabled=false;g.textAlign='center';g.textBaseline='middle';
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 const oval=(x,y,rx,ry,color)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();};
 const label=(text,y,size=13,color='#fff')=>{g.font='900 '+size+'px Impact, Arial Black, Arial, sans-serif';g.lineWidth=3;g.lineJoin='round';g.strokeStyle='#080808';g.strokeText(text,36,y);g.fillStyle=color;g.fillText(text,36,y);};
 const polygon=(points,color)=>{g.fillStyle=color;g.beginPath();for(let i=0;i<points.length;i++){let [x,y]=points[i];if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}g.closePath();g.fill();};
 if(kind===0){ // O RLY? — a deliberately crunchy reaction-image card
  rect(0,0,72,72,'#62717c');for(let y=0;y<72;y+=3){for(let x=0;x<72;x+=3){let v=(x*19+y*31+x*y*7)%37;rect(x,y,3,3,'rgb('+(94+v)+','+(111+v)+','+(119+v)+')');}}
  oval(38,59,28,25,'#aeada6');oval(36,37,28,28,'#edece0');oval(17,41,9,17,'#d8d7cd');oval(54,41,10,16,'#e2e0d7');
  for(let n=0;n<35;n++){let x=13+(n*17)%47,y=21+(n*23)%46;if((x-36)**2+(y-41)**2<650)rect(x,y,3+n%3,1+(n%2),'#a6a6a0');}
  oval(25,33,10,8,'#786e54');oval(48,33,10,8,'#786e54');oval(25,33,6,6,'#e9c94f');oval(48,33,6,6,'#e9c94f');oval(25,33,3,5,'#15171a');oval(48,33,3,5,'#15171a');rect(24,30,2,2,'#fff');rect(47,30,2,2,'#fff');
  polygon([[34,38],[41,38],[37,47]],'#322c28');
  label('O RLY?',59,20);
 }else if(kind===1){ // PBJT: an independently drawn dancing banana sprite
  rect(0,0,72,72,'#1511bc');rect(2,2,68,68,'#7772e8');rect(4,4,64,64,'#080884');
  g.lineWidth=4;g.lineCap='square';g.strokeStyle='#1a1407';g.beginPath();g.moveTo(23,33);g.lineTo(12,24);g.lineTo(15,14);g.moveTo(44,34);g.lineTo(61,23);g.lineTo(58,13);g.moveTo(30,48);g.lineTo(18,62);g.lineTo(9,62);g.moveTo(43,48);g.lineTo(51,59);g.lineTo(62,59);g.stroke();
  polygon([[22,10],[29,8],[31,16],[27,23],[28,32],[35,40],[45,37],[52,25],[58,26],[58,36],[50,48],[38,53],[26,49],[18,39],[15,26],[18,15]],'#171208');
  polygon([[23,13],[28,11],[28,18],[24,26],[26,35],[34,44],[44,42],[53,29],[55,29],[54,38],[46,47],[37,50],[27,46],[20,36],[18,26]],'#ffdc24');
  polygon([[23,20],[20,29],[23,39],[29,45],[35,47],[26,38]],'#fff48b');rect(24,27,4,7,'#101014');rect(34,31,4,6,'#101014');rect(28,39,10,3,'#543309');rect(31,42,5,2,'#543309');
  label('PBJ TIME!',65,12,'#fff448');
 }else if(kind===2){ // Badger / mushroom / snake-era flash cartoons
  rect(0,0,72,72,'#81b1ed');rect(0,43,72,29,'#61a438');rect(0,47,72,5,'#8eca43');
  oval(34,37,22,19,'#4c4540');oval(30,21,16,13,'#242424');oval(43,23,14,12,'#111013');
  polygon([[17,20],[24,9],[31,8],[37,13],[47,10],[56,16],[54,27],[46,34],[30,34],[21,28]],'#ebe9d8');
  polygon([[26,11],[33,11],[37,20],[34,31],[28,29],[25,22]],'#1b191a');polygon([[46,12],[51,15],[49,23],[43,30],[39,29],[42,20]],'#1b191a');
  oval(32,23,2,2,'#fff');oval(44,22,2,2,'#fff');oval(38,33,5,3,'#121213');rect(17,45,9,9,'#282423');rect(41,45,10,9,'#282423');
  rect(60,43,5,12,'#efddbb');oval(62,41,9,5,'#d82e2b');rect(58,38,3,2,'#ffefdf');rect(65,40,3,2,'#ffefdf');
  label('BADGER',61,13);label('BADGER',9,12);
 }else if(kind===3){ // All Your Base: classic game-translation catchphrase, no game asset used
  rect(0,0,72,72,'#090c21');for(let y=4;y<72;y+=5)rect(0,y,72,1,'#142a31');rect(3,4,66,64,'#101d36');g.strokeStyle='#6191b8';g.lineWidth=1;g.strokeRect(4,5,64,62);rect(7,8,58,11,'#1c3161');g.font='bold 7px Courier New';g.fillStyle='#81e9cf';g.fillText('TRANSMISSION',36,14);
  label('ALL YOUR',28,11,'#fff2a1');label('BASE ARE',41,12,'#fff');label('BELONG TO US',55,8,'#fff');
 }else if(kind===4){ // Forum-era "pwned" / 1337 reaction graphic.
  rect(0,0,72,72,'#080808');for(let i=0;i<45;i++){let x=(i*29)%72,y=(i*47)%72;rect(x,y,1+(i%3),1,'#164b19');}
  rect(4,4,64,64,'#102f10');g.strokeStyle='#3ccf52';g.strokeRect(4,4,64,64);g.font='bold 18px Courier New';g.fillStyle='#5aff6d';g.fillText('1337',36,20);
  label('PWNED',42,17,'#60ff5b');label('LOL',59,11,'#a0ff83');
 }else{ // Hampsterdance-style GIF homage.
  rect(0,0,72,72,'#5abcf8');for(let y=0;y<72;y+=8){for(let x=0;x<72;x+=8){if(((x+y)/8)%2===0)rect(x,y,8,8,'#83cefc');}}
  oval(35,42,18,21,'#b6844c');oval(23,20,8,8,'#a16d3e');oval(48,20,8,8,'#a16d3e');oval(23,20,4,4,'#f2ac99');oval(48,20,4,4,'#f2ac99');oval(36,30,20,19,'#dbab74');oval(36,41,13,8,'#fce7bb');oval(26,29,3,4,'#1e1620');oval(46,29,3,4,'#1e1620');oval(36,36,4,3,'#703c4e');rect(33,40,6,5,'#fffce5');oval(20,45,6,10,'#bd8551');oval(52,45,6,10,'#bd8551');oval(26,56,9,5,'#8e603a');oval(47,56,9,5,'#8e603a');label('HAMPSTER',9,11);label('DANCE',64,13);
 }
 return c;
}
export const makeSprites=()=>Array.from({length:MEME_COUNT},(_,kind)=>makeSprite(kind));
