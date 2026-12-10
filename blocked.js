function fmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
async function refresh() {
  const st = await chrome.runtime.sendMessage({ type: "status" });
  const left = st.blockedUntil - Date.now();
  document.getElementById("t").textContent = left > 0 ? fmt(left) : "00:00";
  if (left <= 0) document.querySelector("p").textContent = "Liberado! Você já pode voltar.";
}
setInterval(refresh, 1000); refresh();

document.getElementById("ok").onclick = async () => {
  const r = await chrome.runtime.sendMessage({ type: "supervisorUnlock", pin: document.getElementById("pin").value });
  document.getElementById("msg").textContent = r.ok ? "Liberado pelo supervisor." : "PIN incorreto.";
  if (r.ok) refresh();
};
