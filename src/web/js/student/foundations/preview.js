import { h } from "../../ui.js";

const button = (label, onclick) => h("button", { type: "button", onclick,
  style: "min-height:44px;margin:4px;white-space:normal" }, label);

// All artwork is static. Learner text is rendered only as text nodes.
function scene(carry) {
  const person = (x, shirt, arm) => `
    <g transform="translate(${x} 0)" stroke="#21344e" stroke-width="3">
      <path fill="${shirt}" d="M-37 164v-45q0-32 37-32t37 32v45"/>
      <circle cy="60" r="28" fill="#d99664"/>
      <path fill="#21344e" d="M-28 63q-9-44 27-39 34-4 30 34L8 43q-10 12-36 20"/>
      <path d="M-9 61v4m18-4v4M-6 74q6 6 12 0" fill="none"/>
      <path d="${arm}" fill="none" stroke="#d99664" stroke-width="14" stroke-linecap="round"/>
    </g>`;
  return h("div", {role:"img", "aria-label": carry ? "A student carries a blue bag." :
    "Ana, on the left, hands a green notebook to Ben.", html:
    `<svg viewBox="0 0 360 170" style="display:block;width:100%;max-width:440px;margin:auto" aria-hidden="true">
      <rect width="360" height="170" fill="#e0f3ef" rx="18"/>
      ${carry ? person(158,"#ffbf67","M29 115l28 20") +
        '<path d="M199 112q19-59 38 0" stroke="#21344e" stroke-width="6" fill="none"/><rect x="184" y="110" width="72" height="51" rx="9" fill="#3463ae"/><path d="M196 132h48" stroke="white" stroke-width="3"/>' :
        person(85,"#ffbf67","M32 116l47-8") + person(275,"#629efa","M-32 116l-47-8") +
        '<rect x="157" y="67" width="46" height="60" rx="4" fill="#18765e" stroke="#21344e" stroke-width="3"/><path d="M165 68v58m7-43h22" stroke="white" stroke-width="3"/>'}
    </svg>` });
}

export function preview(student=false) {
  const root = h("section", {class:"card", style:"padding:16px;overflow-wrap:anywhere"});
  let caption, misses, supported;
  function page(step, title, ...body) {
    const heading = h("h3", {tabindex:"-1"}, title);
    root.replaceChildren(h("small", {}, (student?"Warm-up · ":"Teacher preview · ") + step + " of 7 · Nothing saved"), heading, ...body.flat().filter(node => node !== false));
    if (root.isConnected) heading.focus();
  }
  function start() {
    misses = new Set();
    supported = false;
    caption = "";
    let i = 0;
    const words = ["Ana","hands","Ben","a","notebook"];
    const notes = ["Ana is the person doing something. Her name is a noun.",
      "Here, hands means gives. It is an action verb.",
      "Notebook names a thing. It is a noun."];
    function model() {
      page(1,"A notebook changes hands",scene(false),
        h("p",{},words.map((w,j)=>j === [0,1,4][i] ? h("mark",{},w) : w).flatMap((word,j)=>j ? [" ",word] : [word]),"."),
        h("p",{},notes[i]),button(i===2 ? "Try it" : "Next word",()=>i===2 ? question(2) : (++i,model())));
    }
    model();
  }
  const questions = {
    2: ["What does Ana give Ben?",["A bag","A notebook","A pencil"],1,"Look at the green book between them."],
    3: ["Which word shows the action?",["hands","Ana","notebook"],0,"Look for the word that means gives."],
    6: ["What does “it” mean?",["The class","The notebook","The bag"],2,"What does Lia open? Read the first sentence again."],
    7: ["What does Lia take out?",["A bag","A notebook","A pencil"],1,"Read the words after “takes out”."]
  };
  function question(step) {
    const [title,options,key,hint] = questions[step];
    const feedback = h("p",{role:"status"});
    page(step,title,step<4 ? scene(false) : h("p",{},"Lia carries a bag to class. She opens it and takes out a notebook."),
      step===3 && h("p",{},"Ana hands Ben a notebook."),
      options.map((word,i)=>button(step===2 ? ["🎒 A bag","📗 A notebook","✏️ A pencil"][i] : word,()=>{
        if (i!==key) {
          misses.add(step);
          feedback.textContent=hint;
        } else if (step===3) build();
        else if (step===7) summary();
        else question(step+1);
      })),feedback);
  }
  function build() {
    const answer = [];
    const line = h("p",{role:"status"});
    const hint = h("p",{role:"status"});
    const tiles = ["notebook","the","Ben","opens"].map(word=>button(word,e=>{
      answer.push(e.currentTarget);
      update();
    }));
    function update() {
      tiles.forEach(t=>t.disabled=answer.includes(t));
      line.textContent=answer.map(t=>t.textContent).join(" ") || "Choose the first word.";
      hint.textContent="";
    }
    page(4,"Ben has the book. What happens next?",line,tiles,
      button("Undo",()=>{answer.pop();update();}),button("Check",()=>{
        if (line.textContent==="Ben opens the notebook") describe();
        else {
          misses.add(4);
          hint.textContent="Start with Ben. Put the action opens next.";
        }
      }),hint);
    update();
  }
  function describe() {
    const field = h("textarea",{rows:3,maxLength:400,style:"width:100%;box-sizing:border-box"});
    const check = h("input",{type:"checkbox"});
    const error = h("p",{role:"status"});
    page(5,"Write one sentence about this picture",scene(true),
      h("label",{},"Your caption",field),h("label",{},check," I used help or a picture description."),
      error,button("Read a short story",()=>{
        caption=field.value.trim();
        if (!caption) {error.textContent="Write your idea first.";field.focus();return;}
        supported=check.checked;
        question(6);
      }));
  }
  function summary() {
    const result = n=>misses.has(n) ? "after a hint" : "first try";
    page(7,"Lesson review",h("p",{},"Object: "+result(2)+" · Action: "+result(3)),
      h("p",{},"Sentence order: "+result(4)),h("h4",{},"Writing · Teacher review needed"),
      h("blockquote",{},caption),h("p",{},supported ? "Help reported." : "No help reported.",
        " Does the sentence express a complete idea that fits the picture? Accept other accurate wording."),
      h("h4",{},"Reading"),h("p",{},"Pronoun: "+result(6)+" · Detail: "+result(7)),
      button("Try again",start));
  }
  start();
  return root;
}
