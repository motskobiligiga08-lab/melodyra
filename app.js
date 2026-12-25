
const tracks = [
  {title:"Midnight Drive",artist:"Nova Lane",notes:[220,261.63,329.63,392,329.63,261.63]},
  {title:"Golden Hour",artist:"Elio Rose",notes:[261.63,329.63,392,440,392,329.63]},
  {title:"Blue Horizon",artist:"Atlas Bloom",notes:[174.61,220,261.63,293.66,261.63,220]},
  {title:"Afterglow",artist:"Kai Winters",notes:[196,246.94,293.66,349.23,293.66,246.94]}
];

let audio=null, activeOsc=[], stopTimer=null, startedAt=0, ticker=null, current=-1;

const $=s=>document.querySelector(s);

function toast(message){
  const t=$("#toast");
  t.textContent=message;
  t.classList.add("show");
  setTimeout(()=>t.classList.remove("show"),3000);
}

/* MUSIC PLAYER */

function stopPreview(){
  activeOsc.forEach(o=>{try{o.stop()}catch(e){}});
  activeOsc=[];
  clearTimeout(stopTimer);
  clearInterval(ticker);
  $("#progress").style.width="0%";
  $("#elapsed").textContent="0:00";
  $("#player-play").textContent="▶";
}

function playPreview(index){
  if(current===index && activeOsc.length){
    stopPreview();
    return;
  }

  stopPreview();
  current=index;

  const track=tracks[index];

  $("#now-title").textContent=track.title;
  $("#now-artist").textContent=track.artist;
  $("#player-play").textContent="Ⅱ";

  const AC=window.AudioContext||window.webkitAudioContext;

  if(!AC){
    toast("Audio preview is not supported in this browser.");
    return;
  }

  audio=audio||new AC();
  audio.resume();

  const duration=30;
  let step=0;

  function note(){
    if(step>=30||current!==index)return;

    const freq=track.notes[step%track.notes.length];
    const osc=audio.createOscillator();
    const gain=audio.createGain();

    osc.type="sine";
    osc.frequency.value=freq;

    gain.gain.setValueAtTime(0.0001,audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.075,audio.currentTime+.04);
    gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.42);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start();
    osc.stop(audio.currentTime+.44);
    activeOsc.push(osc);

    step++;
    setTimeout(note,500);
  }

  note();
  startedAt=Date.now();

  ticker=setInterval(()=>{
    let sec=Math.min(30,Math.floor((Date.now()-startedAt)/1000));
    $("#elapsed").textContent=`0:${String(sec).padStart(2,"0")}`;
    $("#progress").style.width=(sec/30*100)+"%";
  },250);

  stopTimer=setTimeout(()=>{
    stopPreview();
    current=-1;
  },duration*1000);
}

document.querySelectorAll("[data-preview]").forEach(b=>{
  b.addEventListener("click",()=>playPreview(Number(b.dataset.preview)));
});

$("#player-play").addEventListener("click",()=>{
  if(current>=0)playPreview(current);
  else toast("Choose a track preview first.");
});

/* SEARCH */

document.querySelectorAll(".download-btn").forEach(b=>{
  b.addEventListener("click",()=>{
    toast(`“${b.dataset.track}” download will unlock after secure payments and music licensing are connected.`);
  });
});

$("#subscribe").addEventListener("click",()=>{
  toast("Membership checkout is not connected yet. Payment provider setup is required before accepting payments.");
});

$("#search").addEventListener("input",e=>{
  const q=e.target.value.toLowerCase().trim();
  let shown=0;

  document.querySelectorAll(".album-card").forEach(card=>{
    const match=card.dataset.search.includes(q);
    card.style.display=match?"":"none";
    if(match)shown++;
  });

  $("#empty").classList.toggle("hidden",shown!==0);
});

document.addEventListener("keydown",e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){
    e.preventDefault();
    $("#search").focus();
  }
});

/* SUPABASE AUTHENTICATION */

const SUPABASE_URL="https://gyievgcadobrojwdrdty.supabase.co";
const SUPABASE_KEY="sb_publishable_EjBmk2Vb2nGnV-sJFv6Jig_Wa_l4-qn";

