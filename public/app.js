const $ = id => document.getElementById(id);
const state = {
  active:false, seconds:240, stage:1, score:0, messages:[], busy:false,
  captions:true, voice:true, recognition:null, timer:null, startedAt:null
};
const stageTrack = $("stageTrack");
for(let i=0;i<20;i++){const bar=document.createElement("i");$("scoreBars").append(bar);}
function render(){
  $("timer").textContent = `${String(Math.floor(state.seconds/60)).padStart(2,"0")}:${String(state.seconds%60).padStart(2,"0")}`;
  $("stageNumber").textContent=state.stage;
  [...stageTrack.children].forEach((el,i)=>el.classList.toggle("active",i===state.stage-1));
  $("scoreValue").textContent=(state.score/100).toFixed(2);
  [...$("scoreBars").children].forEach((el,i)=>el.classList.toggle("filled",i<Math.round(state.score/5)));
  $("mainBtn").textContent=state.active?"Avsluta":"Starta samtalet";
  $("statusText").textContent=state.busy?"Tänker…":state.active?"Samtalet pågår":"Redo att börja";
  $("statusDot").style.background=state.busy?"#f3b51b":state.active?"#34c78a":"#858891";
  $("micBtn").disabled=!state.active||state.busy;
  $("sendBtn").disabled=!state.active||state.busy;
}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function speak(text){
  if(!state.voice||!("speechSynthesis" in window))return;
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="sv-SE";u.rate=.96;
  const voices=speechSynthesis.getVoices();const v=voices.find(x=>x.lang.toLowerCase().startsWith("sv"));if(v)u.voice=v;
  speechSynthesis.speak(u);
}
function showCaption(text){$("subtitle").textContent=text;$("subtitle").classList.toggle("visible",state.captions)}
async function ask(text){
  const clean=text.trim();if(!clean||state.busy||!state.active)return;
  $("messageInput").value="";state.messages.push({role:"user",content:clean});
  state.busy=true;render();showCaption("…");
  try{
    const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:state.messages,stage:state.stage})});
    const data=await r.json();if(!r.ok)throw new Error(data.error||"Kunde inte få svar.");
    const reply=data.reply||"Jag lyssnar.";state.messages.push({role:"assistant",content:reply});
    state.score=Math.min(100,state.score+Math.min(12,3+Math.ceil(clean.length/55)));
    if(state.messages.filter(m=>m.role==="user").length>=3)state.stage=Math.min(4,1+Math.floor(state.messages.filter(m=>m.role==="user").length/3));
    showCaption(reply);speak(reply);
  }catch(e){state.messages.pop();toast(e.message);showCaption("Anslutningen misslyckades. Försök igen.");}
  finally{state.busy=false;render();}
}
function start(){
  state.active=true;state.seconds=240;state.stage=1;state.score=0;state.messages=[];
  const welcome="Hej! Vad roligt att få träffa dig. Hur känns dagen så här långt?";
  state.messages.push({role:"assistant",content:welcome});showCaption(welcome);speak(welcome);
  state.timer=setInterval(()=>{if(!state.active)return;state.seconds--;if(state.seconds<=0){state.seconds=0;end(true);}render();},1000);
  render();
}
function end(timeout=false){
  state.active=false;clearInterval(state.timer);state.timer=null;
  if(state.recognition){try{state.recognition.stop()}catch{}}
  if("speechSynthesis" in window)speechSynthesis.cancel();
  render();showCaption(timeout?"Tiden är slut. Tack för samtalet!":"Tack för samtalet. Vi ses igen!");
  if(state.messages.length){const log={date:new Date().toISOString(),score:state.score,stage:state.stage,messages:state.messages};const history=JSON.parse(localStorage.getItem("samtal-history")||"[]");history.unshift(log);localStorage.setItem("samtal-history",JSON.stringify(history.slice(0,20)));}
  toast(timeout?"Samtalstiden är slut.":"Samtalet avslutades.");
}
$("mainBtn").addEventListener("click",()=>state.active?end():start());
$("sendBtn").addEventListener("click",()=>ask($("messageInput").value));
$("messageInput").addEventListener("keydown",e=>{if(e.key==="Enter")ask($("messageInput").value)});
$("micBtn").addEventListener("click",()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast("Röstinmatning stöds inte i den här webbläsaren. Skriv i stället.");return;}
  if(state.recognition){try{state.recognition.stop()}catch{}state.recognition=null;return;}
  const rec=new SR();state.recognition=rec;rec.lang="sv-SE";rec.interimResults=false;rec.maxAlternatives=1;
  rec.onstart=()=>toast("Lyssnar… prata nu.");rec.onresult=e=>ask(e.results[0][0].transcript);
  rec.onerror=e=>toast(e.error==="not-allowed"?"Tillåt mikrofonåtkomst i webbläsaren.":"Kunde inte använda mikrofonen.");
  rec.onend=()=>{state.recognition=null;};rec.start();
});
$("soundBtn").addEventListener("click",()=>{state.voice=!state.voice;$("soundBtn").style.opacity=state.voice?"1":".45";if(!state.voice)speechSynthesis?.cancel();toast(state.voice?"Uppläsning på":"Uppläsning av");});
$("captionsBtn").addEventListener("click",()=>{state.captions=!state.captions;$("subtitle").classList.toggle("visible",state.captions);toast(state.captions?"Textning på":"Textning av");});
$("moodBtn").addEventListener("click",()=>{state.score=Math.min(100,state.score+5);render();toast("Tack för din feedback!");});
$("talkTab").addEventListener("click",()=>openPanel("Samtalet",`<p>Här pågår ett fyra minuter långt samtal i fyra steg. Skriv eller använd mikrofonen för att prata med din AI-samtalspartner.</p><p><strong>${state.messages.filter(m=>m.role==="user").length}</strong> egna meddelanden hittills.</p>`));
$("relationTab").addEventListener("click",()=>openPanel("Relationen",`<p>Din samtalsnivå bygger på interaktioner under den här sessionen.</p><h2 style="color:#f3b51b">${(state.score/100).toFixed(2)} / 1.00</h2><p>Det här är en enkel spelifierad indikator, inte en psykologisk bedömning.</p>`));
function openPanel(title,html){$("panelContent").innerHTML=`<h2>${title}</h2>${html}`;$("panel").showModal();}
$("closePanel").addEventListener("click",()=>$("panel").close());
$("videoFile").addEventListener("change",e=>{
  const file=e.target.files?.[0];if(!file)return;
  const video=$("partnerVideo");if(video.dataset.url)URL.revokeObjectURL(video.dataset.url);
  const url=URL.createObjectURL(file);video.src=url;video.dataset.url=url;video.classList.add("show");video.play().catch(()=>toast("Tryck på videon för att starta uppspelning."));
});
window.addEventListener("beforeunload",()=>{if($("partnerVideo").dataset.url)URL.revokeObjectURL($("partnerVideo").dataset.url)});
render();
fetch("/api/health").then(r=>r.json()).then(d=>{if(!d.aiConfigured)toast("Lägg till API-nyckeln på servern för att aktivera AI.");}).catch(()=>{});
