(function(){
  const $ = sel => document.querySelector(sel);
  const titleEl = $('#title');
  const editor = $('#editor');
  const lastSavedEl = $('#lastSaved');
  const p = {
    title: $('#pTitle'), created: $('#pCreated'), updated: $('#pUpdated'), size: $('#pSize'),
    words: $('#pWords'), chars: $('#pChars'), lines: $('#pLines')
  };
  const counts = {
    chars: $('#charCount'), words: $('#wordCount'), lines: $('#lineCount'), sel: $('#selCount'), cursor: $('#cursorPos')
  };
  const autoSaveChk = $('#autoSaveChk');
  const fileInput = $('#fileInput');
  const toast = $('#toast');
  const themeBtn = $('#themeBtn');
  const newBtn = $('#newBtn');
  const openBtn = $('#importBtn');
  const saveBtn = $('#saveBtn');
  const downloadBtn = $('#downloadBtn');

  let note = {
    id: crypto.randomUUID(),
    title: '',
    content: '',
    createdAt: new Date().toISOString(),
    updatedAt: null
  };

  const THEME_KEY = 'notepad.theme';
  const savedTheme = localStorage.getItem(THEME_KEY);
  if(savedTheme){ document.documentElement.setAttribute('data-theme', savedTheme); }
  themeBtn.addEventListener('click', toggleTheme);
  function toggleTheme(){
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', cur);
    localStorage.setItem(THEME_KEY, cur);
  }

  const KEY_PREFIX = 'notepad.note.';
  function storageKey(id){ return KEY_PREFIX + id; }

  function saveNote(manual=false){
    note.title = titleEl.value.trim();
    note.content = editor.value;
    note.updatedAt = new Date().toISOString();
    localStorage.setItem(storageKey(note.id), JSON.stringify(note));
    updateMeta();
    if(manual) showToast('Saved');
  }

  function loadNote(obj){
    note = obj;
    titleEl.value = obj.title || '';
    editor.value = obj.content || '';
    lastSavedEl.textContent = obj.updatedAt ? fmtDate(obj.updatedAt) : '—';
    updateCounts();
    updateMeta();
  }

  function newNote(){
    note = { id: crypto.randomUUID(), title:'', content:'', createdAt: new Date().toISOString(), updatedAt: null };
    titleEl.value = '';
    editor.value = '';
    updateCounts();
    updateMeta();
    showToast('New note');
    editor.focus();
  }

  function fmtDate(iso){ try{ return new Date(iso).toLocaleString(); }catch(e){ return '—'; } }
  function byteSize(str){ return new Blob([str]).size; }
  function plural(n, s){ return n + ' ' + s + (n===1?'':'s'); }

  function updateCounts(){
    const text = editor.value;
    const chars = text.length;
    const words = (text.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9_]+(?:'[A-Za-z]+)?/g) || []).length;
    const lines = text.split(/\n/).length;
    const sel = editor.selectionEnd - editor.selectionStart;
    const {row, col} = caretRowCol(editor);
    counts.chars.textContent = chars;
    counts.words.textContent = words;
    counts.lines.textContent = lines;
    counts.sel.textContent = sel;
    counts.cursor.textContent = `${row}:${col}`;

    p.words.textContent = words;
    p.chars.textContent = chars;
    p.lines.textContent = lines;
    p.size.textContent = humanSize(byteSize(text));
  }

  function caretRowCol(textarea){
    const pos = textarea.selectionStart || 0;
    const upTo = textarea.value.substring(0, pos);
    const rows = upTo.split(/\n/);
    const row = rows.length;
    const col = rows[rows.length-1].length + 1;
    return {row, col};
  }

  function updateMeta(){
    p.title.textContent = titleEl.value.trim() || 'Untitled note';
    p.created.textContent = fmtDate(note.createdAt);
    p.updated.textContent = note.updatedAt ? fmtDate(note.updatedAt) : '—';
    lastSavedEl.textContent = note.updatedAt ? fmtDate(note.updatedAt) : '—';
  }

  function debounce(fn, wait=400){ let t; return function(...args){ clearTimeout(t); t = setTimeout(()=>fn.apply(this,args), wait); }; }
  function showToast(msg){ toast.textContent = msg; toast.classList.add('show'); setTimeout(()=> toast.classList.remove('show'), 1200); }
  function humanSize(bytes){ if(bytes < 1024) return bytes + ' bytes'; const units = ['KB','MB','GB']; let i= -1; do{ bytes = bytes/1024; i++; }while(bytes >= 1024 && i < units.length-1); return bytes.toFixed(2) + ' ' + units[i]; }

  openBtn.addEventListener('click', ()=> fileInput.click());
  fileInput.addEventListener('change', async (e)=>{
    const file = e.target.files[0]; if(!file) return;
    const text = await file.text();
    newNote();
    titleEl.value = file.name.replace(/\.(txt|md|text)$/i, '');
    editor.value = text; updateCounts(); saveNote();
    showToast('Opened "' + file.name + '"');
    fileInput.value = '';
  });

  downloadBtn.addEventListener('click', ()=>{
    const name = (titleEl.value.trim() || 'Untitled') + '.txt';
    const blob = new Blob([editor.value], {type:'text/plain'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  });

  saveBtn.addEventListener('click', ()=> saveNote(true));

  const autoSave = debounce(()=>{ if(autoSaveChk.checked) saveNote(false); }, 700);
  editor.addEventListener('input', ()=>{ updateCounts(); autoSave(); });
  titleEl.addEventListener('input', ()=>{ p.title.textContent = titleEl.value.trim() || 'Untitled note'; autoSave(); });

  ['keyup','click','selectionchange'].forEach(evt=> editor.addEventListener(evt, updateCounts));

  newBtn.addEventListener('click', newNote);

  document.addEventListener('keydown', (e)=>{
    const mod = e.metaKey || e.ctrlKey;
    if(mod && e.key.toLowerCase()==='s'){ e.preventDefault(); saveNote(true); }
    if(mod && e.key.toLowerCase()==='n'){ e.preventDefault(); newNote(); }
    if(mod && e.key.toLowerCase()==='o'){ e.preventDefault(); openBtn.click(); }
    if(mod && e.key.toLowerCase()==='j'){ e.preventDefault(); toggleTheme(); }
  });

  newNote();
  updateCounts();
  editor.focus();
})();