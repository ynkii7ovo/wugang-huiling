'use strict';

const fieldNotebook = document.getElementById('fieldNotebook');
const notebookText = document.getElementById('notebookText');
let notebookOrigin = null;
let notebookCursor = null;
let noteComposing = false;
let waitingForNotebookBack = false;
let queuedNotebook = null;

const caseNoteCount = (value) => Array.from(value).length + ' 字符';

function reflectCaseNotes(source) {
  const count = caseNoteCount(state.notes);
  const status = canSave ? '已保存到此浏览器' : '仅保留在当前会话';
  for (const id of ['notesInput', 'notebookText']) {
    const box = byId(id);
    if (!box || box === source || box.value === state.notes) continue;
    const old = box.value.length, start = box.selectionStart, end = box.selectionEnd, scroll = box.scrollTop;
    box.value = state.notes;
    if (start === old && end === old) box.setSelectionRange(box.value.length, box.value.length);
    else box.setSelectionRange(start, end);
    box.scrollTop = scroll;
  }
  for (const id of ['noteCount', 'notebookCount']) {
    const node = byId(id);
    if (node) node.textContent = count;
  }
  for (const id of ['noteStatus', 'notebookStatus']) {
    const node = byId(id);
    if (node && node.textContent !== status) node.textContent = status;
  }
}

function writeCaseNotes(source) {
  state.notes = source.value;
  persist(true);
  reflectCaseNotes(source);
}

// An unrelated puzzle save in another open tab must preserve the latest notes.
function readSavedCaseNotes() {
  if (noteComposing || state.notes !== lastSavedNotes) return;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (typeof saved?.notes !== 'string' || saved.notes === lastSavedNotes) return;
    state.notes = lastSavedNotes = saved.notes;
    reflectCaseNotes(null);
  } catch {
    // A blocked save still leaves the local editor available for the session.
  }
}

function fitNotebook() {
  const viewport = window.visualViewport;
  if (!viewport || !fieldNotebook.open) return;
  fieldNotebook.style.setProperty('--note-height', viewport.height + 'px');
  fieldNotebook.style.setProperty('--note-top', viewport.offsetTop + 'px');
  fieldNotebook.classList.toggle('short-notebook', viewport.height < 330);
}

function openNotebook(trigger, fromHistory = false) {
  if (fieldNotebook.open) return;
  if (waitingForNotebookBack) { queuedNotebook = {trigger}; return; }
  readSavedCaseNotes();
  const viewerOpen = $dialog.open;
  const place = current()?.type === 'web' ? webContextName() : viewerOpen ? byId('dialogTitle')?.textContent.trim() :
    ({desk:'调查台',archive:'证物档案',field:'港区走访',notes:'调查手记'})[view];
  byId('notebookPlace').textContent = place || '潮痕档案馆';
  notebookOrigin = {
    trigger: trigger || document.activeElement, x: window.scrollX, y: window.scrollY,
    viewerScroll: viewerOpen ? $dialog.scrollTop : null, hasHistory: false,
    excerpt: current()?.type === 'web' && webSelection?.route === netRoute() ? webSelection.text : ''
  };
  byId('notebookStamp').textContent = notebookOrigin.excerpt ? '摘录选文' : '记下出处';
  if (fromHistory) notebookOrigin.hasHistory = true;
  else {
    try {
      history.pushState({...history.state, tidemarkNotebook:true}, '', location.href);
      notebookOrigin.hasHistory = true;
    } catch { /* The close button also works in restricted local-file viewers. */ }
  }
  const mixer = document.querySelector('details.sound-popover[open]');
  if (mixer) mixer.open = false;
  reflectCaseNotes(null);
  document.body.classList.add('notebook-open');
  fieldNotebook.showModal();
  fitNotebook();
  window.visualViewport?.addEventListener('resize', fitNotebook);
  window.visualViewport?.addEventListener('scroll', fitNotebook);
  drawIcons(fieldNotebook);
  const atEnd = !notebookCursor || (notebookCursor.start === notebookCursor.length && notebookCursor.end === notebookCursor.length);
  const end = notebookText.value.length;
  notebookText.setSelectionRange(atEnd ? end : notebookCursor.start, atEnd ? end : notebookCursor.end);
  if (matchMedia('(pointer: fine)').matches) notebookText.focus({preventScroll:true});
  else byId('notebookTitle').focus({preventScroll:true});
  notebookText.scrollTop = notebookCursor ? notebookCursor.scroll : notebookText.scrollHeight;
}

