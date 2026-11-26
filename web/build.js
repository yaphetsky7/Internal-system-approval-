// Bundle web/*.js + style.css into one artifact page.
const fs = require('fs');
const path = require('path');
const React = require('react');
const RDS = require('react-dom/server');
const lu = require('react-icons/lu');
const D = __dirname;
const FILES = ['data.js', 'core.js', 'app.js', 'views-core.js', 'views-dept.js', 'views-account.js', 'ai.js', 'dm.js', 'ctx.js', 'main.js'];
const js = FILES.map(f => `// ---- ${f} ----\n` + fs.readFileSync(path.join(D, f), 'utf8')).join('\n');
const names = new Set();
for (const m of js.matchAll(/['"`]([A-Z][A-Za-z0-9]{2,})['"`]/g)) if (lu['Lu' + m[1]]) names.add(m[1]);
['Menu', 'X', 'Check', 'Sparkles', 'ArrowUp', 'Square'].forEach(n => names.add(n));
const ICONS = {};
for (const n of names) { const svg = RDS.renderToStaticMarkup(React.createElement(lu['Lu' + n], {})); ICONS[n] = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); }
const css = fs.readFileSync(path.join(D, 'style.css'), 'utf8');
const html = `<title>Internal System</title>
<meta name="description" content="Internal management system prototype: requests, approvals and team work in one place">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap">
<script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
<style>
${css}
</style>
<div id="app"></div><div id="aiwrap"></div><div id="dmwrap"></div><div id="toast" role="status" aria-live="polite"></div>
<script>
const ICONS = ${JSON.stringify(ICONS)};
${js}
</script>
`;
// Make the page pure ASCII so it renders the same whatever encoding the host assumes.
const parts = html.split(/(<script>[\s\S]*?<\/script>)/);
const asciiJs = t => t.replace(/[^\x00-\x7F]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
const asciiHtml = t => t.replace(/[^\x00-\x7F]/g, c => '&#x' + c.charCodeAt(0).toString(16) + ';');
const ascii = parts.map(x => x.startsWith('<script>') ? asciiJs(x) : asciiHtml(x)).join('');
const bad = [...ascii].filter(c => c.charCodeAt(0) > 127).length;
const out = process.argv[2] || path.join(D, '..', 'dist', 'internal-system.html');
fs.writeFileSync(out, ascii);
console.log('non-ASCII left:', bad);
console.log('written', out, (ascii.length / 1024).toFixed(0) + ' KB', names.size + ' icons');
