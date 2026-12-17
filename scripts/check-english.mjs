import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { setup, mapFor, attempt, review, queue, bank } from "../src/levels/english.ts";
const db=new DatabaseSync(":memory:");
db.exec("CREATE TABLE students(id TEXT PRIMARY KEY,name TEXT,section TEXT); INSERT INTO students VALUES('a','A','X'),('b','B','Y')");
setup(db);
setup(db);
const lesson=id=>mapFor(db,"a").find(l=>l.id===id);
assert.equal(attempt(db,"a",{id:"R1",task:0,answer:"He calls",version:0}),null);
let count=0;
function complete(id){
  const l=lesson(id);
  assert.ok(l.open,id);
  const [,,...items]=bank.find(row=>row[0]===l.name);
  for(const [task,[,,choices,key]] of items.entries()){
    const answer=typeof key==="string"?key:choices?choices[key]:"An original response.";
    const body={id,task,version:0,answer};
    const result=attempt(db,"a",body,1000);
    assert.equal(result.state,choices?"passed":"pending");
    assert.equal(attempt(db,"a",body),null);
    if(!choices){
      assert.equal(queue(db,"Y").length,0);
      assert.equal(queue(db,"X").length,1);
      if(id==="F5") assert.equal(lesson("R1").open,true);
      const decision={id,task,student:"a",version:1,pass:true};
      assert.ok(review(db,decision));
      assert.ok(!review(db,decision));
    }
    count++;
  }
  assert.ok(lesson(id).done);
}
for(const id of ["F0","F1","F2","F3","F4"])complete(id);
assert.ok(!lesson("W1").open);
for(let i=1;i<=10;i++)complete("R"+i);
assert.ok(!lesson("W1").open);
complete("F5");
for(let i=1;i<=10;i++)complete("W"+i);
complete("V1");
assert.ok(lesson("V1").tasks.every(t=>t.due));
assert.ok(mapFor(db,"b").every(l=>!l.done));
const submit=(answer,version)=>attempt(db,"b",{id:"F1",task:0,version,answer});
assert.equal(submit("red",0).state,"check");
const fresh=mapFor(db,"b")[1].tasks[0];
assert.equal(fresh.choices,undefined);
assert.equal(fresh.fresh,true);
assert.equal(submit("bike",1).state,"explain");
assert.equal(submit("bike",2).state,"pending");
assert.equal(submit("bike",3),null);
assert.ok(!mapFor(db,"b").find(l=>l.id==="F2").open);
assert.match(queue(db,"Y")[0].prompt.join(" "),/boat/);
assert.ok(review(db,{id:"F1",student:"b",task:0,version:3,pass:false}));
assert.equal(submit("boat because it names a thing",4).state,"pending");
assert.ok(review(db,{id:"F1",student:"b",task:0,version:5,pass:true}));
assert.equal(mapFor(db,"b")[1].tasks[0].state,"passed");
const verb=(answer,version)=>attempt(db,"b",{id:"F1",task:1,answer,version});
assert.equal(verb("Sam",0).state,"check");
assert.equal(verb(" Lands. ",1).state,"passed");
assert.ok(!mapFor(db,"b")[2].open);

// Exercise every recovery prompt, including locked reading units, with a synthetic learner.
db.exec("INSERT INTO students VALUES('c','C','Z')");
for(const l of mapFor(db,"a")){
  for(const t of l.tasks){
    db.prepare("INSERT INTO english_practice VALUES('c',?,?,'passed','',1,0,1)").run(l.id,t.task);
  }
}
let checked=0;
for(const l of mapFor(db,"c")){
  for(const t of l.tasks){
    if(!t.choices) continue;
    const set=state=>db.prepare("UPDATE english_practice SET state=? WHERE student='c' AND lesson=? AND task=?").run(state,l.id,t.task);
    const current=()=>mapFor(db,"c").find(x=>x.id===l.id).tasks[t.task];
    if(t.tiles) assert.notEqual([...t.tiles].reverse().join(" "),"Ben opens the notebook");
    set("practice");
    const next=current();
    assert.ok(next.fresh && !next.choices && !next.tiles && next.scene!==t.scene);
    const body={id:l.id,task:t.task,version:next.version,answer:"unknown"};
    assert.equal(attempt(db,"c",body).state,"explain");
    assert.equal(attempt(db,"c",body),null);
    set("passed");
    checked++;
  }
}
console.log(count,"tasks passed,",checked,"fresh checks verified");


assert.ok(!mapFor(db,"a",1001).find(l=>l.id==="V1").tasks[0].due);
const day=86400000;
const repeat={id:"V1",task:0,answer:"bag",version:1};
assert.equal(attempt(db,"a",repeat,1001),null);
assert.equal(attempt(db,"a",repeat,1000+day).state,"passed");
assert.ok(!mapFor(db,"a",1000+day*3).find(l=>l.id==="V1").tasks[0].due);
assert.ok(mapFor(db,"a",1000+day*4).find(l=>l.id==="V1").tasks[0].due);
// Simulate an upgrade and a restart. Only pre-upgrade completions are grandfathered.
db.exec("DROP TABLE english_f1_legacy; UPDATE english_practice SET state='new' WHERE student='a' AND lesson='F1' AND task=0; DELETE FROM english_practice WHERE student='c' AND lesson='F1' AND task>=3");
setup(db);
assert.equal(mapFor(db,"c")[1].tasks.length,3);
assert.ok(mapFor(db,"c")[2].open);
db.exec("UPDATE english_practice SET state='passed' WHERE student='a' AND lesson='F1' AND task=0; DELETE FROM english_practice WHERE student='a' AND lesson='F1' AND task>=3");
setup(db);
assert.equal(mapFor(db,"a")[1].tasks.length,6);
assert.ok(!mapFor(db,"a")[2].open);
db.close();
