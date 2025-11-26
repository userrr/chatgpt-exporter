const exportBtn = document.getElementById('exportBtn');
const copyBtn = document.getElementById('copyBtn');
const status = document.getElementById('status');

async function extractChat() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || !tab.url) {
    throw new Error("No active tab found.");
  }

  const allowed = [
    "https://chat.openai.com",
    "https://chatgpt.com"
  ];

  const ok = allowed.some(domain => tab.url.startsWith(domain));
  if (!ok) throw new Error("Open ChatGPT.com and try again.");

  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      function clean(t) {
        return t.replace(/\n{3,}/g, "\n\n").trim();
      }

      const msgs = Array.from(document.querySelectorAll("article"));
      let output = "";

      for (const m of msgs) {
        const text = clean(m.innerText || "");
        if (!text) continue;

        const isAssistant =
          m.querySelector('svg') ||
          m.className.includes("assistant") ||
          text.startsWith("ChatGPT") ||
          text.length > 600;

        const role = isAssistant ? "ASSISTANT" : "USER";
        output += `[${role}]\n${text}\n\n`;
      }

      return output.trim();
    }
  });

  const text = results?.[0]?.result;

  if (!text) throw new Error("Could not extract chat.");

  return text;
}

exportBtn.addEventListener('click', async () => {
  setStatus("Extracting chat...");

  try {
    const text = await extractChat();

    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `chatgpt-export-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    setStatus("Export complete!");
  } catch (e) {
    console.error(e);
    setStatus("Error: " + e.message);
  }
});

copyBtn.addEventListener('click', async () => {
  setStatus("Extracting chat...");

  try {
    const text = await extractChat();

    await navigator.clipboard.writeText(text);

    setStatus("Copied to clipboard!");
  } catch (e) {
    console.error(e);
    setStatus("Error: " + e.message);
  }
});

function setStatus(t) {
  status.textContent = t;
}
