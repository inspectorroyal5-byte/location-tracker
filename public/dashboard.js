const token=location.pathname.split("/").pop();
const state=document.querySelector("#state"), loc=document.querySelector("#location"), mapWrap=document.querySelector("#mapWrap"), map=document.querySelector("#map"), updated=document.querySelector("#updated");
async function refresh(){
  try{
    const r=await fetch(`/api/dashboard/${token}`); const d=await r.json();
    if(!r.ok) throw new Error(d.error||"Unable to load dashboard.");
    if(!d.consented){state.textContent="Waiting for the recipient to accept the request.";loc.classList.add("hidden");mapWrap.classList.add("hidden");return;}
    if(d.latitude==null){state.textContent="Permission accepted. Waiting for the first GPS location…";return;}
    state.textContent=d.active?"Location is being shared.":"Sharing has stopped.";
    loc.classList.remove("hidden");mapWrap.classList.remove("hidden");
    loc.textContent=`Latitude: ${d.latitude.toFixed(6)} · Longitude: ${d.longitude.toFixed(6)} · Accuracy: ±${Math.round(d.accuracy)} m`;
    map.src=`https://www.openstreetmap.org/export/embed.html?bbox=${d.longitude-0.01}%2C${d.latitude-0.01}%2C${d.longitude+0.01}%2C${d.latitude+0.01}&layer=mapnik&marker=${d.latitude}%2C${d.longitude}`;
    updated.textContent=d.updatedAt?`Last update: ${new Date(d.updatedAt).toLocaleString()}`:"";
  }catch(e){state.textContent=e.message;state.classList.add("error");}
}
document.querySelector("#stopBtn").onclick=async()=>{
  if(!confirm("Revoke this location-sharing link?")) return;
  const r=await fetch(`/api/dashboard/${token}/stop`,{method:"POST"});
  if(r.ok){state.textContent="Sharing link revoked.";document.querySelector("#stopBtn").disabled=true;}
};
refresh();setInterval(refresh,5000);
