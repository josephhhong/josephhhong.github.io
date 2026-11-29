"use strict";
(() => {
  const target = "https://juseong-links.josephhhong-prcareer.workers.dev/";
  const migrationKey = "juseong-links-migration-notice-v1";
  let stored = null;
  let dismissed = false;
  try {
    stored = localStorage.getItem("juseong-links-v1");
    dismissed = localStorage.getItem(migrationKey) === "seen";
  } catch {}
  if (!stored || dismissed) {
    location.replace(target);
    return;
  }
  // This page has no embedded links or server storage. The backup stays local.
  document.getElementById("status").textContent = "링크 서랍이 이메일 인증을 사용하는 새 주소로 옮겨졌어.";
  document.getElementById("backup-note").hidden = false;
  document.getElementById("backup").addEventListener("click", () => {
    let backup;
    try {
      const parsed = JSON.parse(stored);
      backup = Array.isArray(parsed) ? { version: 1, links: parsed } : parsed;
    } catch {
      document.getElementById("status").textContent = "이전 데이터를 읽을 수 없어. 이 브라우저의 저장 공간을 지우지 말고 알려 줘.";
      return;
    }
    const blobUrl = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = blobUrl;
    anchor.download = "juseong-links-backup.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  });
  document.getElementById("continue").addEventListener("click", () => {
    try { localStorage.setItem(migrationKey, "seen"); } catch {}
  });
})();
