const form = document.querySelector("#createForm");
const result = document.querySelector("#result");
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.querySelector("#createBtn");
  btn.disabled = true; btn.textContent = "Creating…";
  result.classList.add("hidden");
  try {
    const r = await fetch("/api/shares", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({phone:document.querySelector("#phone").value}) });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error || "Could not create link.");
    result.innerHTML = `<h2>Sharing link created</h2><p>Send this message through WhatsApp. The recipient must accept and grant GPS permission.</p>
      <a class="buttonlink" href="${data.whatsappUrl}" target="_blank" rel="noopener">Open WhatsApp</a>
      <p><label>Sharing link</label><input readonly value="${data.shareUrl}" id="shareUrl"></p>
      <button class="secondary" id="copyShare">Copy sharing link</button>
      <p><a href="${data.dashboardUrl}" target="_blank" rel="noopener">Open your private location dashboard</a></p>
      <small>Expires: ${new Date(data.expiresAt).toLocaleString()}</small>`;
    result.classList.remove("hidden");
    document.querySelector("#copyShare").onclick = async () => {
      await navigator.clipboard.writeText(data.shareUrl);
      document.querySelector("#copyShare").textContent = "Copied!";
    };
  } catch (err) { result.innerHTML = `<p class="error">${escapeHtml(err.message)}</p>`; result.classList.remove("hidden"); }
  finally { btn.disabled = false; btn.textContent = "Generate sharing link"; }
});
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
