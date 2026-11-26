// ===== boot =====
try { const t = localStorage.getItem(KEY + '-theme'); if (t && t !== 'system') document.documentElement.dataset.theme = t; } catch (e) {}
load();
migrate();
applyCfg();
render();
