/* FoxOne site – configurator. No libraries.

   The page has no list of settings of its own. It loads userChrome.css,
   reads the CONFIG block and builds the form from what it finds there:
   the section banners become groups, the comments become descriptions and
   the values decide which control a setting gets. A setting added to the
   CONFIG block shows up here without touching this file.

   Order of this file: read the CSS, build the form, draw the sketch,
   write the output. */
(function () {
  'use strict';

  var root = document.getElementById('cfg');
  if (!root) { return; }

  var $ = function (id) { return document.getElementById(id); };
  var statusLine = $('cfg-status');
  var form = $('cfg-form');
  var fx = $('fx');

  var src = { chrome: '', content: '' };  /* the two files as loaded */
  var items = [];                         /* every setting, in file order */
  var byName = new Map();
  var state = new Map();                  /* name → current value */
  var mode = 'full';                      /* 'full' or 'import' */


  /* ------------------------------------------------------------------
     1. Read the CONFIG block
     ------------------------------------------------------------------ */

  /* Comment text without the comment furniture. Wrapped lines are joined,
     list lines ("0 = ...", "- ...", "Show: 1") keep their line break. */
  function tidy(body) {
    var out = '';
    body.split('\n').forEach(function (raw) {
      var line = raw.replace(/^\s*\*?\s?/, '').trim();
      if (!line) { return; }
      var listLine = /^(\d+\s*=|-\s|\w+:\s*\d)/.test(line);
      out += (out ? (listLine ? '\n' : ' ') : '') + line;
    });
    return out;
  }

  /* A banner comment (a run of dashes or equals signs around a name)
     returns that name, any other comment returns ''. */
  function heading(body) {
    if (!/-{3,}|={3,}/.test(body)) { return ''; }
    return body.replace(/[-=]{3,}/g, ' ').replace(/\s+/g, ' ').trim().split(' – ')[0];
  }

  function parseConfig(css) {
    var banner = /\/\*\s*=+\s*CONFIG\s*=+\s*\*\//.exec(css);
    if (!banner) { throw new Error('CONFIG block not found'); }
    var open = css.indexOf('{', banner.index + banner[0].length);

    /* Three kinds of token up to the closing brace: a comment, a
       declaration, the brace itself. */
    var token = /\/\*([\s\S]*?)\*\/|(--[\w-]+)(\s*:\s*)([^;{}]+?)\s*;|\}/g;
    token.lastIndex = open + 1;

    var groups = [];
    var group = null, block = null, pending = '', advanced = false;
    var last = null, lastEnd = -1, m;

    while ((m = token.exec(css)) && m[0] !== '}') {
      if (m[1] !== undefined) {
        /* A comment on the same line as a declaration belongs to it. */
        if (last && css.slice(lastEnd, m.index).indexOf('\n') === -1) {
          last.hint = tidy(m[1]);
          continue;
        }
        var title = heading(m[1]);
        if (!title) {
          pending = tidy(m[1]);
        } else if (/^advanced/i.test(title)) {
          advanced = true;
          group = null;
          pending = '';
        } else {
          group = { title: title.toLowerCase(), advanced: advanced, blocks: [] };
          groups.push(group);
          pending = '';
        }
        block = null;
        continue;
      }
      if (!group) {
        group = { title: 'settings', advanced: advanced, blocks: [] };
        groups.push(group);
      }
      /* Declarations that follow one comment form one block. */
      if (!block) {
        block = { text: pending, items: [] };
        group.blocks.push(block);
        pending = '';
      }
      var start = m.index + m[2].length + m[3].length;
      last = { name: m[2], value: m[4], start: start, end: start + m[4].length, hint: '', block: block };
      lastEnd = m.index + m[0].length;
      block.items.push(last);
    }
    return groups;
  }

  /* "(0 = hidden, 1 = visible)" in a comment → { 0: 'hidden', 1: 'visible' } */
  function readOptions(text) {
    var found = {}, count = 0, m;
    var re = /(?<![\w.-])(\d)\s*=\s*([^,:;.()]+)/g;
    var flat = text.replace(/\n/g, '; ');
    while ((m = re.exec(flat))) {
      if (!(m[1] in found)) { count += 1; }
      found[m[1]] = m[2].trim();
    }
    return count >= 2 ? found : null;
  }

  var HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

  /* The value decides the control. */
  function classify(item) {
    var v = item.value;
    var len = /^\d+(?:\.\d+)?(px|ms)$/.exec(v);
    if (HEX.test(v)) {
      item.type = 'color';
    } else if (/^\d+$/.test(v)) {
      var options = readOptions(item.block.text);
      if (options && !(v in options)) { options = null; }
      if (!options && /^[01]$/.test(v)) { options = { 0: 'off', 1: 'on' }; }
      item.options = options;
      item.type = !options ? 'number' : (Object.keys(options).join() === '0,1' ? 'switch' : 'choice');
    } else if (len) {
      item.type = 'length';
      item.unit = len[1];
    } else {
      item.type = 'text';
    }
  }

  /* Nothing reaches the output or the sketch without passing this. It
     also covers values that arrive through the page address, so a prepared
     link cannot put anything but a colour, a number or a length formula
     into the file you download. */
  function valid(item, v) {
    switch (item.type) {
      case 'color':  return HEX.test(v);
      case 'switch':
      case 'choice': return Object.prototype.hasOwnProperty.call(item.options, v);
      case 'number': return /^\d{1,4}$/.test(v);
      case 'length': return new RegExp('^\\d{1,5}(\\.\\d{1,3})?' + item.unit + '$').test(v);
      default:
        return v.length <= 120 && /^[\w\s.,%()+*\/-]+$/.test(v) && !/\/\*|\*\/|url/i.test(v) &&
               window.CSS && CSS.supports('width', v);
    }
  }

  function same(a, b) { return a.trim().toLowerCase() === b.trim().toLowerCase(); }
  function changed(item) { return !same(state.get(item.name), item.value); }
  function changedItems() { return items.filter(changed); }


  /* ------------------------------------------------------------------
     2. Build the form
     ------------------------------------------------------------------ */

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text !== undefined) { node.textContent = text; }
    return node;
  }

  function hex6(v) {
    v = v.toLowerCase();
    return v.length === 4 ? '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3] : v;
  }

  /* Each control gets item.show(), which writes the current value back
     into it. Reset and the page address go through that. */
  function control(item, commit) {
    var box = el('span', 'cfg-ctl');
    var id = 'cfg-' + item.name.slice(2);

    if (item.type === 'color') {
      var swatch = el('input');
      swatch.type = 'color';
      swatch.setAttribute('aria-label', item.name + ' colour picker');
      var code = el('input', 'cfg-in cfg-in--hex');
      code.type = 'text'; code.id = id; code.maxLength = 7; code.spellcheck = false;
      swatch.addEventListener('input', function () { code.value = swatch.value; commit(swatch.value); });
      code.addEventListener('input', function () {
        if (commit(code.value.trim())) { swatch.value = hex6(code.value.trim()); }
      });
      item.show = function (v) { code.value = v; swatch.value = hex6(v); };
      box.append(swatch, code);

    } else if (item.type === 'switch') {
      var check = el('input', 'cfg-switch');
      check.type = 'checkbox'; check.id = id; check.setAttribute('role', 'switch');
      var word = el('span', 'cfg-word');
      check.addEventListener('change', function () { commit(check.checked ? '1' : '0'); item.show(state.get(item.name)); });
      item.show = function (v) { check.checked = v === '1'; word.textContent = item.options[v]; };
      box.append(word, check);

    } else if (item.type === 'choice') {
      var select = el('select', 'cfg-in');
      select.id = id;
      Object.keys(item.options).forEach(function (key) {
        var option = el('option', '', key + ' · ' + item.options[key]);
        option.value = key;
        select.append(option);
      });
      select.addEventListener('change', function () { commit(select.value); });
      item.show = function (v) { select.value = v; };
      box.append(select);

    } else if (item.type === 'length' || item.type === 'number') {
      var unit = item.unit || '';
      var num = el('input', 'cfg-in cfg-in--num');
      num.type = 'number'; num.id = id; num.min = 0; num.step = 1;
      num.addEventListener('input', function () { commit(num.value + unit); });
      item.show = function (v) { num.value = parseFloat(v); };
      box.append(num);
      if (unit) { box.append(el('span', 'cfg-unit', unit)); }

    } else {
      var text = el('input', 'cfg-in cfg-in--text');
      text.type = 'text'; text.id = id; text.spellcheck = false;
      text.addEventListener('input', function () { commit(text.value.trim()); });
      item.show = function (v) { text.value = v; };
      box.append(text);
    }
    return box;
  }

  function row(item) {
    var line = el('div', 'cfg-row');
    var label = el('label', 'cfg-label');
    label.htmlFor = 'cfg-' + item.name.slice(2);
    label.append(el('code', 'cfg-name', item.name));
    if (item.hint) { label.append(el('span', 'cfg-hint', item.hint)); }

    var reset = el('button', 'cfg-reset', 'reset');
    reset.type = 'button';
    reset.setAttribute('aria-label', 'Reset ' + item.name);
    reset.addEventListener('click', function () {
      state.set(item.name, item.value);
      item.show(item.value);
      line.classList.remove('is-bad');
      refresh();
    });

    /* Returns whether the value was taken. A value that fails the check
       marks the row and leaves the last good value in place. */
    function commit(v) {
      var ok = valid(item, v);
      line.classList.toggle('is-bad', !ok);
      if (ok) { state.set(item.name, v); refresh(); }
      return ok;
    }

    item.row = line;
    line.append(label, control(item, commit), reset);
    return line;
  }

  /* First sentence up front, the rest behind "more". */
  function describe(text) {
    var wrap = el('div', 'cfg-desc');
    var firstLine = text.split('\n')[0];
    var cut = /^(.*?[.!?])\s+(?=[A-Z])/.exec(firstLine);
    var lead = cut ? cut[1] : firstLine;
    var rest = text.slice(lead.length).trim();
    wrap.append(el('p', '', lead));
    if (rest) {
      var more = el('details');
      more.append(el('summary', '', 'more'), el('p', 'cfg-more', rest));
      wrap.append(more);
    }
    return wrap;
  }

  function buildForm(groups) {
    var advancedBox = null;
    groups.forEach(function (group) {
      var set = el('fieldset', 'cfg-group');
      set.append(el('legend', '', group.title));
      group.blocks.forEach(function (block) {
        var part = el('div', 'cfg-block');
        if (block.text) { part.append(describe(block.text)); }
        block.items.forEach(function (item) { part.append(row(item)); });
        set.append(part);
      });
      if (!group.advanced) {
        form.append(set);
        return;
      }
      if (!advancedBox) {
        advancedBox = el('details', 'cfg-adv');
        advancedBox.append(el('summary', '', 'advanced: sizes, offsets and delays'));
        form.append(advancedBox);
      }
      advancedBox.append(set);
    });
    return advancedBox;
  }


  /* ------------------------------------------------------------------
     3. The sketch
     Every value goes onto the sketch as the same custom property FoxOne
     uses. Whole numbers go on as data attributes too, because CSS cannot
     switch `display` from a number.
     FoxOne measures some widths in vw, a share of the window. The sketch
     is not a window, so vw becomes cqw, the same share of the sketch's bar.
     What happens on hover and focus is plain CSS in style.css, built on
     these values. The only script is the click on a tab.
     ------------------------------------------------------------------ */

  function drawSketch() {
    items.forEach(function (item) {
      var v = state.get(item.name);
      fx.style.setProperty(item.name, v.replace(/(\d)vw\b/g, '$1cqw'));
      if (/^\d+$/.test(v)) { fx.setAttribute('data-' + item.name.slice(2), v); }
    });
  }

  /* Clicking a tab selects it and puts its address into the URL field. A
     tab without an address is a fresh tab, which FoxOne treats differently
     (bookmarks bar stays down). */
  function wireSketch() {
    var tabs = fx.querySelectorAll('.fx-tab');
    var field = fx.querySelector('.fx-url-text');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (other) { other.classList.toggle('is-sel', other === tab); });
        var url = tab.dataset.url;
        var slash = url.indexOf('/');
        field.textContent = '';
        fx.toggleAttribute('data-fresh', !url);
        if (!url) {
          field.append(el('i', '', 'Search or enter address'));
        } else {
          field.append(slash === -1 ? url : url.slice(0, slash), el('i', '', slash === -1 ? '' : url.slice(slash)));
        }
      });
    });
  }


  /* ------------------------------------------------------------------
     4. Output
     ------------------------------------------------------------------ */

  /* Dark palette values. In the import layout they go into a dark media
     block, otherwise they would apply in light mode as well. */
  function darkOnly(name) { return /^--uc-color-/.test(name) || name === '--uc-tab-hover-text'; }
  function isLight(name) { return /^--uc-light-/.test(name); }
  /* userContent.css has no --uc-light-* names. Its light values carry the
     plain names inside a light media block. */
  function lightTwin(name) { return name.replace(/^--uc-light-/, '--uc-'); }
  /* Settings that userContent.css repeats in its own CONFIG block. */
  var SHARED = ['--uc-rounded', '--uc-border-radius'];

  /* about:blank is coloured through a filter chain. For a neutral grey the
     chain can be worked out, for any other colour it cannot. */
  function greyFilter(hex) {
    var v = hex6(hex);
    var r = parseInt(v.slice(1, 3), 16), g = parseInt(v.slice(3, 5), 16), b = parseInt(v.slice(5, 7), 16);
    if (r !== g || g !== b) { return ''; }
    return 'brightness(0) invert(' + Number((r / 255).toFixed(3)) + ')';
  }

  /* What userContent.css needs, sorted by where it goes. */
  function contentChanges() {
    var out = { plain: [], dark: [], light: [], blankByHand: [] };
    changedItems().forEach(function (item) {
      var v = state.get(item.name);
      if (SHARED.indexOf(item.name) !== -1) { out.plain.push([item.name, v]); }
      else if (darkOnly(item.name)) { out.dark.push([item.name, v]); }
      else if (isLight(item.name)) { out.light.push([lightTwin(item.name), v]); }
    });
    [['--uc-color-base', out.dark, 'dark'], ['--uc-light-color-base', out.light, 'light']].forEach(function (pair) {
      var item = byName.get(pair[0]);
      if (!item || !changed(item)) { return; }
      var chain = greyFilter(state.get(item.name));
      if (chain) { pair[1].push(['--uc-blank-filter', chain]); } else { out.blankByHand.push(pair[2]); }
    });
    return out;
  }

  function lines(list, indent) {
    return list.map(function (pair) { return indent + pair[0] + ': ' + pair[1] + ';\n'; }).join('');
  }
  function mediaBlock(scheme, list) {
    if (!list.length) { return ''; }
    return '\n@media (prefers-color-scheme: ' + scheme + ') {\n  :root {\n' + lines(list, '    ') + '  }\n}\n';
  }
  function rootBlock(list) {
    return list.length ? '\n:root {\n' + lines(list, '  ') + '}\n' : '';
  }

  /* Import layout: your own file, FoxOne imported, only the changes. */
  function importChrome() {
    var plain = [], dark = [];
    changedItems().forEach(function (item) {
      (darkOnly(item.name) ? dark : plain).push([item.name, state.get(item.name)]);
    });
    return '@import "FoxOne/userChrome.css";\n' + rootBlock(plain) + mediaBlock('dark', dark);
  }
  function importContent() {
    var c = contentChanges();
    return '@import "FoxOne/userContent.css";\n' + rootBlock(c.plain) + mediaBlock('dark', c.dark) + mediaBlock('light', c.light);
  }

  /* Whole files: FoxOne's own file with the values written in place. */
  function fullChrome() {
    var out = src.chrome;
    changedItems().sort(function (a, b) { return b.start - a.start; }).forEach(function (item) {
      out = out.slice(0, item.start) + state.get(item.name) + out.slice(item.end);
    });
    return out;
  }

  /* Replaces the value of the nth declaration of a name. userContent.css
     declares each palette colour twice, dark first and light second. */
  function patchNth(text, name, nth, value) {
    var re = new RegExp('(^[ \\t]*' + name + '\\s*:\\s*)([^;]+?)(\\s*;)', 'gm');
    var seen = 0, old = null;
    var out = text.replace(re, function (all, head, was, tail) {
      seen += 1;
      if (seen !== nth) { return all; }
      old = was;
      return head + value + tail;
    });
    return old === null ? null : { text: out, old: old };
  }

  function fullContent() {
    var c = contentChanges();
    var text = src.content, done = [], missed = [];
    function apply(list, nth, tag) {
      list.forEach(function (pair) {
        var hit = patchNth(text, pair[0], nth, pair[1]);
        if (!hit) { missed.push(pair[0]); return; }
        text = hit.text;
        done.push([pair[0], pair[1], (tag ? tag + ', ' : '') + 'was ' + hit.old]);
      });
    }
    apply(c.plain, 1, '');
    apply(c.dark, 1, 'dark');
    apply(c.light, 2, 'light');
    return { text: text, done: done, missed: missed };
  }

  function summary(list) {
    if (!list.length) { return '/* Nothing changed here. The download is FoxOne\'s own file. */'; }
    var width = Math.max.apply(null, list.map(function (r) { return (r[0] + r[1]).length; }));
    return list.map(function (r) {
      var decl = r[0] + ': ' + r[1] + ';';
      return decl + ' '.repeat(width + 5 - decl.length) + '/* ' + r[2] + ' */';
    }).join('\n');
  }

  /* The two files as they stand right now. `view` is what the page shows,
     `file` is what the download holds. */
  function build() {
    if (mode === 'import') {
      var a = importChrome(), b = importContent();
      return { chrome: { view: a, file: a }, content: { view: b, file: b }, missed: [] };
    }
    var content = fullContent();
    return {
      chrome: {
        view: summary(changedItems().map(function (i) { return [i.name, state.get(i.name), 'was ' + i.value]; })),
        file: fullChrome()
      },
      content: { view: summary(content.done), file: content.text },
      missed: content.missed
    };
  }

  var MODE_TEXT = {
    full: 'FoxOne\'s two files with your values written into them. Replace the files in your profile\'s chrome folder and restart Firefox. After an update, open your bookmark of this page and download again.',
    import: 'Your own two files, which import FoxOne from a FoxOne folder next to them and hold only what you changed. An update then replaces the files in that folder and leaves yours alone.'
  };

  function notes(c, missed) {
    var list = [];
    var touched = function (name) { var i = byName.get(name); return i && changed(i); };
    var anyColour = changedItems().some(function (i) { return i.type === 'color'; });
    var tabWidths = touched('--uc-active-tab-width') || touched('--uc-inactive-tab-width');

    if (touched('--uc-color-accent') || touched('--uc-light-color-accent')) {
      list.push('A few rules in userChrome.css cannot read variables and hold the accent as a literal: the selected rows in the sidebar and the Library window. They keep the default amber. <a href="customisation.html#color-palette">Customisation</a> lists the values to search for.');
    }
    if (c.blankByHand.length) {
      list.push('<code>about:blank</code> keeps its default colour in the ' + c.blankByHand.join(' and the ') + ' scheme. It is painted through a filter chain, <code>--uc-blank-filter</code> in userContent.css, and this page can only work that out for a neutral grey. Tune the chain by hand or set <code>--uc-blank-canvas: 0</code>.');
    }
    if (anyColour) {
      list.push('userContent.css has one colour of its own, the control hairline <code>--uc-color-border</code>. It keeps its default.');
    }
    if (tabWidths && mode === 'import') {
      list.push('Tab widths set in your own file apply at every window width. FoxOne normally widens tabs on wide windows.');
    }
    if (tabWidths && mode === 'full') {
      list.push('The two tab widths are the narrow-window pair. From about 1710 physical pixels FoxOne switches to a wider pair, which sits in media queries below the CONFIG block.');
    }
    if (missed.length) {
      list.push('Not found in userContent.css and left as it was: <code>' + missed.join('</code>, <code>') + '</code>. Change it by hand.');
    }
    return list;
  }

  function writeAddress() {
    var params = new URLSearchParams();
    changedItems().forEach(function (item) { params.set(item.name.slice(2), state.get(item.name)); });
    var hash = params.toString();
    history.replaceState(null, '', hash ? '#' + hash : location.pathname + location.search);
  }

  function readAddress() {
    new URLSearchParams(location.hash.slice(1)).forEach(function (value, key) {
      var item = byName.get('--' + key);
      if (item && valid(item, value)) { state.set(item.name, value); }
    });
  }

  var current = null;

  function refresh() {
    items.forEach(function (item) { item.row.classList.toggle('is-changed', changed(item)); });
    drawSketch();
    writeAddress();

    current = build();
    $('out-chrome').textContent = current.chrome.view;
    $('out-content').textContent = current.content.view;
    $('cfg-mode-text').textContent = MODE_TEXT[mode];
    $('cfg-copy-chrome').hidden = $('cfg-copy-content').hidden = mode === 'full';

    var count = changedItems().length;
    $('cfg-count').textContent = count === 0 ? 'no changes' : count === 1 ? '1 change' : count + ' changes';
    $('cfg-reset-all').hidden = count === 0;
    $('cfg-link-note').hidden = count === 0;

    var list = $('cfg-notes');
    list.textContent = '';
    /* The notes are fixed sentences from this file. Setting names in them
       come from the CSS and match --[\w-]+, so innerHTML holds no user text. */
    notes(contentChanges(), current.missed).forEach(function (html) {
      var li = el('li');
      li.innerHTML = html;
      list.append(li);
    });
  }

  function download(name, text) {
    var link = el('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/css' }));
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  }

  function wire() {
    $('cfg-dl-chrome').addEventListener('click', function () { download('userChrome.css', current.chrome.file); });
    $('cfg-dl-content').addEventListener('click', function () { download('userContent.css', current.content.file); });

    [['cfg-copy-chrome', 'chrome'], ['cfg-copy-content', 'content']].forEach(function (pair) {
      var button = $(pair[0]);
      button.addEventListener('click', function () {
        navigator.clipboard.writeText(current[pair[1]].file).then(function () {
          button.textContent = 'copied';
          setTimeout(function () { button.textContent = 'copy'; }, 1200);
        });
      });
    });

    $('cfg-reset-all').addEventListener('click', function () {
      items.forEach(function (item) {
        state.set(item.name, item.value);
        item.show(item.value);
        item.row.classList.remove('is-bad');
      });
      refresh();
    });

    root.querySelectorAll('[data-mode]').forEach(function (button) {
      button.addEventListener('click', function () {
        mode = button.dataset.mode;
        root.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
        refresh();
      });
    });

    root.querySelectorAll('[data-scheme]').forEach(function (button) {
      button.addEventListener('click', function () {
        fx.dataset.scheme = button.dataset.scheme;
        root.querySelectorAll('[data-scheme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      });
    });

    /* The output column sticks below the sketch, so it has to know how
       tall the sketch is. */
    var stage = $('cfg-stage');
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        root.style.setProperty('--cfg-stage-h', stage.offsetHeight + 'px');
      }).observe(stage);
    }
  }


  /* ------------------------------------------------------------------
     Start
     ------------------------------------------------------------------ */

  function load(url) {
    return fetch(url).then(function (response) {
      if (!response.ok) { throw new Error(url + ' answered ' + response.status); }
      return response.text();
    });
  }

  Promise.all([load(root.dataset.chrome), load(root.dataset.content)]).then(function (files) {
    src.chrome = files[0];
    src.content = files[1];

    var groups = parseConfig(src.chrome);
    groups.forEach(function (group) {
      group.blocks.forEach(function (block) {
        block.items.forEach(function (item) {
          classify(item);
          items.push(item);
          byName.set(item.name, item);
          state.set(item.name, item.value);
        });
      });
    });
    if (!items.length) { throw new Error('CONFIG block is empty'); }

    var advancedBox = buildForm(groups);
    readAddress();
    items.forEach(function (item) { item.show(state.get(item.name)); });
    /* A link that changes an advanced setting should not hide it. */
    if (advancedBox && items.some(function (i) {
      return changed(i) && advancedBox.contains(i.row);
    })) { advancedBox.open = true; }

    var version = /FoxOne\s+([\d.]+)/.exec(src.chrome);
    $('cfg-version').textContent = version ? 'FoxOne ' + version[1] : '';

    /* A bookmark opened in a tab that already shows this page changes only
       the address. Start again from the defaults and read it. */
    window.addEventListener('hashchange', function () {
      items.forEach(function (item) { state.set(item.name, item.value); });
      readAddress();
      items.forEach(function (item) {
        item.show(state.get(item.name));
        item.row.classList.remove('is-bad');
      });
      refresh();
    });

    wire();
    wireSketch();
    refresh();
    statusLine.hidden = true;
    root.hidden = false;
  }).catch(function (error) {
    statusLine.textContent = 'The configurator could not load FoxOne\'s files (' + error.message + '). Reload the page, or edit the CONFIG block by hand as described under Customisation.';
    statusLine.classList.add('is-bad');
  });
}());
