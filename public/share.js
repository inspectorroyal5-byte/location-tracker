const token = location.pathname.split("/").pop();
const statusEl = document.querySelector("#status");
const acceptBtn = document.querySelector("#acceptBtn");
const declineBtn = document.querySelector("#declineBtn");
const stopBtn = document.querySelector("#stopBtn");
let watchId = null;
const status = (s, cls="") => { statusEl.textContent=s; statusEl.className="status "+cls; };
async function post(path, body={}) {
  const r=await fetch(`/api/share/${token}/${path}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const d=await r.json(); if(!r.ok) throw new Error(d.error||"Request failed"); return d;
}
async function check(){
  try { const r=await fetch(`/api/share/${token}`); const d=await r.json(); if(!r.ok) throw new Error(d.error);
    if(d.consented) status("Location sharing has already been accepted. You can stop it below.");
    if(d.expiresAt) statusEl.dataset.expires=d.expiresAt;
  } catch(e){ status(e.message,"error"); acceptBtn.disabled=true; }
}
acceptBtn.onclick=async()=>{
  if(!("geolocation" in navigator)){status("This browser does not support location sharing.","error");return;}
  acceptBtn.disabled=true; status("Requesting your permission…");
  try {
    await post("consent",{accept:true});
    watchId=navigator.geolocation.watchPosition(async pos=>{
      try {
        await post("location",{latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy});
        status("Your location is being shared. You can stop at any time.","success");
        stopBtn.classList.remove("hidden");
      } catch(e){status(e.message,"error");}
    },err=>{status("Location permission was denied or unavailable. No location was shared.","error");acceptBtn.disabled=false;}, {enableHighAccuracy:true, maximumAge:5000, timeout:15000});
    stopBtn.classList.remove("hidden");
  } catch(e){status(e.message,"error");acceptBtn.disabled=false;}
};
declineBtn.onclick=()=>{status("You declined. No location has been shared.");acceptBtn.disabled=true;};
stopBtn.onclick=async()=>{
  if(watchId!==null) navigator.geolocation.clearWatch(watchId);
  try{await post("stop");status("Sharing stopped. This link is no longer active.","success");}
  catch(e){status(e.message,"error");}
  stopBtn.disabled=true;acceptBtn.disabled=true;
};
check();
