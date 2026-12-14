import type { Db } from "../db/connection.ts";
type Item = [string,string,string[]?,(number|string)?,string?];
export const bank: [string,string,...Item[]][] = [
["F0 · Sounds and words (optional)","Say the sounds slowly, then blend them. Try /m/ /a/ /p/ → map.",["🎒","Blend /b/ /a/ /g/. Which word fits?",["bat","bag","big"],1,"Listen for the final /g/."],["🖊️","Which word starts like paper?",["pen","ten","hen"],0,"Say the first sound of paper."],["Read the words aloud.","Which word rhymes with hat?",["hot","hit","mat"],2,"Keep the ending sound in hat."]],
["F1 · What words do","A noun names someone or something. A verb can show action. An adjective describes a noun.",["🚲  A red bike stops.","Which word names a thing?",["red","bike","stops"],1,"What can you ride?"],["🏃  Sam runs home.","Which word shows action?",["runs","Sam","home"],0,"What does Sam do?"],["A heavy box falls.","Which word describes the box?",["box","falls","heavy"],2,"Which word tells you what the box is like?"]],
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
const catalog = bank.map(([name,tip,...items])=>({id:name.split(" ")[0]!,name,tip,items}));
export function setup(db:Db){
  db.exec(`CREATE TABLE IF NOT EXISTS english_practice(
    student TEXT REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    lesson TEXT, task INTEGER, state TEXT, response TEXT, version INTEGER, due INTEGER, box INTEGER,
    PRIMARY KEY(student,lesson,task))`);
}
export function mapFor(db:Db, student:string, now=Date.now()){
  const rows=db.prepare("SELECT * FROM english_practice WHERE student=?").all(student);
  const list=catalog.map(({id,name,tip,items})=>{
    const tasks=items.map(([scene,prompt,choices,key],task)=>{
      const row=rows.find(r=>r.lesson===id && r.task===task);
      const box=Number(row?.box??0);
      const state=String(row?.state ?? "new");
      return {box,scene,prompt,choices,tiles:typeof key==="string"?key.split(" ").reverse():undefined,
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
  if(typeof answer!=="string" || !answer.trim() || answer.length>4000 ||
     (choices?.length && !choices.includes(answer))) return null;
  const correct=typeof key==="string"?answer===key:choices?.[Number(key)]===answer;
  const state=!choices?"pending":!correct?"retry":item.state==="retry"?"practice":"passed";
  const box=state==="passed" ? Math.min(item.box+1,5) : 0;
  const days=[1,1,3,7,14,30][box] ?? 1;
  db.prepare(`INSERT OR REPLACE INTO english_practice VALUES(?,?,?,?,?,?,?,?)`)
    .run(student,lesson.id,item.task,state,choices?"":answer.trim(),item.version+1,now+days*86400000,box);
  return {state,hint:state==="retry"?hint:undefined};
}
export function queue(db:Db,section?:string|null){
  return db.prepare(`SELECT p.*,s.name FROM english_practice p JOIN students s ON s.id=p.student
    WHERE state='pending' AND (?='' OR s.section=?) ORDER BY s.name,lesson,task`).all(section||"",section||"")
    .map(r=>({...r,prompt:catalog.find(l=>l.id===r.lesson)?.items[Number(r.task)]?.slice(0,2)}));
}
export function review(db:Db,b:any){
  if(typeof b?.student!=="string" || typeof b.id!=="string" || !Number.isInteger(b.task) ||
    !Number.isInteger(b.version) || typeof b.pass!=="boolean") return false;
  return !!db.prepare(`UPDATE english_practice SET state=?,version=version+1,due=?
    WHERE student=? AND lesson=? AND task=? AND version=? AND state='pending'`)
    .run(b.pass?"passed":"revise",Number.MAX_SAFE_INTEGER,b.student,b.id,b.task,b.version).changes;
}