function finishNotebook() {
  if (fieldNotebook.open || !notebookOrigin) return;
  window.visualViewport?.removeEventListener('resize', fitNotebook);
  window.visualViewport?.removeEventListener('scroll', fitNotebook);
  document.body.classList.remove('notebook-open');
  const origin = notebookOrigin;
  notebookOrigin = null;
  if (origin.trigger?.isConnected) origin.trigger.focus({preventScroll:true});
  if (origin.viewerScroll !== null && $dialog.open) $dialog.scrollTop = origin.viewerScroll;
  if (window.scrollY !== origin.y || window.scrollX !== origin.x) window.scrollTo(origin.x, origin.y);
}

function closeNotebook(fromHistory = false) {
  if (!fieldNotebook.open) return;
  const popMarker = !fromHistory && notebookOrigin?.hasHistory && history.state?.tidemarkNotebook;
  if (state.notes !== notebookText.value) writeCaseNotes(notebookText);
  notebookCursor = {start:notebookText.selectionStart, end:notebookText.selectionEnd,
    length:notebookText.value.length, scroll:notebookText.scrollTop};
  fieldNotebook.close();
  finishNotebook();
  if (popMarker) {
    waitingForNotebookBack = true;
    history.back();
  }
}

document.addEventListener('click', (event) => {
  const trigger = event.target.closest?.('[data-open-notebook]');
  if (trigger) openNotebook(trigger);
});
document.addEventListener('keydown', (event) => {
  if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.repeat ||
      event.isComposing || event.keyCode === 229 || event.code !== 'KeyN') return;
  event.preventDefault();
  if (fieldNotebook.open) closeNotebook();
  else openNotebook(null);
});
document.getElementById('notebookClose').addEventListener('click', () => closeNotebook());
document.getElementById('notebookStamp').addEventListener('click', () => {
  const text = notebookText.value;
  const prefix = text && !text.endsWith('\n') ? '\n' : '';
  const address = current()?.type === 'web' && NET_INDEX.has(netRoute()) ? '\n' + netAddress(netRoute()) + '\n' : ' ';
  const excerpt = notebookOrigin?.excerpt ? '「' + notebookOrigin.excerpt + '」\n' : '';
  notebookText.setRangeText(prefix + '【' + byId('notebookPlace').textContent + '】' + address + excerpt,
    text.length, text.length, 'end');
  writeCaseNotes(notebookText);
  notebookText.focus({preventScroll:true});
  notebookText.scrollTop = notebookText.scrollHeight;
});
fieldNotebook.addEventListener('cancel', (event) => { event.preventDefault(); closeNotebook(); });
fieldNotebook.addEventListener('close', finishNotebook);
fieldNotebook.addEventListener('click', (event) => {
  if (event.target !== fieldNotebook) return;
  const r = fieldNotebook.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
    closeNotebook();
});
document.addEventListener('compositionstart', (event) => {
  if (event.target.matches('#notesInput, #notebookText')) noteComposing = true;
});
document.addEventListener('compositionend', (event) => {
  if (!event.target.matches('#notesInput, #notebookText')) return;
  noteComposing = false;
  if (event.target.value !== state.notes) writeCaseNotes(event.target);
});
window.addEventListener('storage', (event) => {
  if (event.key === key) readSavedCaseNotes();
});
window.addEventListener('popstate', (event) => {
  if (waitingForNotebookBack) {
    waitingForNotebookBack = false;
    if (queuedNotebook) {
      const next = queuedNotebook;
      queuedNotebook = null;
      openNotebook(next.trigger);
    }
  } else if (event.state?.tidemarkNotebook) openNotebook(null, true);
  else if (fieldNotebook.open) closeNotebook(true);
});
