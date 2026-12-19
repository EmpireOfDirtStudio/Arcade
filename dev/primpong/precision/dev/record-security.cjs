'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8'),script=id=>html.match(new RegExp('<script id="'+id+'">([\\s\\S]*?)<\\/script>'))[1];
const ctx={};vm.createContext(ctx);vm.runInContext(script('rules'),ctx);const R=ctx.PrimRecords;
const entry={name:'Porter',won:7,conceded:2,rally:13,hits:6,attempts:8,mode:'rhythm',rule:'seven',reason:'seven',track:'Example',arcade:12345,combo:3};
assert.equal(R.cleanName('  ｐｏｒｔｅｒ  '),'porter');
for(const n of ['Porter Wex','Åsa','ユーザー','O’Neil','Mike_B.','1-800'])assert.equal(R.cleanName(n),n);
for(const n of ['<img src=x>', '<script>', 'javascript:alert(1)', 'A\u202eBC','A\u200bB','A\nB','a'.repeat(21),'','  ','___','  <b>  ',{},null]){assert.equal(R.cleanName(n),'');assert.equal(R.clean({...entry,name:n}),null);}
for(const x of [Infinity,NaN,-1,999999999999999,1.5,'12345'])assert.equal(R.clean({...entry,arcade:x}),null);
assert.equal(R.clean({...entry,hits:100}),null);assert.equal(R.clean({...entry,won:8}),null);
const entries=[entry,{...entry,name:'PORTER',arcade:100},{...entry,name:'visitor',arcade:20000},...Array.from({length:8},(_,i)=>({...entry,name:'guest'+i,arcade:i}))];
const top=R.top(entries);assert.equal(top.length,5);assert.equal(top[0].name,'visitor');assert.equal(top[1].name,'Porter');assert.equal(top.filter(x=>x.name.toLowerCase()==='porter').length,1);
const poisoned=JSON.parse('{"name":"Safe","won":7,"conceded":2,"rally":13,"hits":6,"attempts":8,"mode":"rhythm","rule":"seven","reason":"seven","track":"<img src=x>","arcade":12345,"combo":3,"__proto__":{"polluted":true},"extra":"bad"}');
const cleaned=R.clean(poisoned);assert.equal(cleaned.track,'<img src=x>');assert(!Object.hasOwn(cleaned,'__proto__'));assert(!Object.hasOwn(cleaned,'extra'));assert.equal({}.polluted,undefined);
const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)};
for(const raw of ['[garbage', 'a'.repeat(33000),'{}', JSON.stringify([{...entry,name:'<img>'}])]){disk.set(R.KEY,raw);assert.equal(R.read(storage).rows.length,0);assert.equal(R.read(storage).persistent,true);}
assert.equal(R.read({getItem(){throw Error('blocked')}}).persistent,false);
assert.equal(R.save(storage,[],entry).rows[0].name,'Porter');assert.equal(R.read(storage).rows[0].arcade,12345);
const app=script('app');assert.match(app,/td\.textContent=x/);assert.match(app,/RecordRules\.cleanName\(\$\('record-name'\)\.value\)/);
assert(!/\.innerHTML\s*=/.test(app));
const csp=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];for(const match of html.matchAll(/<script id="[^"]+">([\s\S]*?)<\/script>|<style>([\s\S]*?)<\/style>/g))assert(csp.includes("'sha256-"+crypto.createHash('sha256').update(match[1]||match[2]).digest('base64')+"'"));
assert(csp.includes("connect-src 'none'")&&csp.includes("object-src 'none'")&&!csp.includes("'unsafe-inline'"));
console.log('PASS name input, spoof controls, numeric corruption, deduplication, top-five limit, storage corruption/recovery, explicit schema, safe text sink, and CSP hashes.');
