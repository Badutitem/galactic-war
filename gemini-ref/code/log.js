(function () {
  const GW = (window.GW = window.GW || {});

  const MAX_ENTRIES = 6;
  let entries = [];
  let listEl = null;

  function init(el) {
    listEl = el || document.getElementById('battle-log-list');
    render();
  }

  function clear() {
    entries = [];
    render();
  }

  function add(tag, text, type) {
    entries.unshift({
      tag: tag || 'LOG',
      text,
      type: type || 'info',
      id: Date.now() + Math.random()
    });
    if (entries.length > MAX_ENTRIES) {
      entries.length = MAX_ENTRIES;
    }
    render();
  }

  function render() {
    if (!listEl) return;
    listEl.innerHTML = '';
    for (const item of entries) {
      const div = document.createElement('div');
      div.className = 'log-entry type-' + item.type;
      const strong = document.createElement('strong');
      strong.textContent = '[' + item.tag + '] ';
      const span = document.createElement('span');
      span.textContent = item.text;
      div.appendChild(strong);
      div.appendChild(span);
      listEl.appendChild(div);
    }
  }

  GW.Log = {
    init,
    clear,
    add,
    getEntries() { return entries.slice(); }
  };
})();