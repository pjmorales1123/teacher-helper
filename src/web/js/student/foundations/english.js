import { wordJobs } from "./word-jobs.js";
import { get, post } from "../../api.js";
import { h } from "../../ui.js";
import { preview } from "./preview.js";

const url="/api/student/levels/english";
const button=(label,onclick,primary=false)=>h("button",{type:"button",onclick,
  style:"min-height:46px;margin:4px;white-space:normal;text-align:left;border-radius:13px;"+
    (primary?"background:#115e59;color:white;padding:12px 18px":"")},label);
const text=s=>h("p",{style:"line-height:1.6;white-space:pre-wrap"},s);

export function english(swap,home){
  const pane=h("section",{class:"card",style:"padding:18px;overflow-wrap:anywhere"});
  function show(title,...nodes){
    const heading=h("h2",{tabindex:"-1"},title);
    pane.replaceChildren(heading,...nodes.flat());
    if(pane.isConnected) heading.focus();
  }
  async function menu(target){
    try {
      const list=await get(url);
      if(target) return lesson(list.find(x=>x.id===target));
      const next=list.find(l=>l.tasks.some(t=>t.due)) ||
        list.find(l=>l.open && l.id!=="F0" && l.tasks.some(t=>!["pending","passed"].includes(t.state)));
      const groups=["Foundations","Reading","Writing","Vocabulary"].map(group=>{
        const rows=list.filter(x=>x.id.startsWith(group[0]));
        const done=rows.filter(x=>x.done).length;
        return h("details",{class:"card",open:group==="Foundations" && rows.some(l=>l.id!=="F0" && !l.done)},
          h("summary",{style:"cursor:pointer;padding:12px;font-weight:bold"},group+" · "+done+"/"+rows.length),
          rows.map(l=>{
            const count=l.tasks.filter(t=>t.state==="passed").length;
            const due=l.tasks.filter(t=>t.due).length;
            const pending=l.tasks.filter(t=>t.state==="pending").length;
            const b=button(l.name+" · "+(l.open?count+"/"+l.tasks.length:"Finish "+l.needs)+
              (due?" · "+due+" due":"")+(pending?" · "+pending+" awaiting review":""),()=>enter(l));
            b.disabled=!l.open;
            return h("div",{},b);
          }));
      });
      show("My English practice",text("Start with F1 or try sounds first. Reading opens after F4. Writing opens after F5. Practice is separate from your class grades."),
        button("Illustrated warm-up",()=>show("A notebook changes hands",preview(true),button("Practice map",()=>menu())),true),
        ...(next?[button("Continue · "+next.name,()=>enter(next),true)]:[]),groups,button("Back to LEVELS",home));
    } catch(e){show("Practice unavailable",text(e.message),button("Retry",()=>menu()),button("Back",home));}
  }
  function enter(l){
    if(l.id==="F1" && l.tasks.every(t=>t.state==="new")) return intro(l);
    lesson(l);
  }
  function intro(l){
    wordJobs(show,button,button("Practice map",()=>menu()),()=>lesson(l));
  }
  function lesson(l){
    const back=button("Practice map",()=>menu());
    const active=l.tasks.filter(t=>t.due || !["pending","passed"].includes(t.state));
    const t=active.find(t=>t.due) || active.find(t=>t.state!=="practice") || active[0];
    const recap=l.id==="F1" ? [button("Review the illustrated lesson",()=>intro(l))] : [];
    if(!t) return show(l.name,text(l.done?"Practice complete.":"Your teacher will review your response."),...recap,back);
    const feedback=h("p",{role:"status"});
    const controls=h("div");
    let busy=false;
    async function send(answer){
      if(busy) return;
      busy=true;
      try {
        const result=await post(url,{id:l.id,task:t.task,version:t.version,answer});
        const message={pending:"Sent for teacher review",check:"Try a new example",explain:"Explain your answer",passed:"Well done!"};
        const detail=result.state==="check" ? result.hint+" Try the next question without help." :
          result.state==="explain" ? "Write your reasoning so your teacher can help you." : answer;
        show(message[result.state],text(t.scene),text(detail),button("Continue",()=>menu(l.id),true),back);
      } catch(e){feedback.textContent=e.message+" Reopen the practice map to refresh.";}
      finally {busy=false;}
    }
    if(t.fresh){
      const field=h("input",{type:"text",maxLength:200,autocomplete:"off",style:"width:100%;box-sizing:border-box;min-height:46px"});
      const submit=()=>field.value.trim()?send(field.value):feedback.textContent="Type your answer first.";
      field.addEventListener("keydown",e=>{if(e.key==="Enter" && !e.isComposing) submit();});
      controls.append(h("label",{},"Your answer",field),button("Check",submit,true));
    } else if(t.tiles){
      const words=[];
      const line=h("p",{role:"status"});
      const update=()=>{line.textContent=words.map(x=>x.textContent).join(" ");};
      controls.append(line,...t.tiles.map(w=>button(w,e=>{
        words.push(e.currentTarget);e.currentTarget.disabled=true;update();
      })),button("Undo",()=>{if(words.length) words.pop().disabled=false;update();}),
        button("Check",()=>words.length===t.tiles.length?send(line.textContent):feedback.textContent="Use all the words.",true));
    } else if(t.choices){
      controls.append(...t.choices.map(w=>button(w,()=>send(w))));
    } else {
      const field=h("textarea",{rows:6,maxLength:4000,value:t.response,style:"width:100%;box-sizing:border-box"});
      controls.append(h("label",{},t.state==="revise"?"Revise your response":"Your response",field),
        button("Send to teacher",()=>field.value.trim()?send(field.value):feedback.textContent="Write your response first.",true));
    }
    const visual=h("div",{style:"background:#e0f4ef;color:#133c42;padding:22px;border-radius:18px;margin:14px 0;line-height:1.55;font-size:"+
      (t.scene.length<6?"3rem":"1.2rem")},t.scene);
    if(!t.fresh && !t.explain && (l.id==="F2" || l.id==="F4")){
      const icons={F2:["🚌","🏀","🏫","📗"],F4:["🏐","☔","✏️"]};
      const picture=h("div",{"aria-hidden":"true",style:"font-size:3rem;text-align:center;background:linear-gradient(#bce3fd 72%,#9cd9b2 72%);border-radius:14px;padding:12px;margin-bottom:12px"},icons[l.id][t.task]);
      visual.prepend(picture);
      if(!matchMedia("(prefers-reduced-motion: reduce)").matches && t.task===0)
        picture.animate?.([{textIndent:"-50%"},{textIndent:"0%"}],{duration:900,easing:"ease-out"});
    }
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
      visual.animate?.([{opacity:.85,transform:"translateY(8px)"},{opacity:1,transform:"translateY(0)"}],{duration:260});
    show(l.name,h("progress",{value:l.tasks.length-active.length,max:l.tasks.length,"aria-label":"Tasks submitted"}),
      text(t.fresh?"Independent check · Type your answer.":t.explain?"Teacher review":l.id==="F1"?(t.task<3?"Independent practice":"Apply it in a short story"):l.tip),visual,h("strong",{},t.prompt),controls,feedback,...recap,back);
  }
  return h("div",{style:"background:linear-gradient(115deg,#103b52,#11665d);color:white;padding:20px;border-radius:20px;margin-bottom:14px"},
    h("strong",{style:"color:white"},"ENGLISH FOUNDATIONS"),h("h2",{style:"color:white"},"Words, stories and writing"),
    button("Open practice map",()=>{swap(pane);menu();}));
}
