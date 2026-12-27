const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','Deployments');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const css=read('assets/workspace.css');
const night=css.slice(css.indexOf('/* NOX / Nightfall'));
const light=night.match(/\.light\s*\{([^}]+)\}/)[1];
const dark=night.match(/:root\s*\{([^}]+)\}/)[1];
const values=s=>Object.fromEntries([...s.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\b/g)].map(([,k,v])=>[k,v]));
const lum=h=>[.2126,.7152,.0722].reduce((sum,w,i)=>{const n=parseInt(h.slice(i*2+1,i*2+3),16)/255;return sum+w*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)},0);
const ratio=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
for(const [name,source] of [['dark',dark],['light',light]])test(name+' palette: all standard text on each primary surface meets 4.5:1',()=>{
 const t=values(source);
 for(const fg of ['--t1','--t2','--t-cap'])for(const bg of ['--bg','--s1','--s2','--s3']){
   assert.ok(ratio(t[fg],t[bg])>=4.5,fg+' on '+bg);
 }
});
test('theme keeps runtime accent and semantic colors',()=>{
 for(const source of [dark,light])assert.doesNotMatch(source,/--(?:acc|acc-d|on-accent|red|orange|blue|purple)\s*:/);
});
test('polish is loaded through existing local stylesheet and available offline',()=>{
 assert.match(read('index.html'),/href="assets\/workspace\.css"/);
 assert.match(read('sw.js'),/nox-v10-nightfall/);
 assert.match(read('sw.js'),/\/assets\/workspace\.css/);
});
test('all four legal pages retain shared stylesheet',()=>{
 for(const file of ['terms.html','privacy.html','refund.html','ownership.html'])
  assert.match(read(file),/assets\/legal\.css/);
});
test('focus and reduced-motion rules are available',()=>{
 assert.match(night,/:focus-visible/);
 assert.match(night,/prefers-reduced-motion:reduce/);
 assert.match(night,/@media\(max-width:760px\)/);
});
test('only existing local CSS assets, no added external fetch',()=>{
 for(const source of [night,read('assets/legal.css').split('/* Nightfall:')[1]])assert.doesNotMatch(source,/@import|url\s*\(/);
});
