const $ = (id) => document.getElementById(id);

chrome.storage.local.get(["server", "token"], ({ server, token }) => {
  $("server").value = server || "http://192.168.31.73:10100";
  $("token").value = token || "";
  $("status").textContent = token ? "已配置 ✓" : "未配置";
});

$("save").addEventListener("click", async () => {
  await chrome.storage.local.set({ server: $("server").value.trim(), token: $("token").value.trim() });
  $("status").textContent = "已保存 ✓";
});
