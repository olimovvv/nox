/* Read-only behavioral characterization of public commit a16895e.
   Run with Node >= 20 from a checkout: NOX_SOURCE_DIR=/path/to/checkout node --test baseline.test.cjs
   Never imports the page or networking code. Only the verified pure core modules. */
const assert = require('node:assert/strict');
const {test} = require('node:test');
const path = require('node:path');
const dir = process.env.NOX_SOURCE_DIR || path.resolve(__dirname,'..');
const planner = require(path.resolve(dir,'Deployments/assets/planner-core.js'));
const arcs = require(path.resolve(dir,'Deployments/assets/arcs-core.js'));
const base = '2026-12-25';
const example = {id:'fixture-arc',title:'Test arc',intention:'Learn',start_date:base,duration:7,
 rituals:[{id:'r1',title:'Read'},{id:'r2',title:'Review'}]};
const check=(date,ritual_id,arc_id='fixture-arc')=>({arc_id,date,ritual_id});

test('English quick-add time, date and section',()=>{
 const x=planner.parse('Study tomorrow at 5 pm #math',base);
 assert.deepEqual([x.text,x.date,x.start_time,x.end_time,x.section],['Study','2026-12-26','17:00','17:30','math']);
});
test('Uzbek quick-add time, date, section',()=>{
 const x=planner.parse('Matematika ertaga soat 9:30 #sat',base);
 assert.deepEqual([x.text,x.date,x.start_time,x.end_time,x.section],['Matematika','2026-12-26','09:30','10:00','sat']);
});
test('Russian quick-add time, date, section',()=>{
 const x=planner.parse('Читать завтра в 7 утра #учёба',base);
 assert.deepEqual([x.text,x.date,x.start_time,x.end_time,x.section],['Читать','2026-12-26','07:00','07:30','учёба']);
});
test('explicit date and time interval; Owl',()=>{
 const x=planner.parse('Review 2026-12-29 13:00-14:00 !3owls',base);
 assert.deepEqual([x.text,x.date,x.start_time,x.end_time,x.is_owl],['Review','2026-12-29','13:00','14:00',true]);
});
test('time near midnight never produces an invalid next-day 24:15',()=>{
 const x=planner.parse('Read 23:45',base);assert.equal(x.end_time,null);
});
test('civil date shift across year boundary and rollover',()=>{
 assert.equal(planner.shift('2026-12-31',1),'2027-01-01');
 assert.equal(planner.day(new Date(2026,11,25,2,0),4),'2026-12-24');
});
test('overlap only for actually overlapping times on same day',()=>{
 const a={date:base,start_time:'09:00',end_time:'09:30'};
 assert.equal(planner.overlaps(a,{date:base,start_time:'09:15',end_time:'10:00'}),true);
 assert.equal(planner.overlaps(a,{date:base,start_time:'09:30',end_time:'10:00'}),false);
 assert.equal(planner.overlaps(a,{date:'2026-12-26',start_time:'09:15',end_time:'10:00'}),false);
});
test('Arc validation and duplicate ritual IDs',()=>{
 assert.equal(arcs.validate(example),true);
 assert.equal(arcs.validate({...example,duration:6}),false);
 assert.equal(arcs.validate({...example,rituals:[example.rituals[0],example.rituals[0]]}),false);
});
test('Arc dates handle invalid dates and leap years',()=>{
 assert.ok(Number.isNaN(arcs.ordinal('2026-02-29')));
 assert.equal(arcs.add('2028-02-28',1),'2028-02-29');
});
test('Arc stats deduplicate checks and exclude future, unrelated arc and unrecognized ritual',()=>{
 const r=arcs.stats(example,[check(base,'r1'),check(base,'r1'),check(base,'r2'),check('2026-12-26','r1'),check('2026-12-27','r2'),check(base,'r2','another'),check(base,'bad')],'2026-12-26');
 assert.deepEqual(r.counts,[2,1,0,0,0,0,0]);
 assert.equal(r.done,1);assert.equal(r.completed,3);assert.equal(r.percent,14);assert.equal(r.consistency,75);assert.equal(r.streak,1);
});
test('Arc upcoming, finished and archived statuses',()=>{
 assert.equal(arcs.stats(example,[],'2026-12-24').status,'upcoming');
 assert.equal(arcs.stats(example,[],'2027-01-01').status,'finished');
 assert.equal(arcs.stats({...example,archived:true},[],base).status,'archived');
});
