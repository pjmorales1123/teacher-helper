import { randomInt } from "node:crypto";
import type { Db } from "../db/connection.ts";
type Item = [string,string,string[]?,(number|string)?,string?];
export const bank: [string,string,...Item[]][] = [
["F0 · Sounds and words (optional)","Say the sounds slowly, then blend them. Try /m/ /a/ /p/ → map.",["🎒","Blend /b/ /a/ /g/. Which word fits?",["bat","bag","big"],1,"Listen for the final /g/."],["🖊️","Which word starts like paper?",["pen","ten","hen"],0,"Say the first sound of paper."],["Read the words aloud.","Which word rhymes with hat?",["hot","hit","mat"],2,"Keep the ending sound in hat."]],
["F1 · What words do","A noun names someone or something. A verb can show action. An adjective describes a noun.",["🚲  A red bike stops.","Which word names a thing?",["red","bike","stops"],1,"What can you ride?"],["🏃  Sam runs home.","Which word shows action?",["runs","Sam","home"],0,"What does Sam do?"],["A heavy box falls.","Which word describes the box?",["box","falls","heavy"],2,"Which word tells you what the box is like?"],
  ["The sky darkens. Vendors cover their baskets.","Which noun names the people in the market?",["Vendors","baskets","cover","sky"],0,"Look for the people who sell things."],
  ["Rain hits the roof. A cyclist shelters under a tree.","Which verb tells what the cyclist does?",["Rain","hits","cyclist","shelters"],3,"Find the action in the second sentence."],
  ["The rain stops. A silver jeepney passes the stalls.","Which adjective helps you picture the jeepney?",["passes","silver","stalls","jeepney"],1,"Look for a color word."]],
["F2 · Who and what happens","In “Mia smiles,” Mia is the subject. The rest tells us what she does. “Mia is ready” tells us how she is.",["The bus stops outside.","Which words name the subject?",["outside","stops","The bus"],2,"What stops?"],["Two players are tired.","What do we learn about the players?",["are tired","Two","players"],0,"Look for the words that tell how they feel."],["The school gate …","Finish the idea.",["near the road","opens at six","and the fence"],1,"Which ending tells what happens?"],["Ben has a notebook. What happens next?","Arrange the words.",[],"Ben opens the notebook","Start with Ben."]],
["F3 · Borrow and return","Borrow means take something with permission for a while. Return means give it back. From tells us the source. To tells us the receiver.",["📚  You need a book for one day.","May I ___ this book?",["keep forever","borrow","return"],1,"You plan to give it back."],["🖊️  You finish using a friend’s pen.","What should you do now?",["return it","borrow it","sell it"],0,"It belongs to your friend."],["I borrowed a ruler from Jay.","I will return it ___ Jay.",["under","from","to"],2,"Jay will receive the ruler."]],
["F4 · Short stories","Read once for the event. Read again to find words that support your answer.",["Lina borrows a ball from Kit. After practice, she returns it.","What does she give back?",["A bag","A ball","A book"],1,"Find the thing Lina borrowed."],["Rain starts. Dan borrows an umbrella. He walks home under it.","Why does Dan borrow it?",["To play","To carry books","To stay dry"],2,"What happened just before he borrowed it?"],["Jo finds a pencil. He asks whose it is. Pia raises her hand. Jo returns the pencil to her.","Who receives the pencil?",["Pia","Jo","The teacher"],0,"Who does her refer to?"]],
["F5 · Write two connected sentences","Model — I borrowed a pen. I returned it after class. Name the person or thing clearly and tell what happened next.",["🎒  📚","Write about packing for school and leaving home."],["🌧️  ☂️","Tell what happens when rain starts and a friend offers help."],["Think of something you borrowed.","What did you borrow? How did you give it back?"]],
["R1 · Stories and notices","For a story, follow the people. For a notice, find the action, place and time.",["Nico runs to the gym. His team has already left. He calls the coach.","What happens last?",["He runs","He calls","The team leaves"],1,"Read the last sentence."],["Library notice — Return books to the front desk before noon on Friday.","Where should books go?",["Front desk","Gym","Classroom"],0,"Look for the place after to."],["Club update — The court is wet. Practice moves to the gym at four.","Why did practice move?",["The gym closed","The coach left","The court is wet"],2,"Find the reason in the first sentence."]],
["W1 · Write for a reader","Write two complete sentences. Give the reader enough detail to act. Check capitals and punctuation.",["A classmate missed the club meeting.","Tell them where and when to meet next time."],["Your friend lent you a book.","Thank your friend and explain when you will return it."],["Practice has moved indoors.","Write a notice explaining the change and the reason."]],
["W2 · Subject–verb agreement","One player runs. Two players run. In the simple present, add -s to most action verbs after he, she, it or one named person.",["One student ___ a book.","Choose the verb.",["borrow","borrows"],1,"One student works like she or he."],["The players ___ early.","Choose the verb.",["arrive","arrives"],0,"More than one player arrives."],["My friend carries a bag. My friends …","Write both sentences. Finish the second with the correct verb form."]],
["R2 · Sequence","Follow time words.",["I washed the rice before I cooked it.","What came first?",["Washing","Cooking"],0,"Follow time words."],["First put in the battery. Then press Start.","What comes last?",["Insert the battery","Press Start"],1,"Follow time words."]],
["R3 · Main ideas","Choose the idea that covers every detail.",["Luz shares her lunch, lends pens and helps new students.","What describes Luz?",["Hungry","Helpful"],1,"Choose the idea that covers every detail."],["Trees cool streets and shelter birds.","What is the topic?",["Benefits of trees","Street names"],0,"Choose the idea that covers every detail."]],
["R4 · Cause and effect","Ask why something happened.",["The river rose, so the coach cancelled practice.","Why cancel?",["Rising water","Late players"],0,"Ask why something happened."],["The printer stopped because it ran out of paper.","What caused the stop?",["No power","No paper"],1,"Ask why something happened."]],
["R5 · Inference","Combine clues with what you know.",["Jo rereads his lines. His hands shake as the curtain opens.","How might Jo feel?",["Bored","Nervous"],1,"Combine clues with what you know."],["The path is muddy. Umbrellas drip by the door.","What likely happened?",["Rain","A blackout"],0,"Combine clues with what you know."]],
["R6 · Text types","Notice how a text is organized.",["Once a moonbeam fell into a fishing boat and asked for a ride.","What kind of text is this?",["Fantasy","Report"],0,"Notice how a text is organized."],["Evaporation occurs when liquid turns into gas.","What is the writer doing?",["Telling a legend","Explaining"],1,"Notice how a text is organized."]],
["R7 · Purpose","Look for the action the writer wants.",["Join our cleanup this Saturday! Bring a friend.","What is the goal?",["Report results","Recruit volunteers"],1,"Look for the action the writer wants."],["Bus fares increased by two pesos on Monday.","What is the purpose?",["Inform","Entertain"],0,"Look for the action the writer wants."]],
["R8 · Evidence","Match each claim to a checkable detail.",["The library is busier. Visits rose from 40 to 75.","What supports the claim?",["Visit counts","Room color"],0,"Match each claim to a checkable detail."],["A post says classes are cancelled but gives no date.","What should you check?",["Number of likes","Current school notice"],1,"Match each claim to a checkable detail."]],
["R9 · Compare sources","Identify agreement and disagreement.",["Ana wants longer breaks. Ben prefers shorter breaks. Both want a shaded court.","What do both support?",["Longer breaks","Shade"],1,"Identify agreement and disagreement."],["A survey reports 30 cyclists. A guard counted 20 today.","What matters before comparing?",["When each count was taken","The color of the gate"],0,"Identify agreement and disagreement."]],
["R10 · Evaluate conclusions","Ask what the evidence can actually show.",["Five club members enjoy chess. Max says everyone in school loves chess.","What limits his conclusion?",["A small group","The game rules"],0,"Ask what the evidence can actually show."],["A garden grew after both sunlight and watering increased.","Can we isolate the effect of water?",["Yes, only water changed","No, both changed"],1,"Ask what the evidence can actually show."]],
["W3 · Time","Use past forms for finished events and will for future plans.",["Describe yesterday’s practice.","Write and revise your response."],["Explain tomorrow’s plan.","Apply the same skill in a new context."]],
["W4 · Details","Add where, when or how.",["Describe a crowded canteen.","Write and revise your response."],["Describe a quiet library.","Apply the same skill in a new context."]],
["W5 · Join ideas","Because gives a reason. But shows contrast.",["Explain why you stayed home.","Write and revise your response."],["Contrast two hobbies.","Apply the same skill in a new context."]],
["W6 · Clear references","Use a pronoun only when the reader can tell who it means.",["Rewrite clearly. Kim met Luz. She brought lunch. Choose who brought it.","Write and revise your response."],["Introduce two teammates and describe what each did.","Apply the same skill in a new context."]],
["W7 · Paragraphs","Start with a main idea. Add two supporting details and a closing thought.",["Explain a good study habit.","Write and revise your response."],["Describe a safe route to school.","Apply the same skill in a new context."]],
["W8 · Organize events","Set the scene, show a problem and explain the outcome.",["Tell about missing a ride.","Write and revise your response."],["Describe solving a group problem.","Apply the same skill in a new context."]],
["W9 · Support a claim","State a position, quote a relevant number and explain why it matters.",["Should the library open earlier? 24 of 30 surveyed students arrive before opening.","Write and revise your response."],["Should the club add a meeting? 12 of 20 members missed the only available time.","Apply the same skill in a new context."]],
["W10 · Revise an argument","Draft two paragraphs. Consider another view, then revise for clarity and evidence.",["Propose a reading period. Ten of 15 classmates support it. Others need homework time.","Write and revise your response."],["Propose a school garden. Two classes can help but summer watering is unresolved.","Apply the same skill in a new context."]],
["V1 · Everyday words","Read the picture, then use the word in context.",["🎒","Choose the matching word.",["bag","desk"],0,"Try bag."],["📗","Choose the matching word.",["bag","book"],1,"Try book."],["🔑","Choose the matching word.",["key","cup"],0,"Try key."],["🌧️","Choose the matching word.",["sun","rain"],1,"Try rain."],["☂️","Choose the matching word.",["umbrella","hat"],0,"Try umbrella."],["🚌","Choose the matching word.",["bike","bus"],1,"Try bus."],["🪑","Choose the matching word.",["chair","table"],0,"Try chair."],["✏️","Choose the matching word.",["pen","pencil"],1,"Try pencil."],["📏","Choose the matching word.",["ruler","paper"],0,"Try ruler."],["🕒","Choose the matching word.",["gate","clock"],1,"Try clock."],["I put my lunch ___ my bag.","Choose the matching word.",["in","from"],0,"Try in."],["I was late ___ the bus broke down.","Choose the matching word.",["but","because"],1,"Try because."]]
];
// A fresh, constructed response after a hint. These answers stay on the server.
type Check = [scene:string, prompt:string, answer:string];
const checks:Record<string,Check[]> = {
  F0:[
    ["Blend /s/ /a/ /t/.","Type the word.","sat"],
    ["Sun, hat, bag","Which word starts like sand?","sun"],
    ["Log, pen, tap","Which word rhymes with dog?","log"]
  ],
  F1:[
    ["A small boat floats.","Type the noun that names a thing.","boat"],
    ["A bird lands beside us.","Type the action verb.","lands"],
    ["The narrow path bends.","Which adjective describes the path?","narrow"],
    ["A whistle blows. Players gather.","Type the noun that names the people.","players"],
    ["The gate opens. A driver waves.","What does the driver do? Copy the verb.","waves"],
    ["Two carts arrive. A blue cart stops.","Which word tells the color of the cart?","blue"]
  ],
  F2:[
    ["Children sing outside.","Who sings? Copy the subject.","children"],
    ["The rooms are empty.","Copy the two words that tell us about the rooms.","are empty"],
    ["A bell ___ at noon. (rings / near / the)","Type the word that completes the sentence.","rings"],
    ["school / to / walks / Ana","Write the sentence starting with Ana. Use every word.","Ana walks to school"]
  ],
  F3:[
    ["You need a classmate’s eraser for a minute.","May I ___ your eraser? Use borrow or return.","borrow"],
    ["You finished reading a library book.","I will ___ it today. Use borrow or return.","return"],
    ["You lent me a ball.","I gave it back ___ you. Type the missing preposition.","to"]
  ],
  F4:[
    ["Leo borrows a helmet. He wears it on his ride and gives it back.","What did Leo give back? Type one noun.","helmet"],
    ["The sun is bright. Sol puts on a hat to shade her eyes.","What does she want to shade? Copy one word.","eyes"],
    ["Nina drops a coin. Roy picks it up and hands it to her.","Who gets the coin back?","Nina"]
  ],
  R1:[
    ["I pack lunch. I lock the door. I wave to Dad.","What do I do last? Copy the verb.","wave"],
    ["Meeting on Tuesday at noon in the canteen.","Where will we meet? Type one noun.","canteen"],
    ["Flooding closed the road, so deliveries will arrive late.","What closed the road? Copy one word.","flooding"]
  ],
  W2:[
    ["My brother ___ home. (walk / walks)","Type the correct verb.","walks"],
    ["The girls ___ volleyball. (play / plays)","Type the correct verb.","play"]
  ],
  R2:[
    ["I switched off the fan after I packed my bag.","What did I pack before switching off the fan? Type one noun.","bag"],
    ["Wash the fruit. Slice it. Serve it cold.","Copy the final action verb.","serve"]
  ],
  R3:[
    ["Ali checks every figure and reads each line twice.","Which fits both details? Careful or careless?","careful"],
    ["Walking saves money and keeps us fit.","Type the activity with both benefits.","walking"]
  ],
  R4:[
    ["Smoke filled the hall, so we moved outside.","What filled the hall? Copy the cause in one word.","smoke"],
    ["The plant wilted because it lacked water.","What did it lack? Type one word.","water"]
  ],
  R5:[
    ["Mia yawns and struggles to keep her eyes open.","How does she probably feel? Tired or angry?","tired"],
    ["Leaves fly sideways and flags stretch out.","Which fits the clues? Wind or fog?","wind"]
  ],
  R6:[
    ["The river whispered a secret to a talking stone.","Type fantasy or report.","fantasy"],
    ["To fold a fan, make small folds in opposite directions.","Type instructions or legend.","instructions"]
  ],
  R7:[
    ["Please donate a book to our reading corner!","Copy the verb for the requested action.","donate"],
    ["The clinic opens at eight on weekdays.","Type inform or persuade.","inform"]
  ],
  R8:[
    ["Attendance improved from 18 to 27 students.","Type the new attendance figure in digits.","27"],
    ["A rumor says the game moved. The coach posts an updated schedule.","Which should you check? Rumor or schedule?","schedule"]
  ],
  R9:[
    ["Jo wants morning art classes. Rei wants evening art classes.","Which subject do both want? Type one word.","art"],
    ["One count covers June. Another covers July.","Which differs? Month or location?","month"]
  ],
  R10:[
    ["Three swimmers prefer mangoes. A reporter says every athlete does.","Which group was actually asked? Swimmers or athletes?","swimmers"],
    ["Scores rose after tutoring began and tests became shorter.","Besides tutoring, what changed? Test length or class size? Type length or size.","length"]
  ],
  V1:[
    ["I carry books in a b__ on my back.","Complete and type the whole word.","bag"],
    ["I read a b___ with many pages.","Type the whole word.","book"],
    ["I unlock a door with a k__.","Type the whole word.","key"],
    ["Drops of water fall from clouds. It is r___.","Type the whole word.","rain"],
    ["Open an u_______ to stay dry in the rain.","Type the whole word.","umbrella"],
    ["Many passengers ride the school b__.","Type the whole word.","bus"],
    ["Pull up a c____ and sit down.","Type the whole word.","chair"],
    ["I sharpen my p_____ before drawing.","Type the whole word.","pencil"],
    ["I measure a line with a r____.","Type the whole word.","ruler"],
    ["The wall c____ shows the time.","Type the whole word.","clock"],
    ["The coins are inside the box.","The coins are ___ the box. Type a two-letter word.","in"],
    ["Rain is the reason we stopped.","We stopped ___ it rained. Use because or but.","because"]
  ]
};
function checkFor(id:string, task:number):Check {
  const form=checks[id]?.[task];
  if(!form) throw new Error("Missing independent check for "+id+"/"+task);
  return form;
}
function normalized(value:string){
  return value.trim().toLowerCase().replace(/[.!?]+$/, "").replace(/\s+/g," ");
}
function shuffled(words:string[]){
  const result=[...words];
  for(let i=result.length-1;i>0;i--){
    const j=randomInt(i+1);
    [result[i],result[j]]=[result[j]!,result[i]!];
  }
  return result;
}
function tilesFor(key:string){
  const words=key.split(" ");
  const reverse=[...words].reverse().join(" ");
  const tiles=shuffled(words);
  if(tiles.join(" ")===key || tiles.join(" ")===reverse) tiles.push(tiles.shift()!);
  return tiles;
}
const catalog = bank.map(([name,tip,...items])=>({id:name.split(" ")[0]!,name,tip,items}));
export function setup(db:Db){
  db.exec(`CREATE TABLE IF NOT EXISTS english_practice(
    student TEXT REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    lesson TEXT, task INTEGER, state TEXT, response TEXT, version INTEGER, due INTEGER, box INTEGER,
    PRIMARY KEY(student,lesson,task))`);
  // Preserve existing completions without crediting any new task.
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='english_f1_legacy'").get()){
    db.exec(`SAVEPOINT expand_f1;
      CREATE TABLE english_f1_legacy(
        student TEXT PRIMARY KEY REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE);
      INSERT INTO english_f1_legacy SELECT student FROM english_practice
        WHERE lesson='F1' AND state='passed' AND task BETWEEN 0 AND 2
        GROUP BY student HAVING COUNT(*)=3;
      RELEASE expand_f1;`);
  }
}
export function mapFor(db:Db, student:string, now=Date.now()){
  const rows=db.prepare("SELECT * FROM english_practice WHERE student=?").all(student);
  const prior=db.prepare("SELECT 1 FROM english_f1_legacy WHERE student=?").get(student);
  const list=catalog.map(({id,name,tip,items})=>{
    const tasks=(id==="F1" && prior ? items.slice(0,3) : items).map(([scene,prompt,choices,key],task)=>{
      const row=rows.find(r=>r.lesson===id && r.task===task);
      const box=Number(row?.box??0);
      const state=String(row?.state ?? "new");
      // Older retry/practice rows also need a new question. Never expose its key.
      const fresh=!!choices && ["retry","practice","check"].includes(state);
      const explain=!!choices && ["explain","pending","revise"].includes(state);
      if(fresh || explain){
        [scene,prompt]=checkFor(id,task);
        if(explain) prompt+=" Give your answer and explain your thinking for your teacher.";
      }
      return {box,scene,prompt,fresh,explain,
        choices:!fresh && !explain && choices ? shuffled(choices) : undefined,
        tiles:!fresh && !explain && typeof key==="string"?tilesFor(key):undefined,
        task,state,version:Number(row?.version??0),response:String(row?.response??""),
        due:state==="passed" && id.startsWith("V") && Number(row?.due)<=now};
    });
    return {id,name,tip,tasks,done:tasks.every(t=>t.state==="passed")};
  });
  return list.map(l=>{
    const n=Number(l.id.slice(1)), strand=l.id[0]!;
    const needs=strand==="V" || (strand==="F" && n<=1) ? "" :
      n===1 ? (strand==="R"?"F4":"F5") : strand+(n-1);
    return {...l,needs,open:!needs || list.some(x=>x.id===needs && x.done)};
  });
}
export function attempt(db:Db,student:string,b:any,now=Date.now()){
  const lesson=mapFor(db,student,now).find(l=>l.id===b?.id);
  const item=lesson?.tasks.find(t=>t.task===b?.task);
  if(!lesson?.open || !item || item.version!==b.version || item.state==="pending" ||
    (item.state==="passed" && !item.due)) return null;
  const [, , choices,key,hint]=catalog.find(l=>l.id===lesson.id)!.items[item.task]!;
  const answer=b.answer;
  if(typeof answer!=="string" || !answer.trim() || answer.length>4000) return null;
  let state="pending";
  if(item.fresh){
    state=normalized(answer)===normalized(checkFor(lesson.id,item.task)[2]) ? "passed" : "explain";
  } else if(choices && !item.explain){
    if(choices.length && !choices.includes(answer)) return null;
    const correct=typeof key==="string"?answer===key:choices[Number(key)]===answer;
    state=correct?"passed":"check";
  }
  const box=state==="passed" ? Math.min(item.box+1,5) : 0;
  const days=[1,1,3,7,14,30][box] ?? 1;
  db.prepare(`INSERT OR REPLACE INTO english_practice VALUES(?,?,?,?,?,?,?,?)`)
    .run(student,lesson.id,item.task,state,state==="pending"?answer.trim():"",item.version+1,now+days*86400000,box);
  return {state,hint:state==="check"?hint:undefined};
}
function reviewPrompt(id:string,task:number){
  const original=catalog.find(l=>l.id===id)?.items[task];
  if(!original?.[2]) return original?.slice(0,2);
  const [scene,prompt,answer]=checkFor(id,task);
  return [scene,prompt,"Check the explanation. Expected answer: "+answer];
}
export function queue(db:Db,section?:string|null){
  return db.prepare(`SELECT p.*,s.name FROM english_practice p JOIN students s ON s.id=p.student
    WHERE state='pending' AND (?='' OR s.section=?) ORDER BY s.name,lesson,task`).all(section||"",section||"")
    .map(r=>({...r,prompt:reviewPrompt(String(r.lesson),Number(r.task))}));
}
export function review(db:Db,b:any){
  if(typeof b?.student!=="string" || typeof b.id!=="string" || !Number.isInteger(b.task) ||
    !Number.isInteger(b.version) || typeof b.pass!=="boolean") return false;
  return !!db.prepare(`UPDATE english_practice SET state=?,version=version+1,due=?
    WHERE student=? AND lesson=? AND task=? AND version=? AND state='pending'`)
    .run(b.pass?"passed":"revise",String(b.id).startsWith("V") ? Date.now()+86400000 : Number.MAX_SAFE_INTEGER,b.student,b.id,b.task,b.version).changes;
}