let supabaseClient=null;
let isSignUp=false;

const authModal=$("#auth-modal");
const authForm=$("#auth-form");
const authButton=$("#auth-open");
const authMessage=$("#auth-message");

function showAuthMessage(message){
  authMessage.textContent=message;
}

function openAuth(){
  authModal.classList.remove("hidden");
  showAuthMessage("");
}

function closeAuth(){
  authModal.classList.add("hidden");
}

function updateAuthButton(user){
  if(user){
    authButton.textContent="Sign out";
    authButton.title=user.email||"Signed in";
    authButton.setAttribute("aria-label","Sign out");
  }else{
    authButton.textContent="Sign in";
    authButton.title="Sign in";
    authButton.setAttribute("aria-label","Sign in");
  }
}

function setAuthMode(signup){
  isSignUp=signup;

  $("#auth-title").textContent=signup
    ?"Create your Melodyra account"
    :"Welcome to Melodyra";

  $("#auth-description").textContent=signup
    ?"Join Melodyra and discover music from around the world."
    :"Sign in to your music account.";

  $("#auth-submit").textContent=signup
    ?"Create account"
    :"Sign in";

  $(".auth-switch").innerHTML=signup
    ?'Already have an account? <button id="auth-toggle" type="button">Sign in</button>'
    :'Don\'t have an account? <button id="auth-toggle" type="button">Create account</button>';

  $("#auth-toggle").addEventListener("click",()=>{
    setAuthMode(!isSignUp);
  });

  showAuthMessage("");
}

authButton.addEventListener("click",async()=>{
  if(!supabaseClient){
    toast("Authentication is not available. Please refresh the page.");
    return;
  }

  const {data,error}=await supabaseClient.auth.getSession();

  if(error){
    toast(error.message);
    return;
  }

  if(data.session){
    const {error:signOutError}=await supabaseClient.auth.signOut();

    if(signOutError){
      toast(signOutError.message);
    }else{
      toast("You have signed out.");
    }
  }else{
    setAuthMode(false);
    openAuth();
  }
});

$("#auth-close").addEventListener("click",closeAuth);

authModal.addEventListener("click",e=>{
  if(e.target===authModal)closeAuth();
});

$("#auth-toggle").addEventListener("click",()=>{
  setAuthMode(!isSignUp);
});

authForm.addEventListener("submit",async e=>{
  e.preventDefault();

  if(!supabaseClient){
    showAuthMessage("Connection unavailable. Please refresh the page.");
    return;
  }

  const email=$("#auth-email").value.trim();
  const password=$("#auth-password").value;
  const submit=$("#auth-submit");

  submit.disabled=true;
  submit.textContent="Please wait...";
  showAuthMessage("");

  try{
    if(isSignUp){
      const {data,error}=await supabaseClient.auth.signUp({
        email,
        password,
        options:{
          emailRedirectTo:"https://motskobiligiga08-lab.github.io/melodyra/"
        }
      });

      if(error)throw error;

      if(data.session){
        showAuthMessage("Your account has been created successfully.");
      }else{
        showAuthMessage("Account created. Please check your email and confirm your address before signing in.");
      }

    }else{
      const {error}=await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

      if(error)throw error;

      showAuthMessage("You are signed in successfully.");
      setTimeout(closeAuth,1000);
    }

  }catch(error){
    showAuthMessage(error.message||"Something went wrong. Please try again.");
  }finally{
    submit.disabled=false;
    submit.textContent=isSignUp?"Create account":"Sign in";
  }
});

/* CONNECT TO SUPABASE */

async function initializeMelodyraAuth(){
  if(!window.supabase){
    console.error("Supabase library did not load.");
    showAuthMessage("Could not load the authentication service.");
    return;
  }

  supabaseClient=window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );

  const {data,error}=await supabaseClient.auth.getSession();

  if(error){
    console.error(error);
    return;
  }

  updateAuthButton(data.session?.user||null);

  supabaseClient.auth.onAuthStateChange((_event,session)=>{
    updateAuthButton(session?.user||null);
  });
}

initializeMelodyraAuth();
