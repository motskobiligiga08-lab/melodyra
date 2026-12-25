const tracks = [
  {title:"Midnight Drive",artist:"Nova Lane",notes:[220,261.63,329.63,392,329.63,261.63]},
  {title:"Golden Hour",artist:"Elio Rose",notes:[261.63,329.63,392,440,392,329.63]},
  {title:"Blue Horizon",artist:"Atlas Bloom",notes:[174.61,220,261.63,293.66,261.63,220]},
  {title:"Afterglow",artist:"Kai Winters",notes:[196,246.94,293.66,349.23,293.66,246.94]}
];
let audio=null, activeOsc=[], stopTimer=null, startedAt=0, ticker=null, current=-1;
const $=s=>document.querySelector(s);
function toast(message){const t=$("#toast");t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3000)}
function stopPreview(){activeOsc.forEach(o=>{try{o.stop()}catch(e){}});activeOsc=[];clearTimeout(stopTimer);clearInterval(ticker);$("#progress").style.width="0%";$("#elapsed").textContent="0:00";$("#player-play").textContent="▶"}
function playPreview(index){
  if(current===index && activeOsc.length){stopPreview();return}
  stopPreview();current=index;const track=tracks[index];
  $("#now-title").textContent=track.title;$("#now-artist").textContent=track.artist;$("#player-play").textContent="Ⅱ";
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC){toast("Audio preview is not supported in this browser.");return}
  audio=audio||new AC();audio.resume();
  const start=audio.currentTime;const duration=30;let step=0;
  function note(){
    if(step>=30||current!==index)return;
    const freq=track.notes[step%track.notes.length];
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type="sine";osc.frequency.value=freq;
    gain.gain.setValueAtTime(0.0001,audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.075,audio.currentTime+.04);
    gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.42);
    osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.44);activeOsc.push(osc);
    step++;setTimeout(note,500);
  }
  note();startedAt=Date.now();
  ticker=setInterval(()=>{let sec=Math.min(30,Math.floor((Date.now()-startedAt)/1000));$("#elapsed").textContent=`0:${String(sec).padStart(2,"0")}`;$("#progress").style.width=(sec/30*100)+"%";},250);
  stopTimer=setTimeout(()=>{stopPreview();current=-1;},duration*1000);
}
document.querySelectorAll("[data-preview]").forEach(b=>b.addEventListener("click",()=>playPreview(Number(b.dataset.preview))));
$("#player-play").addEventListener("click",()=>{if(current>=0)playPreview(current);else toast("Choose a track preview first.")});
document.querySelectorAll(".download-btn").forEach(b=>b.addEventListener("click",()=>toast(`“${b.dataset.track}” download will unlock after secure payments and music licensing are connected.`)));
$("#subscribe").addEventListener("click",()=>toast("Membership checkout is not connected yet. Payment provider setup is required before accepting payments."));
$("#search").addEventListener("input",e=>{const q=e.target.value.toLowerCase().trim();let shown=0;document.querySelectorAll(".album-card").forEach(card=>{const match=card.dataset.search.includes(q);card.style.display=match?"":"none";if(match)shown++});$("#empty").classList.toggle("hidden",shown!==0)});
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();$("#search").focus()}});
