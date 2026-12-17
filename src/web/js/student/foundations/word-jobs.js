import { h } from "../../ui.js";

// Local vector scene. Only static artwork goes into the SVG.
function harbor(){
  return h("div",{style:"overflow:hidden;border-radius:18px",html:`<svg viewBox="0 0 600 254" role="img" aria-label="A yellow fishing boat sails past green hills and a lighthouse." style="display:block;width:100%">
  <defs><linearGradient id="harbor-sky" x2="0" y2="1"><stop stop-color="#83d5ec"/><stop offset="1" stop-color="#ffedbf"/></linearGradient></defs>
  <path fill="url(#harbor-sky)" d="M0 0h600v200H0z"/>
  <circle cx="445" cy="66" r="39" fill="#fff3c4"/>
  <path fill="#fff9ec" d="M34 58q6-15 27-12 22-36 53-2 25-3 32 14zm270 20q6-14 24-12 16-27 39-1 16-2 23 13z"/>
  <path fill="#78b3a5" d="M0 133Q60 70 125 120T289 129T470 124L600 142V186H0"/>
  <path fill="#277966" d="M0 95q54 2 101 44l60 33H0M391 174q109-65 209-64v65"/>
  <path fill="#fff9e6" d="M502 148l8-72h22l9 72z"/>
  <path fill="#d65138" d="M505 111h31l2 14h-35zm4-26h24v11h-25zm-8-17 20-15 20 15z"/>
  <path fill="#14394d" d="M505 75h32v6h-32zm5-7h22v7h-22zM0 155l52-8 80 23h260l120-33 88-5v57H0"/>
  <path fill="#2499ab" d="M0 170h600v84H0z"/>
  <path fill="#14748b" d="M0 204q44-12 80 1t84 1t101-2t108 4t100 1t127-5v50H0z"/>
  <g stroke="#133b4d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
  <path d="M265 37v149M188 157h145" fill="none"/>
  <path d="M257 50l-91 98h91zM274 66q55 38 74 82h-74z" fill="#fff9eb"/>
  <path d="M265 36l40 9-40 10z" fill="#ff7959" stroke-width="3"/>
  <path fill="#ffc433" d="M142 174h234l-38 39H180z"/>
  <path d="M166 195h188M172 222h178" fill="none"/>
  </g>
  <path d="M40 192h66m275 3h42m37-10h48M74 233h83m165 5h75m80-14h70" stroke="#98e3d4" stroke-width="5" stroke-linecap="round"/>
  <path d="M346 34q8-3 14 6 4-10 14-8m11 14q6-2 10 4 3-7 10-6" stroke="#1d4256" stroke-width="3" fill="none"/>
  </svg>`});
}

const jobs=[
  ["boat","Noun","What is sailing?","Boat names a thing you can point to. A noun can also name a person, a place or an idea."],
  ["sails","Verb","What does the boat do?","Sails tells us the action. A verb can also tell us a state, as in “The sea is calm.”"],
  ["yellow","Adjective","Which word describes the boat?","Yellow tells us the color of the boat. An adjective gives more information about a noun."]
];
const guide=[
  ["A quiet harbor wakes.","Which word names a place?","harbor","Quiet describes the place. Wakes tells what it does.","Harbor is a noun. It names the place where boats stay."],
  ["A fisher pulls a net.","Which word shows the action?","pulls","Picture the movement of the fisher’s hands.","Pulls is the verb. It tells what the fisher does."],
  ["Small fish escape.","Which word describes the fish?","Small","Ask yourself what size the fish are.","Small is an adjective. It tells us the size of the fish."]
];
export function wordJobs(show,button,back,start){
  const label=s=>h("div",{style:"color:#12615d;font-weight:750;font-size:.8rem;letter-spacing:.09em;margin:12px 0"},s);
  const para=s=>h("p",{style:"line-height:1.55;margin:10px 0"},s);
  const seen=new Set();
  function explore(){
    const note=h("div",{role:"status",style:"background:#eef7f5;color:#163c45;padding:14px;border-radius:14px;margin:10px 0"});
    const next=button("Try it together",()=>practice(0),true);
    const buttons=["yellow","boat","sails"].map(word=>button(word,()=>select(word)));
    function select(word){
      seen.add(word);
      const [,role,question,why]=jobs.find(j=>j[0]===word);
      for(const b of buttons){
        const active=b.textContent===word;
        b.setAttribute("aria-pressed",String(active));
        b.style.background=active?"#14495a":"#e7f1f4";
        b.style.color=active?"white":"#14495a";
      }
      note.replaceChildren(h("strong",{style:"color:inherit"},role+" · "+question),para(why));
      next.disabled=seen.size<3;
      next.textContent=next.disabled?"Explore all three words · "+seen.size+"/3":"Try it together";
    }
    select("boat");
    show("What words do",label("01 / EXPLORE"),harbor(),
      h("h3",{},"A yellow boat sails."),para("Tap each word to discover its job."),...buttons,note,next,back);
  }
  function practice(i){
    const [line,prompt,key,hint,why]=guide[i];
    const feedback=h("div",{role:"status",style:"margin:12px 0;line-height:1.6"});
    const next=button(i===2?"Build a sentence":"Next example",()=>i===2?build():practice(i+1),true);
    next.hidden=true;
    const choices=line.slice(0,-1).split(" ").map(word=>button(word,()=>{
      if(word!==key){feedback.textContent=hint+" Try again.";return;}
      choices.forEach(b=>b.disabled=true);
      feedback.textContent=why;
      next.hidden=false;
    }));
    show("Find the word",label("02 / TOGETHER · "+(i+1)+" OF 3"),h("h3",{},line),
      para(prompt),...choices,feedback,next,button("See the example",explore),back);
  }
  function build(){
    const output=h("p",{role:"status",style:"font-size:1.2rem;padding:14px;background:#fff3ce;color:#453212;border-radius:12px"},"A ___ ___ ___.");
    const feedback=para("Describe the boat, name it, then tell what it does.");
    const words=[];
    const order=["yellow","boat","sails"];
    const next=button("Start independent practice",start,true);
    next.hidden=true;
    const choices=["sails","yellow","boat"].map(word=>button(word,()=>{
      if(order[words.length]!==word){
        feedback.textContent=["Choose a color first.","Which thing is yellow?","Finish with an action."][words.length];
        return;
      }
      words.push(word);
      choices.find(b=>b.textContent===word).disabled=true;
      output.textContent="A "+order.map((w,i)=>words[i]||"___").join(" ")+".";
      feedback.textContent=["Now name the thing.","Add a verb to finish.","You built a sentence with an adjective, a noun and a verb. Now try new examples on your own."][words.length-1];
      next.hidden=words.length!==3;
    }));
    show("Build the caption",label("03 / APPLY"),harbor(),output,...choices,feedback,next,back);
  }
  explore();
}
