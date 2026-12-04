
const token = location.pathname.split("/").pop();

const state = document.querySelector("#state");
const loc = document.querySelector("#location");
const mapWrap = document.querySelector("#mapWrap");
const updated = document.querySelector("#updated");
const checked = document.querySelector("#checked");
const stopBtn = document.querySelector("#stopBtn");

let satelliteMap = null;
let locationMarker = null;

function showMap(latitude, longitude) {
  if (!satelliteMap) {
    satelliteMap = L.map("map").setView([latitude, longitude], 16);

    L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution:
          "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
        maxZoom: 19
      }
    ).addTo(satelliteMap);

    locationMarker = L.marker([latitude, longitude]).addTo(satelliteMap);
  } else {
    locationMarker.setLatLng([latitude, longitude]);
  }

  satelliteMap.setView([latitude, longitude], satelliteMap.getZoom() || 16);

  setTimeout(() => satelliteMap.invalidateSize(), 0);
}

async function refresh() {
  try {
    const response = await fetch(`/api/dashboard/${token}`, {
      cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to load dashboard.");
    }

    state.classList.remove("error");

    checked.textContent =
      `Dashboard checked: ${new Date().toLocaleString()}`;

    if (!data.consented) {
      state.textContent =
        "Waiting for the recipient to accept the request.";

      loc.classList.add("hidden");
      mapWrap.classList.add("hidden");
      updated.textContent = "";
      return;
    }

    if (data.latitude == null || data.longitude == null) {
      state.textContent =
        "Permission accepted. Waiting for the first GPS location…";

      loc.classList.add("hidden");
      mapWrap.classList.add("hidden");
      updated.textContent = "";
      return;
    }

    state.textContent = data.active
      ? "Location is being shared."
      : "Sharing has stopped. Showing the last shared location.";

    loc.classList.remove("hidden");
    mapWrap.classList.remove("hidden");

    loc.textContent =
      `Latitude: ${data.latitude.toFixed(6)} · ` +
      `Longitude: ${data.longitude.toFixed(6)} · ` +
      `Accuracy: ±${Math.round(data.accuracy)} m`;

    showMap(data.latitude, data.longitude);

    updated.textContent = data.updatedAt
      ? `Last GPS update received: ${new Date(data.updatedAt).toLocaleString()}`
      : "No GPS update time available.";

  } catch (error) {
    state.textContent = error.message;
    state.classList.add("error");
  }
}

stopBtn.onclick = async () => {
  if (!confirm("Revoke this location-sharing link?")) return;

  try {
    const response = await fetch(`/api/dashboard/${token}/stop`, {
      method: "POST"
    });

    if (!response.ok) {
      throw new Error("Could not revoke the sharing link.");
    }

    state.textContent = "Sharing link revoked.";
    stopBtn.disabled = true;

  } catch (error) {
    state.textContent = error.message;
    state.classList.add("error");
  }
};

refresh();

// Check the dashboard every 5 minutes.
setInterval(refresh, 300000);
