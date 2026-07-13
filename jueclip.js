// ==UserScript==
// @name         JueClip 掘金剪藏
// @namespace    https://github.com/xing133/JueClip
// @version      1.1
// @description  一键把掘金文章正文（含 mermaid 图表源码）转成 Markdown，复制到剪贴板或另存为文件，用于个人知识库归档
// @match        https://juejin.cn/post/*
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/xing133/JueClip/main/jueclip.js
// @updateURL    https://raw.githubusercontent.com/xing133/JueClip/main/jueclip.js
// ==/UserScript==

(function () {
  'use strict';

  function extractRawHtml() {
    const scripts = Array.from(document.querySelectorAll('script'));
    const found = scripts.find(s => s.textContent.includes('language-mermaid') || s.textContent.includes('web_html_content'));
    if (!found) return null;
    const t = found.textContent;
    for (const key of ['web_html_content:', 'app_html_content:']) {
      const idx = t.indexOf(key);
      if (idx === -1) continue;
      const start = idx + key.length;
      if (t[start] !== '"') continue;
      let i = start + 1;
      while (i < t.length) {
        if (t[i] === '\\') { i += 2; continue; }
        if (t[i] === '"') break;
        i++;
      }
      try {
        const html = JSON.parse(t.slice(start, i + 1));
        if (html && html.length > 100) return html;
      } catch (e) { /* 试下一个字段 */ }
    }
    return null;
  }

  function nodeToMd(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName.toLowerCase();
    const inner = () => Array.from(node.childNodes).map(nodeToMd).join('');
    switch (tag) {
      case 'h1': return '\n# ' + inner().trim() + '\n\n';
      case 'h2': return '\n## ' + inner().trim() + '\n\n';
      case 'h3': return '\n### ' + inner().trim() + '\n\n';
      case 'h4': return '\n#### ' + inner().trim() + '\n\n';
      case 'h5': return '\n##### ' + inner().trim() + '\n\n';
      case 'h6': return '\n###### ' + inner().trim() + '\n\n';
      case 'p': return '\n' + inner().trim() + '\n\n';
      case 'strong': case 'b': return '**' + inner() + '**';
      case 'em': case 'i': return '*' + inner() + '*';
      case 'del': case 's': return '~~' + inner() + '~~';
      case 'a': { const href = node.getAttribute('href') || ''; return '[' + inner() + '](' + href + ')'; }
      case 'img': { const src = node.getAttribute('src') || ''; const alt = node.getAttribute('alt') || ''; return '![' + alt + '](' + src + ')'; }
      case 'code':
        if (node.parentElement && node.parentElement.tagName.toLowerCase() === 'pre') return inner();
        return '`' + node.textContent + '`';
      case 'pre': {
        const codeEl = node.querySelector('code');
        const cls = codeEl ? codeEl.className : '';
        const m = cls.match(/language-(\S+)/);
        const lang = m ? m[1] : '';
        const code = codeEl ? codeEl.textContent : node.textContent;
        return '\n```' + lang + '\n' + code.replace(/\n$/, '') + '\n```\n\n';
      }
      case 'blockquote': { const t = inner().trim(); return '\n' + t.split('\n').map(l => '> ' + l).join('\n') + '\n\n'; }
      case 'ul': return '\n' + Array.from(node.children).map(li => '- ' + nodeToMd(li).trim()).join('\n') + '\n\n';
      case 'ol': return '\n' + Array.from(node.children).map((li, idx) => (idx + 1) + '. ' + nodeToMd(li).trim()).join('\n') + '\n\n';
      case 'li': return inner().trim();
      case 'hr': return '\n---\n\n';
      case 'br': return '\n';
      case 'table': {
        const rows = Array.from(node.querySelectorAll('tr'));
        if (!rows.length) return '';
        const lines = [];
        rows.forEach((row, ridx) => {
          const cells = Array.from(row.children).map(c => nodeToMd(c).trim().replace(/\n/g, ' '));
          lines.push('| ' + cells.join(' | ') + ' |');
          if (ridx === 0) lines.push('| ' + cells.map(() => '---').join(' | ') + ' |');
        });
        return '\n' + lines.join('\n') + '\n\n';
      }
      case 'th': case 'td': return inner();
      case 'div': case 'section': case 'span': case 'article': return inner();
      case 'style': case 'script': return '';
      default: return inner();
    }
  }

  function htmlToMarkdown(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return Array.from(div.childNodes).map(nodeToMd).join('').replace(/\n{3,}/g, '\n\n').trim();
  }

  function getTitle() {
    const h1 = document.querySelector('h1');
    return (h1 ? h1.textContent : document.title).trim().replace(/[\\/:*?"<>|]/g, '_');
  }

  function getMarkdown() {
    const html = extractRawHtml();
    if (!html) return null;
    return htmlToMarkdown(html);
  }

  function downloadFile(filename, text) {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function toast(msg) {
    const t = document.createElement('div');
    t.textContent = msg;
    t.style.cssText = 'position:fixed;right:20px;bottom:70px;z-index:100000;background:#333;color:#fff;padding:8px 14px;border-radius:6px;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.3)';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2000);
  }

  function addButton() {
    if (document.getElementById('__juejin_md_export_wrap')) return;

    const wrap = document.createElement('div');
    wrap.id = '__juejin_md_export_wrap';
    wrap.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:99999;display:flex;box-shadow:0 2px 8px rgba(0,0,0,.2);border-radius:6px;overflow:visible;';

    const mainBtn = document.createElement('button');
    mainBtn.textContent = '复制 Markdown';
    mainBtn.style.cssText = 'padding:10px 16px;background:#1e80ff;color:#fff;border:none;border-radius:6px 0 0 6px;cursor:pointer;font-size:14px;';

    const arrowBtn = document.createElement('button');
    arrowBtn.textContent = '▾';
    arrowBtn.style.cssText = 'padding:10px 10px;background:#1668d6;color:#fff;border:none;border-left:1px solid rgba(255,255,255,.3);border-radius:0 6px 6px 0;cursor:pointer;font-size:14px;';

    const menu = document.createElement('div');
    menu.style.cssText = 'position:absolute;bottom:46px;right:0;background:#fff;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.25);display:none;overflow:hidden;min-width:120px;';
    const saveItem = document.createElement('div');
    saveItem.textContent = '保存为文件';
    saveItem.style.cssText = 'padding:10px 14px;font-size:13px;color:#333;cursor:pointer;white-space:nowrap;';
    saveItem.addEventListener('mouseenter', () => saveItem.style.background = '#f2f2f2');
    saveItem.addEventListener('mouseleave', () => saveItem.style.background = '#fff');
    menu.appendChild(saveItem);
    wrap.appendChild(menu);
    wrap.appendChild(mainBtn);
    wrap.appendChild(arrowBtn);

    mainBtn.addEventListener('click', async () => {
      const md = getMarkdown();
      if (!md) { toast('未找到文章正文数据'); return; }
      try {
        await navigator.clipboard.writeText(md);
        toast('已复制到剪贴板');
      } catch (e) {
        toast('复制失败，请重试');
      }
    });

    arrowBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    });

    saveItem.addEventListener('click', () => {
      const md = getMarkdown();
      if (!md) { toast('未找到文章正文数据'); return; }
      downloadFile(getTitle() + '.md', md);
      menu.style.display = 'none';
    });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) menu.style.display = 'none';
    });

    document.body.appendChild(wrap);
  }

  setTimeout(addButton, 1500);
})();
