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
assert.equal(submit("red",0).state,"retry");
assert.equal(submit("bike",1).state,"practice");
assert.equal(submit("bike",2).state,"passed");
console.log(count,"tasks passed");


assert.ok(!mapFor(db,"a",1001).find(l=>l.id==="V1").tasks[0].due);
const day=86400000;
const repeat={id:"V1",task:0,answer:"bag",version:1};
assert.equal(attempt(db,"a",repeat,1001),null);
assert.equal(attempt(db,"a",repeat,1000+day).state,"passed");
assert.ok(!mapFor(db,"a",1000+day*3).find(l=>l.id==="V1").tasks[0].due);
assert.ok(mapFor(db,"a",1000+day*4).find(l=>l.id==="V1").tasks[0].due);
db.close();
