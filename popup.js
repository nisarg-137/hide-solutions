const btn = document.getElementById("toggle");
const status = document.getElementById("status");

async function refresh() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: "hs-get-state" });
    if (res) {
      btn.textContent = res.revealed ? "Hide Solutions" : "Solutions Hidden";
      btn.classList.toggle("off", !res.revealed);
      status.textContent = res.urlOk ? "Active on this page" : "Not a problem page";
    } else {
      status.textContent = "Open a LeetCode/GFG/HackerRank problem page";
    }
  } catch {
    status.textContent = "Open a LeetCode/GFG/HackerRank problem page";
  }
}

btn.onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "hs-toggle" });
  } catch {}
  setTimeout(refresh, 150);
};

refresh();
