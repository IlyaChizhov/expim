// Собирает docs/ANSWERS.md в самостоятельную страницу client/public/answers/index.html
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { marked } from 'marked';

const source = new URL('../docs/ANSWERS.md', import.meta.url);
const target = new URL('../client/public/answers/index.html', import.meta.url);

const markdown = readFileSync(source, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const [, title, body] = markdown.match(/^\s*# (.+)\n([\s\S]*)$/) ?? [];
if (!title) throw new Error('docs/ANSWERS.md должен начинаться с заголовка первого уровня');

const page = `<!DOCTYPE html>
<html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · EXPIM</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%232340e8'/%3E%3Cpath d='M8 17h4v8H8zM14 12h4v13h-4z' fill='%23fff'/%3E%3Cpath d='M20 7h4v18h-4z' fill='%23ffd43a'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/fonts/fonts.css">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#101223);--ink:light-dark(#14172b,#eceefb);--soft:light-dark(#5a5f7a,#a6abc8);--line:light-dark(#8d92ad,#6d7396);--band:light-dark(#2340e8,#1b2f9f);--rule:light-dark(#dfe1ec,#2a2e4a);--tint:light-dark(#f2f3fb,#1a1d36);--link:light-dark(#2340e8,#a5b2ff)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 Onest,"Segoe UI",system-ui,sans-serif;overflow-wrap:anywhere}
.in{max-width:1240px;margin:auto;padding-inline:20px}
header{background:var(--band);color:#fff;padding-block:20px clamp(32px,5vw,56px)}
h1{font-size:clamp(34px,5vw,60px);line-height:1.05;letter-spacing:-.03em;margin:0}
.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 24px;margin-bottom:clamp(28px,4vw,52px)}
.top b{font-size:22px}.top span{display:flex;gap:24px}
.top a{display:inline-flex;align-items:center;min-height:44px;color:inherit;font-weight:500;text-decoration:none}.top a:hover,.top a[aria-current]{text-decoration:underline;text-underline-offset:.4em;text-decoration-thickness:2px}
main{padding-block:36px 72px}main>*{max-width:760px}
h2{font-size:clamp(26px,3vw,34px);line-height:1.12;letter-spacing:-.02em;margin:52px 0 16px}
p{margin:0 0 14px}ul,ol{margin:0 0 16px;padding-left:24px}li{margin-bottom:6px}
main a{color:var(--link)}
code{background:var(--tint);border-radius:4px;padding:1px 5px;font-size:.9em}
a:focus-visible{outline:3px solid currentColor;outline-offset:2px}
</style></head><body>
<header><div class="in"><div class="top"><b>EXPIM</b><span><a href="/">Отчёт</a><a href="/architecture/">Архитектура</a><a href="/answers/" aria-current="page">Ответы</a></span></div><h1>${title}</h1></div></header>
<main class="in">
${marked.parse(body)}</main></body></html>
`;

mkdirSync(new URL('.', target), { recursive: true });
writeFileSync(target, page);
console.log('client/public/answers/index.html готов');
