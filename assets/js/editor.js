/* Editor kode GDScript ringan: textarea transparan + syntax highlighting. */
const CodeEditor = (() => {
  const KEYWORDS = new Set([
    'var', 'func', 'if', 'elif', 'else', 'for', 'while', 'return', 'break',
    'continue', 'pass', 'in', 'and', 'or', 'not', 'true', 'false', 'null',
    'const', 'match', 'class', 'class_name', 'extends', 'signal', 'enum', 'static',
    'await', 'is', 'as', 'preload', 'load', 'self', 'super', 'onready', 'export'
  ]);

  const BUILTINS = new Set([
    'print', 'range', 'str', 'int', 'float', 'len', 'abs', 'min', 'max',
    'clamp', 'floor', 'ceil', 'round', 'push_error', 'queue_free', 'preload'
  ]);

  const TYPES = new Set([
    'int', 'float', 'bool', 'String', 'Array', 'Dictionary', 'void', 'Variant',
    'Vector2', 'Vector3', 'Rect2', 'Color', 'Node', 'Node2D', 'Node3D', 'CharacterBody2D',
    'CharacterBody3D', 'Area2D', 'Sprite2D', 'AnimatedSprite2D', 'Input',
    'PackedScene', 'CanvasLayer', 'Label', 'Button', 'ProgressBar', 'Timer',
    'Camera2D', 'Camera3D', 'AudioStreamPlayer', 'CollisionShape2D'
  ]);

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function highlight(code) {
    let html = '';
    let lastIndex = 0;
    const pattern = /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;
    let match;

    while ((match = pattern.exec(code)) !== null) {
      html += escapeHtml(code.slice(lastIndex, match.index));
      const raw = match[0];

      if (match[1]) {
        html += `<span class="tok-com">${escapeHtml(raw)}</span>`;
      } else if (match[2]) {
        html += `<span class="tok-str">${escapeHtml(raw)}</span>`;
      } else if (match[3]) {
        html += `<span class="tok-num">${escapeHtml(raw)}</span>`;
      } else if (match[4]) {
        const word = match[4];
        if (KEYWORDS.has(word)) {
          const cls = ['true', 'false', 'null'].includes(word) ? 'tok-lit' : 'tok-kw';
          html += `<span class="${cls}">${word}</span>`;
        } else if (BUILTINS.has(word)) {
          html += `<span class="tok-bi">${word}</span>`;
        } else if (TYPES.has(word)) {
          html += `<span class="tok-type">${word}</span>`;
        } else if (/^\s*\(/.test(code.slice(pattern.lastIndex))) {
          html += `<span class="tok-fn">${word}</span>`;
        } else {
          html += word;
        }
      }

      lastIndex = pattern.lastIndex;
    }

    html += escapeHtml(code.slice(lastIndex));
    return html || ' ';
  }

  function create(mount, options = {}) {
    const minHeight = options.minHeight || 260;
    const onChange = options.onChange || null;
    const onRun = options.onRun || null;

    mount.innerHTML = `<div class="code-editor">
      <div class="editor-viewport">
        <div class="editor-gutter" aria-hidden="true"><div class="gutter-lines"></div></div>
        <div class="editor-stage">
          <pre class="editor-highlight" aria-hidden="true"><code></code></pre>
          <textarea class="editor-textarea" spellcheck="false" wrap="off" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Editor kode GDScript"></textarea>
        </div>
      </div>
      <div class="editor-statusbar">
        <span data-editor-pos>Baris 1, Kolom 1</span>
        <span class="editor-lang">GDScript · UTF-8</span>
      </div>
    </div>`;

    const editor = mount.querySelector('.code-editor');
    const viewport = mount.querySelector('.editor-viewport');
    const textarea = mount.querySelector('.editor-textarea');
    const highlightEl = mount.querySelector('.editor-highlight');
    const codeEl = mount.querySelector('.editor-highlight code');
    const gutter = mount.querySelector('.gutter-lines');
    const posEl = mount.querySelector('[data-editor-pos]');

    let silent = false;

    function renderHighlight() {
      codeEl.innerHTML = highlight(textarea.value) + '\n';
      const lineCount = textarea.value.split('\n').length;
      let numbers = '';
      for (let i = 1; i <= lineCount; i += 1) numbers += `<span>${i}</span>`;
      gutter.innerHTML = numbers;
      updatePosition();
    }

    function resize() {
      const scrollTop = viewport.scrollTop;
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.max(minHeight, textarea.scrollHeight)}px`;
      viewport.scrollTop = scrollTop;
    }

    function updatePosition() {
      const index = textarea.selectionStart;
      const before = textarea.value.slice(0, index);
      const lines = before.split('\n');
      const line = lines.length;
      const column = lines[lines.length - 1].length + 1;
      if (posEl) posEl.textContent = `Baris ${line}, Kolom ${column}`;
    }

    function ensureCaretVisible() {
      const computed = window.getComputedStyle(textarea);
      const lineHeight = parseFloat(computed.lineHeight) || 21;
      const paddingTop = parseFloat(computed.paddingTop) || 14;
      const before = textarea.value.slice(0, textarea.selectionStart);
      const line = before.split('\n').length - 1;
      const caretTop = paddingTop + line * lineHeight;
      const caretBottom = caretTop + lineHeight;
      const viewTop = viewport.scrollTop;
      const viewBottom = viewTop + viewport.clientHeight;

      if (caretBottom > viewBottom - 8) {
        viewport.scrollTop = caretBottom - viewport.clientHeight + 18;
      } else if (caretTop < viewTop + 4) {
        viewport.scrollTop = Math.max(0, caretTop - 18);
      }
    }

    function emitChange() {
      if (!silent && onChange) onChange(textarea.value);
    }

    function refresh() {
      resize();
      renderHighlight();
      emitChange();
    }

    function handleInput() {
      refresh();
      ensureCaretVisible();
    }

    function updateCursor() {
      updatePosition();
      ensureCaretVisible();
    }

    textarea.addEventListener('input', handleInput);
    textarea.addEventListener('click', updateCursor);
    textarea.addEventListener('keyup', updateCursor);
    textarea.addEventListener('select', updatePosition);
    textarea.addEventListener('scroll', () => {
      highlightEl.scrollLeft = textarea.scrollLeft;
    });

    textarea.addEventListener('keydown', (event) => {
      const isMac = navigator.platform.toUpperCase().includes('MAC');
      const modifier = isMac ? event.metaKey : event.ctrlKey;

      if (event.key === 'Enter' && modifier) {
        event.preventDefault();
        if (onRun) onRun();
        return;
      }

      if (event.key === 'Tab') {
        event.preventDefault();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;

        if (event.shiftKey) {
          const value = textarea.value;
          const lineStart = value.lastIndexOf('\n', start - 1) + 1;
          let lineEnd = value.indexOf('\n', start);
          if (lineEnd === -1) lineEnd = value.length;
          const block = value.slice(lineStart, lineEnd);
          const dedented = block.replace(/^( {1,4}|\t)/, '');
          if (dedented !== block) {
            const removed = block.length - dedented.length;
            textarea.setRangeText(dedented, lineStart, lineEnd, 'preserve');
            const newStart = Math.max(lineStart, start - Math.min(removed, start - lineStart));
            const newEnd = Math.max(newStart, end - removed);
            textarea.selectionStart = newStart;
            textarea.selectionEnd = newEnd;
          }
        } else {
          textarea.setRangeText('\t', start, end, 'end');
        }

        refresh();
        return;
      }

      if (event.key === 'Enter' && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        const start = textarea.selectionStart;
        const before = textarea.value.slice(0, start);
        const lineStart = before.lastIndexOf('\n') + 1;
        const currentLine = before.slice(lineStart);
        const indentMatch = currentLine.match(/^[ \t]*/);
        let indent = indentMatch ? indentMatch[0] : '';
        if (currentLine.replace(/\s+$/, '').endsWith(':')) indent += '\t';
        textarea.setRangeText(`\n${indent}`, start, textarea.selectionEnd, 'end');
        refresh();
        return;
      }

      if (event.key === 'Escape') {
        textarea.blur();
      }
    });

    function setValue(value, options = {}) {
      silent = Boolean(options.silent);
      textarea.value = value;
      textarea.setSelectionRange(0, 0);
      refresh();
      silent = false;
      viewport.scrollTop = 0;
      textarea.scrollLeft = 0;
      highlightEl.scrollLeft = 0;
    }

    setValue(options.value || '', { silent: true });

    return {
      getValue() {
        return textarea.value;
      },
      setValue(value) {
        setValue(value);
      },
      focus() {
        textarea.focus();
      },
      getTextarea() {
        return textarea;
      },
      refresh
    };
  }

  return { create, highlight };
})();
