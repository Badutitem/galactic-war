// log.js — the battle log panel (bottom-left). Last 6 entries, newest on top.
const GW = window.GW || (window.GW = {});
const MAX_SHOWN = 6;
let listEl = null;
const entries = [];

GW.Log = {
  init() {
    listEl = document.getElementById('log-list');
    entries.length = 0;
    if (listEl) listEl.innerHTML = '';
  },
  add(text) {
    entries.unshift(text);
    if (entries.length > 40) entries.length = 40;
    if (!listEl) return;
    const li = document.createElement('li');
    li.textContent = text;
    li.className = 'pop';
    listEl.prepend(li);
    while (listEl.children.length > MAX_SHOWN) listEl.removeChild(listEl.lastChild);
  },
  all() { return entries.slice(); },
  clear() {
    entries.length = 0;
    if (listEl) listEl.innerHTML = '';
  },
};
