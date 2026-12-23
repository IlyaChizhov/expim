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
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#0b1726);--ink:light-dark(#10223a,#e8f1fa);--band:light-dark(#4fb3e8,#134a6c);--link:light-dark(#165a96,#7cc4f2);--code:light-dark(#dfe7ef,#24374d);--pick:light-dark(#d95f00,#ff9a4d);--rule:light-dark(#ccd8e4,#2b4059)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "Golos Text","Segoe UI",system-ui,sans-serif;overflow-wrap:anywhere}
.in{max-width:820px;margin:auto;padding-inline:20px}
header{background:var(--band);padding-block:28px 0}
h1{font-size:clamp(28px,4vw,42px);line-height:1.1;margin:0 0 16px}
nav{display:flex;flex-wrap:wrap;gap:4px 24px}
nav a{display:flex;align-items:center;min-height:46px;color:var(--ink);font-weight:600}
main{padding-block:24px 56px}
h2{font-size:24px;line-height:1.2;margin:40px 0 12px;padding-top:24px;border-top:1px solid var(--rule)}
p{margin:0 0 14px}ul,ol{margin:0 0 16px;padding-left:24px}li{margin-bottom:6px}
main a{color:var(--link)}
code{background:var(--code);border-radius:4px;padding:1px 5px;font-size:.9em}
a:focus-visible{outline:3px solid var(--pick);outline-offset:2px}
</style></head><body>
<header><div class="in"><h1>${title}</h1>
<nav aria-label="Разделы"><a href="/">Отчёт</a><a href="/architecture/">Архитектура</a></nav></div></header>
<main class="in">
${marked.parse(body)}</main></body></html>
`;

mkdirSync(new URL('.', target), { recursive: true });
writeFileSync(target, page);
console.log('client/public/answers/index.html готов');
