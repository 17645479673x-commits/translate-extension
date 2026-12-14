const $ = (id) => document.getElementById(id);

chrome.storage.local.get(["server", "token"], ({ server, token }) => {
  $("server").value = server || "http://192.168.31.73:10100";
  $("status").textContent = token ? "已登录 ✓" : "未登录";
});

$("login").addEventListener("click", async () => {
  $("status").textContent = "登录中…";
  const r = await chrome.runtime.sendMessage({
    type: "login",
    server: $("server").value.trim(),
    name: $("name").value.trim(),
    passwd: $("passwd").value,
  });
  $("status").textContent = r.error ? "⚠ " + r.error : "登录成功 ✓";
});
