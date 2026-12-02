'use strict';

const archiveSeriesNames = ['岸台值班档案', '线路与机务档案', '复核随件'];
const archiveSeriesIndex = { '01':0, '02':0, '03':0, '04':1, '05':1, '06':1, '07':2, '08':2, '09':2 };
const recordSeries = (item) => archiveSeriesNames[archiveSeriesIndex[item.id]];
const recordNumber = (item) => '港声·017·' + item.id;
let catalogueSeries = '';
let expectedCatalogueReturn = null;

function catalogueTerm(value) {
  return String(value).normalize('NFKC').toLowerCase().replace(/[\s·.\-—–/／]/g, '');
}

function catalogueRecord(item) {
  const pinned = state.pins.includes(item.id), read = state.seen.includes(item.id);
  const status = pinned ? '已标记' : read ? '已调阅' : '待调阅';
  return '<li><a class="catalog-record" data-action="catalogRecord" data-value="' + item.id +
    '" href="#/archive/' + item.id + '" aria-label="调阅' + item.title + '，' + recordNumber(item) + '">' +
    '<span class="register-id">' + recordNumber(item) + '</span>' +
    '<span class="register-title"><strong>' + item.title + '</strong><small>' + item.accession + '</small></span>' +
    '<span class="register-series">' + recordSeries(item) + '</span>' +
    '<span class="register-status' + (pinned ? ' marked' : '') + '">' + status + '</span></a></li>';
}

function writeGameAddress(hash, mode, data) {
  try {
    history[mode](data, '', hash);
    return true;
  } catch {
    return false;
  }
}

function openCatalogueRecord(id, link = null) {
  const item = getItem(id);
  if (!item || item.chapter > state.stage) {
    writeGameAddress('#/archive', 'replaceState', null);
    toast('这件原件尚未调入当前卷宗。');
    return;
  }
  if (link) writeGameAddress(link.hash, 'pushState', {fromTidemarkCatalogue:true});
  openEvidence(id, false, false, true);
  if (link) returnFocus = link;
}

function leaveCatalogueRecord() {
  if (!/^#\/archive\/\d{2}$/.test(location.hash)) return;
  if (history.state?.fromTidemarkCatalogue) {
    expectedCatalogueReturn = '#/archive';
    history.back();
  } else writeGameAddress('#/archive', 'replaceState', null);
}

function followGameAddress() {
  if (location.hash.startsWith('#/web/')) {
    let route;
    try { route = decodeURIComponent(location.hash.slice(6)); } catch { return; }
    if (safeNetRoute(route)) {
      if (fieldNotebook.open) closeNotebook(true);
      const entry=history.state?.tidemarkWeb;
      if(entry && state.web.tabs[entry.tab]?.past[entry.pos]===route){
        if(current()?.type==='web')rememberWebScroll();
        state.web.active=entry.tab;
        state.web.tabs[entry.tab].pos=entry.pos;
        if(current()?.type!=='web')openModal({type:'web',n:Math.min(state.stage,3)},!!current());
        else {netMessage='';refreshNet();}
        persist();
        return;
      }
      openHarbourBrowser(Math.min(state.stage,3), false, route, null);
    }
    return;
  }
  if (expectedCatalogueReturn === location.hash) {
    expectedCatalogueReturn = null;
    return;
  }
  expectedCatalogueReturn = null;
  const route = /^#\/(desk|field|archive|notes)(?:\/(\d{2}))?$/.exec(location.hash);
  if (!route && location.hash) return;
  const target = route?.[1] || 'desk', id = target === 'archive' ? route?.[2] : null;
  if (fieldNotebook.open) closeNotebook(true);
  if ($dialog.open) closeModal(false);
  if (view !== target) changeView(target, false);
  if (id) openCatalogueRecord(id);
}

window.addEventListener('hashchange', followGameAddress);
