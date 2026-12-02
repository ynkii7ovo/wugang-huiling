'use strict';

const NET_SITES = {
  paper: {name:'芦岬晚报', host:'wanbao.lujia.test', sub:'旧报资料库', image:'web-printroom.webp', caption:'旧报库把末班排字房的桌面留了下来。'},
  forum: {name:'潮汐巷', host:'chaoxiang.lujia.test', sub:'街坊论坛', image:'web-alley.webp', caption:'街坊拍下的芦岬老街。'},
  office: {name:'岸务资料室', host:'ziliao.lujia.test', sub:'岸务档案公开查阅', image:'switchboard.webp', caption:'岸台留存的旧交换设备。'},
  post: {name:'西堤邮务', host:'youchu.lujia.test', sub:'寄存与回联服务', image:'web-postcounter.webp', caption:'西堤旧邮所寄存窗口。'}
};
const NET_ARTICLES = [...WEB_PRESS,...WEB_FORUM,...WEB_OFFICE,...WEB_POST];
const NET_INDEX = new Map(NET_ARTICLES.map(a => [a.id,a]));
const NET_SEARCH = 'suo.lujia.test';
const NET_CASES = [
  {title:'同一个时刻', prompt:'旧报和岸台簿都记了来铃的时刻。两处数字能不能算两次核时？沿晚报的旧稿追到交存记录，把两份能说明来历的网页夹下来。', start:'paper/morning', leads:['从晚报的港埠短讯往下读。旧库在报道下面保留了入库附记。','找排字房的底样，再沿它的来源查资料室的送排条交存登记。']},
  {title:'摘下来的牌子', prompt:'街坊记得，那块牌子曾经挂在西墙二架。资料室如今把它列作陈列品。对读柜卡的两次登记，再找一个见过牌座的人。', start:'forum/enamel', leads:['街坊帖的回忆提到了双钩。资料室里按柜位查到的现行卡还保留着旧版入口。','看同一张柜卡的历史登记，区分柜位、用途、挂法和经手科室。']},
  {title:'第三声是谁敲的', prompt:'论坛上流传着一段三声轻响。找到亲手录下网上那段声音的人，引用他自己的回帖，再用晚报勘误和资料室的录音登记核对。', start:'forum/replay', leads:['不要只看楼主。有人在回帖中描述了自己的手、杯子和录音机。','一份勘误讲录音怎样刊出，另一张资料卡写着展台示范的来历。两张都要看。']},
  {title:'退回了什么', prompt:'旧邮件查件单上写着“退回”。档案原件也退了吗？从移交台的存根查出回执号，沿邮务轨迹读到最后一站。', start:'office/list-transfer', leads:['移交台存根上的编号能在西堤邮务的查件窗口使用。','对照寄存细则分清原件与回联。退件两个字并没有说清退回的是哪一张纸。']}
];
const NET_FINDINGS = [
  '报上的时刻照同一张蓝色送排条排过，两条著录只能算一处报时。',
  '西墙二架的双钩没有改，改的是牌座的用途。能摘下来出借的牌子，不能替一条线定地址。',
  '铜边讲的是二〇一二年的展台示范。那三下搪瓷杯声有自己的出处，须与一九九八年的原带分开。',
  '回来的是回联。原件仍在寄存架上，领取人的签字一栏始终空着。'
];
let webSelection = null;
document.addEventListener('selectionchange',()=>{
  const selection=getSelection(),doc=document.querySelector('#netViewport .net-document');
  if(!doc||!selection||selection.isCollapsed||!doc.contains(selection.anchorNode)||!doc.contains(selection.focusNode))return;
  const text=selection.toString().trim();
  if(text)webSelection={route:netRoute(),text};
});
document.addEventListener('pointerdown',e=>{if(e.target.closest?.('#netViewport'))webSelection=null;},true);
function webNotesShelf() {
  const w=state.web;
  if(!w.solved.length&&!w.clips.length&&!w.citation)return '';
  return '<section class="surface notes-foot"><h2>网上来源</h2>'+
    w.solved.map(n=>'<p class="finding"><b>'+fieldNames[n]+'</b>'+NET_FINDINGS[n]+'</p>').join('')+
    (w.clips.includes('paper/margin')?'<p class="net-scrap">晚报广告纸的背面，那行越界的铅笔字，也夹在了这里。</p>':'')+
    '<div class="web-note-links">'+w.clips.map(id=>netLink(id,NET_INDEX.get(id).title)).join('')+'</div>'+
    (w.citation?'<p>'+netLink(w.citation.split('#')[0],currentCitationText())+'</p>':'')+'</section>';
}
const freshNetTab = () => ({past:['home'], pos:0, scroll:[0], authorOnly:false});
function safeNetRoute(r) {
  if (typeof r !== 'string' || r.length>220) return false;
  if (NET_INDEX.has(r) || Object.hasOwn(NET_SITES,r) || ['home','clips'].includes(r)) return true;
  if (/^case:[0-3]$/.test(r)) return true;
  if (r.startsWith('search:')) return !!r.slice(7).trim();
  if (r.startsWith('section:')) {
    const [,site,...tail]=r.split(':');
    return NET_ARTICLES.some(a=>a.id.startsWith(site+'/') && a.section===tail.join(':') && !a.unindexed);
  }
  return false;
}
function cleanWeb(raw) {
  const x = raw && typeof raw==='object' ? raw : {};
  const cleanIds=(a)=>Array.isArray(a)?[...new Set(a.filter(id=>NET_INDEX.has(id)))]:[];
  const tabs=(Array.isArray(x.tabs)?x.tabs:[]).slice(0,6).map(t=>{
    const entries=Array.isArray(t?.past)?t.past.slice(-40):[];
    if(!entries.length || !entries.every(safeNetRoute))return freshNetTab();
    return {past:entries,pos:Math.max(0,Math.min(entries.length-1,Number(t.pos)|0)),
      scroll:entries.map((_,i)=>Math.max(0,Number(t.scroll?.[i])||0)),authorOnly:t.authorOnly===true};
  });
  if(!tabs.length)tabs.push(freshNetTab());
  return {tabs,active:Math.max(0,Math.min(tabs.length-1,Number(x.active)|0)),visits:cleanIds(x.visits),clips:cleanIds(x.clips),
    solved:[...new Set((Array.isArray(x.solved)?x.solved:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<4))],
    citation: typeof x.citation==='string' && x.citation.length<140?x.citation:'',
    shipments:(Array.isArray(x.shipments)?x.shipments:[]).filter(k=>Object.hasOwn(WEB_SHIPMENTS,k)),
    shownParcel: typeof x.shownParcel==='string'?x.shownParcel.slice(0,24):'',
    draft:Array.from({length:4},(_,i)=>{
      const d=x.draft?.[i]||{};
      return Object.fromEntries(['proof','source','answer','field'].filter(k=>typeof d[k]==='string'&&d[k].length<100).map(k=>[k,d[k]]));
    }),hints:[0,1,2,3].map(i=>Math.max(0,Math.min(2,Number(x.hints?.[i])|0)))};
}
const netTab = () => state.web.tabs[state.web.active];
const netRoute = () => netTab().past[netTab().pos];
const webDone = n => n < state.stage || state.web.solved.includes(n);
const currentWebAct = () => Math.min(Math.max(0,current()?.type==='web'?current().n:state.stage),3);
let netMessage = '';

function netTitle(route) {
  if(NET_INDEX.has(route))return NET_INDEX.get(route).title;
  if(Object.hasOwn(NET_SITES,route))return NET_SITES[route].name;
  if(route.startsWith('section:'))return route.split(':').slice(2).join(':');
  if(route.startsWith('search:'))return route.slice(7)+' · 检索';
  if(route.startsWith('case:'))return NET_CASES[Number(route.slice(5))].title;
  return route==='clips'?'网页夹':'港区检索';
}
function netAddress(route) {
  if(route==='home')return 'https://'+NET_SEARCH+'/';
  if(route==='clips'||route.startsWith('case:'))return 'archive://'+(route==='clips'?'clips':'leads/'+(Number(route.slice(5))+1));
  if(route.startsWith('search:'))return 'https://'+NET_SEARCH+'/?q='+encodeURIComponent(route.slice(7));
  if(route.startsWith('section:')){
    const [,site,...section]=route.split(':');
    return 'https://'+NET_SITES[site].host+'/?section='+encodeURIComponent(section.join(':'));
  }
  const [site,slug]=route.split('/');
  return 'https://'+NET_SITES[site].host+'/'+(slug||'');
}
function parseNetAddress(text) {
  const input=text.trim();
  if(!input)return {route:'home'};
  if(input==='archive://clips')return {route:'clips'};
  if(/^archive:\/\/leads\/[1-4]$/.test(input))return {route:'case:'+(Number(input.at(-1))-1)};
  if(!input.includes('://')&&!/^[\w.-]+\.test(?:[/?#]|$)/i.test(input))
    return {route:'search:'+input.slice(0,150)};
  let url;
  try { url=new URL(input.includes('://')?input:'https://'+input); }catch{return {error:'地址格式有误。'};}
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return {error:'这个地址没有收进港区网络。'};
  if(url.hostname===NET_SEARCH){
    const q=url.searchParams.get('q')?.trim();return {route:q?'search:'+q.slice(0,150):'home'};
  }
  const site=Object.keys(NET_SITES).find(s=>NET_SITES[s].host===url.hostname);
  if(!site)return {error:'港区网络没有收录这个站点，可直接输入关键词检索。'};
  const slug=url.pathname.replace(/^\/+|\/+$/g,'');
  const r=url.searchParams.get('section')?'section:'+site+':'+url.searchParams.get('section'):slug?site+'/'+slug:site;
  return safeNetRoute(r)?{route:r}:{error:'该站没有这个页面。可回站点首页或检索题名。'};
}
function netLink(route,label,cls='') {
  return '<a class="'+cls+'" data-net-link="'+escapeHTML(route)+'" href="#/web/'+encodeURIComponent(route)+'">'+escapeHTML(label)+'</a>';
}
function netButton(op,value,label,extra='') {
  return '<button type="button" data-net-op="'+op+'" data-net-value="'+escapeHTML(String(value))+'" '+extra+'>'+label+'</button>';
}
function rememberWebScroll() {
  const vp=byId('netViewport');
  if(vp)netTab().scroll[netTab().pos]=vp.scrollTop;
}
function visitWebRoute(r, newTab=false) {
  if(!safeNetRoute(r))return;
  if(r.startsWith('case:')&&Number(r.slice(5))>state.stage){netNotice('下一幕的调查便笺尚未打开。');return;}
  rememberWebScroll();
  webSelection=null;
  if(newTab){
    if(state.web.tabs.length>=6){netNotice('已打开六个标签，先合上一页即可继续。');return;}
    state.web.tabs.push(freshNetTab());state.web.active=state.web.tabs.length-1;
  }
  const t=netTab();
  if(t.past[t.pos]!==r){
    t.past=t.past.slice(0,t.pos+1);t.scroll=t.scroll.slice(0,t.pos+1);
    t.past.push(r);t.scroll.push(0);
    if(t.past.length>40){t.past.shift();t.scroll.shift();}
    t.pos=t.past.length-1;
  }
  t.authorOnly=false;
  if(NET_INDEX.has(r)&&!state.web.visits.includes(r))state.web.visits.push(r);
  netMessage='';persist();refreshNet();
}
function netNotice(message) {
  netMessage=message;
  const n=byId('netNotice');
  if(n){n.textContent=message;n.hidden=!message;}
}
function webCaseLink(n) {
  return '<div class="net-case-entry"><span><b>网上查证 · '+NET_CASES[n].title+'</b><small>'+
    (webDone(n)?'本幕网页来源已归卷':'查阅港区网站，核对这一幕的网上来源。')+'</small></span>'+
    button('webLead',n,'line-btn',webDone(n)?'回看来源':'打开浏览器')+'</div>';
}
function openHarbourBrowser(n=Math.min(state.stage,3), lead=false, route=null) {
  n=Math.max(0,Math.min(n,state.stage,3));
  if(current()?.type!=='web')openModal({type:'web',n},!!current());
  if(lead||route)visitWebRoute(route||'case:'+n);
}
function webContextName() {
  const r=netRoute(), article=NET_INDEX.get(r);
  return article?NET_SITES[r.split('/')[0]].name+' · '+article.title:netTitle(r);
}
function browserPage(e) {
  return shell('港区浏览器','网上查证',
    '<div id="netShell"><div id="netChrome"></div><div id="netViewport" tabindex="-1"></div></div>', '港区浏览器');
}
function netChromeHTML() {
  const w=state.web,t=netTab(),route=netRoute(),clipped=w.clips.includes(route);
  const tabs=w.tabs.map((v,i)=>'<div class="net-tab'+(i===w.active?' selected':'')+'">'+
    netButton('tab',i,escapeHTML(netTitle(v.past[v.pos])),'aria-pressed="'+(i===w.active)+'" aria-label="切换标签：'+escapeHTML(netTitle(v.past[v.pos]))+'"')+
    (w.tabs.length>1?netButton('closeTab',i,'×','aria-label="关闭此标签页"'):'')+'</div>').join('');
  return '<div class="net-tabrow"><div class="net-tabstrip" aria-label="浏览器标签">'+tabs+'</div>'+
    netButton('newTab','','＋','aria-label="新建标签页" '+(w.tabs.length>=6?'disabled':''))+'</div>'+
    '<div class="net-location">'+netButton('back','','‹','aria-label="浏览器后退" '+(!t.pos?'disabled':''))+
    netButton('forward','','›','aria-label="浏览器前进" '+(t.pos>=t.past.length-1?'disabled':''))+
    '<form id="netAddressForm"><input id="netAddress" aria-label="输入港区网址或搜索词" enterkeyhint="go" autocomplete="off" spellcheck="false" value="'+escapeHTML(netAddress(route))+'"><button type="submit">前往</button></form></div>'+
    '<div class="net-tools">'+netLink('home','检索首页')+netLink('case:'+currentWebAct(),'调查便笺')+
    netLink('clips','网页夹'+(w.clips.length?' · '+w.clips.length:''))+
    (NET_INDEX.has(route)?netButton('clip','',clipped?'已夹存':'夹存本页','aria-pressed="'+clipped+'"'):'')+'</div>'+
    '<div id="netNotice" role="status" '+(netMessage?'':'hidden')+'>'+escapeHTML(netMessage)+'</div>';
}
function refreshNet(keep=false) {
  const chrome=byId('netChrome'),vp=byId('netViewport');
  if(!chrome||!vp||current()?.type!=='web')return;
  const top=keep?vp.scrollTop:netTab().scroll[netTab().pos]||0;
  chrome.innerHTML=netChromeHTML();
  const r=netRoute();
  vp.innerHTML=netContent(r);
  vp.scrollTop=top;
  const selected=chrome.querySelector('.net-tab.selected'), strip=chrome.querySelector('.net-tabstrip');
  if(selected&&strip) {
    if(selected.offsetLeft<strip.scrollLeft)strip.scrollLeft=selected.offsetLeft;
    else if(selected.offsetLeft+selected.offsetWidth>strip.scrollLeft+strip.clientWidth)strip.scrollLeft=selected.offsetLeft+selected.offsetWidth-strip.clientWidth;
  }
}
function netHome() {
  const sites=Object.entries(NET_SITES).map(([k,s])=>'<li>'+netLink(k,s.name,'net-bookmark '+k)+'<small>'+s.sub+'</small></li>').join('');
  return '<main class="net-home"><h1>港区检索</h1><p>芦岬港地方网页索引</p>'+netSearchForm('')+
    '<h2>常用站点</h2><ul class="net-bookmarks">'+sites+'</ul><div class="net-home-lead"><b>本幕待查</b>'+
    netLink('case:'+currentWebAct(),NET_CASES[currentWebAct()].title)+'</div></main>';
}
function netSearchForm(q) {
  return '<form id="netSearchForm" class="net-search-form"><input id="netQuery" aria-label="检索港区网页" placeholder="输入题名、关键词或旧称" enterkeyhint="search" type="search" value="'+escapeHTML(q)+'"><button type="submit">搜索</button></form>';
}
function pageText(a) {
  return [a.title,a.summary,a.by,a.section,...a.blocks.map(b=>[b.text,b.by,...(b.rows||[]).flat()].filter(Boolean).join(' '))].join(' ');
}
function netSearch(q) {
  const terms=q.toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const rows=NET_ARTICLES.filter(a=>!a.unindexed).map(a=>{
    const body=pageText(a).toLocaleLowerCase(), text=(a.title+' '+a.summary).toLocaleLowerCase();
    let score=0;
    for(const word of terms) {
      if(body.includes(word)||NET_SITES[a.id.split('/')[0]].name.includes(word))
        score+=1+(text.includes(word)?5:0)+(a.title.includes(word)?7:0);
      else return {a,score:0};
    }
    return {a,score};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  return '<main class="net-results"><header>'+netLink('home','港区检索')+netSearchForm(q)+'</header><p class="net-meta">检得 '+rows.length+' 页</p>'+
    rows.map(({a})=>'<article><small>'+escapeHTML(NET_SITES[a.id.split('/')[0]].name)+' · '+escapeHTML(netAddress(a.id))+'</small><h2>'+netLink(a.id,a.title)+'</h2><p>'+escapeHTML(a.summary)+'</p></article>').join('')+
    (!rows.length?'<p>没有相符的网页。可以换用较短的词，或去站点目录翻阅。</p>':'')+'</main>';
}
function siteHeader(site,section) {
  const s=NET_SITES[site], sections=[...new Set(NET_ARTICLES.filter(a=>a.id.startsWith(site+'/')&&!a.unindexed).map(a=>a.section))];
  return '<header class="net-sitehead"><span>'+s.sub+'</span>'+netLink(site,s.name,'net-wordmark')+
    (site==='post'?netLink('post/status','邮件查件','net-service-link'):'')+'</header><nav class="net-site-nav" aria-label="'+s.name+'栏目">'+
    netLink(site,'首页',section?'':'selected')+sections.map(k=>netLink('section:'+site+':'+k,k,k===section?'selected':'')).join('')+'</nav>';
}
function articleList(site,items) {
  return '<div class="net-list">'+items.map(a=>{
    const replies=a.blocks.filter(b=>b.t==='reply').length;
    return '<article>'+ (site==='forum'?'<span class="net-thread-count">'+replies+'<small>回复</small></span>':'')+
      '<div><small>'+escapeHTML(a.section)+'　'+escapeHTML(a.date)+'</small><h3>'+netLink(a.id,a.title)+'</h3><p>'+escapeHTML(a.summary)+'</p></div></article>';
  }).join('')+'</div>';
}
function netSiteHome(site,section='') {
  const s=NET_SITES[site];
  const rows=NET_ARTICLES.filter(a=>a.id.startsWith(site+'/')&&!a.unindexed&&(!section||a.section===section));
  const p=rows[0];
  let feature='';
  if(!section&&p) {
    if(site==='office')feature='<section class="net-office-index"><h2>资料查阅</h2><p>按原件著录、器材登记和交存手续检索。</p>'+netLink('office/cabinet','查阅柜卡')+netLink('office/list-transfer','移交存根')+'</section>';
    else if(site==='post')feature='<div class="net-post-feature">'+netPhoto(s.image,s.caption)+'<div><h2>查寄存回联</h2><p>备好移交存根上的查件号。</p>'+netLink('post/status','进入查件窗口')+'</div></div>';
    else if(site==='paper')feature='<div class="net-cover">'+netPhoto(s.image,s.caption)+'<div><small>'+escapeHTML(p.section)+'</small><h2>'+netLink(p.id,p.title)+'</h2><p>'+escapeHTML(p.summary)+'</p></div></div>';
    else feature='<div class="net-forum-banner">'+netPhoto(s.image,s.caption)+'<div><h2>街坊留言板</h2><p>看旧帖，也翻翻楼里的原话。</p></div></div>';
  }
  return '<div class="net-website net-'+site+'">'+siteHeader(site,section)+'<main class="net-sitebody">'+feature+
    '<h2 class="net-section-title">'+escapeHTML(section||({paper:'本库篇目',forum:'主题列表',office:'公开目录',post:'服务公告'})[site])+'</h2>'+
    articleList(site,rows)+'</main><footer>'+s.name+' · '+s.sub+'</footer></div>';
}
function netPhoto(file,caption) {
  return '<figure><img loading="lazy" src="'+media(file)+'" alt="'+escapeHTML(caption)+'"><figcaption>'+escapeHTML(caption)+'</figcaption></figure>';
}
function renderNetBlock(b,a,replyNo) {
  switch(b.t){
    case 'h':return '<h3>'+escapeHTML(b.text)+'</h3>';
    case 'quote':return '<blockquote>'+escapeHTML(b.text)+'</blockquote>';
    case 'link':return '<p class="net-related">'+netLink(b.to,b.text)+'</p>';
    case 'photo':return netPhoto(b.file,b.text);
    case 'table':return '<div class="net-table-scroll" tabindex="0"><table><thead><tr>'+b.cols.map(c=>'<th scope="col">'+escapeHTML(c)+'</th>').join('')+'</tr></thead><tbody>'+
      b.rows.map(row=>'<tr>'+row.map(c=>'<td>'+escapeHTML(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
    case 'reply': {
      if(netTab().authorOnly&&b.by!==a.by)return '';
      const reference=a.id+'#'+(b.ref||String(replyNo));
      return '<article class="net-reply"><header><b>'+escapeHTML(b.by)+'</b><span>'+replyNo+' 楼 · '+escapeHTML(b.date)+'</span></header><p>'+escapeHTML(b.text)+'</p>'+
        netButton('cite',reference,state.web.citation===reference?'已引用此楼':'引用此楼')+'</article>';
    }
    default:return '<p>'+escapeHTML(b.text||'')+'</p>';
  }
}
function postalLookup() {
  const code=state.web.shownParcel,track=Object.hasOwn(WEB_SHIPMENTS,code)?WEB_SHIPMENTS[code]:null;
  return '<section class="net-tracker"><h2>寄存件查询</h2><form id="netPostalForm"><label for="netParcel">查件号</label><div><input id="netParcel" autocapitalize="characters" spellcheck="false" enterkeyhint="search" value="'+escapeHTML(code)+'" placeholder="填写存根上的查件号"><button type="submit">查询轨迹</button></div></form>'+
    (track?'<h3>'+escapeHTML(track.title)+'</h3><ol>'+track.rows.map(row=>'<li><small>'+escapeHTML(row[0])+' · '+escapeHTML(row[1])+'</small><b>'+escapeHTML(row[2])+'</b></li>').join('')+'</ol><p>'+escapeHTML(track.note)+'</p>':
      code?'<p role="status">未找到这笔业务。请核对字母和流水号。</p>':'')+'</section>';
}
function netArticle(a) {
  const site=a.id.split('/')[0], s=NET_SITES[site];let floor=1,filterShown=false;
  let blocks='';
  for(const b of a.blocks) {
    if(b.t==='reply'&&!filterShown){filterShown=true;blocks+='<div class="net-reply-head"><h3>跟帖</h3>'+netButton('author','',netTab().authorOnly?'查看全部回复':'只看楼主','aria-pressed="'+netTab().authorOnly+'"')+'</div>';}
    blocks+=renderNetBlock(b,a,b.t==='reply'?++floor:0);
  }
  const sectionRoute='section:'+site+':'+a.section;
  const breadcrumb=safeNetRoute(sectionRoute)?netLink(sectionRoute,a.section):escapeHTML(a.section);
  return '<div class="net-website net-'+site+'">'+siteHeader(site,a.section)+'<main class="net-sitebody net-document"><nav class="net-crumb">'+netLink(site,s.name)+' / '+breadcrumb+'</nav><h1>'+escapeHTML(a.title)+
    '</h1><div class="net-byline">'+escapeHTML(a.by)+'　'+escapeHTML(a.date)+'</div>'+(a.id==='post/status'?postalLookup():'')+
    '<div class="net-prose">'+blocks+'</div></main><footer>'+s.name+' · '+netLink(site,'返回首页')+'</footer></div>';
}
function netClips() {
  return '<main class="net-deskpage"><h1>网页夹</h1><p>夹存的原页可以随时重开。</p>'+
    (state.web.clips.length?'<ul>'+state.web.clips.map(id=>'<li>'+netLink(id,NET_INDEX.get(id).title)+'<small>'+NET_SITES[id.split('/')[0]].name+'</small></li>').join('')+'</ul>':'<p>在一篇报道、帖子或资料页上点「夹存本页」，就会留在这里。</p>')+
    (state.web.citation?'<h2>已引用的回帖</h2>'+netLink(state.web.citation.split('#')[0],currentCitationText()):'')+'</main>';
}
function currentCitationText() {
  const [id,ref]=(state.web.citation||'').split('#'),a=NET_INDEX.get(id);
  if(!a)return '尚未引用';
  let floor=1;
  for(const b of a.blocks){if(b.t!=='reply')continue;floor++;if((b.ref||String(floor))===ref)return b.by+' · '+floor+' 楼 · '+a.title;}
  return '尚未引用';
}
function netSelect(n,key,label,options) {
  const val=state.web.draft[n][key]||'';
  return '<label class="net-select">'+escapeHTML(label)+'<select data-net-choice="'+key+'"><option value="">请选择</option>'+
    options.map(([v,text])=>'<option value="'+escapeHTML(v)+'" '+(val===v?'selected':'')+'>'+escapeHTML(text)+'</option>').join('')+'</select></label>';
}
function netLead(n) {
  const c=NET_CASES[n],w=state.web, clips=w.clips.map(id=>[id,NET_INDEX.get(id).title]), hasOld=w.visits.includes('office/cabinet-old'),hasNew=w.visits.includes('office/cabinet');
  let form='';
  if(n===0)form=netSelect(n,'proof','排字房留存的依据',clips)+netSelect(n,'source','另一站的交存记录',clips)+
    netSelect(n,'answer','两份材料的关系',[['independent','两处各自核过时间'],['copied','两次著录来自同张送排条'],['radio','两处都直接抄电台报时']]);
  if(n===1){
    form='<p class="net-progress-line">现行柜卡 '+(hasNew?'已读':'待查')+'　历史柜卡 '+(hasOld?'已读':'待查')+'</p>';
    if(hasOld&&hasNew)form+='<div class="net-compare"><b>柜卡对照</b><span>2006 存照 ／ 2015 登记</span>'+
      [['柜位','西墙二架','西墙二架'],['牌座用途','借牌','陈列'],['固定方式','双钩','双钩'],['登记科室','器材组','器材组']].map(row=>
      netButton('difference',row[0],'<b>'+row[0]+'</b><span>'+row[1]+'　／　'+row[2]+'</span>','aria-pressed="'+(w.draft[n].field===row[0])+'"')).join('')+'</div>';
  }
  if(n===2)form='<p class="net-citation">当前引用　'+escapeHTML(currentCitationText())+'</p><p>引用会保留原帖和楼层。可以回到帖子换一条。</p>';
  if(n===3)form='<p class="net-progress-line">相关查询轨迹　'+(w.shipments.includes('LH-4417')?'已调出':'待核')+'</p>'+
    netSelect(n,'answer','在这笔业务里，退回移交台的是',[['object','寄存的原件'],['receipt','签收回联'],['both','原件和回联']]);
  const complete=w.solved.includes(n);
  return '<main class="net-deskpage"><small>'+fieldNames[n]+' · 网上查证</small><h1>'+c.title+'</h1><p>'+c.prompt+'</p><div class="net-seed">'+netLink(c.start,'翻开最初的出处 · '+netTitle(c.start))+'</div>'+
    (complete?'<p class="net-filed" role="status"><b>来源已核实。</b>'+NET_FINDINGS[n]+'</p>':'')+form+
    '<div class="net-desk-actions">'+netButton('submitLead',n,complete?'重新核对':'把判断归卷')+netButton('hintLead',n,'查阅提示 '+w.hints[n]+'/2',''+(w.hints[n]>=2?'disabled':''))+'</div>'+
    c.leads.slice(0,w.hints[n]).map(x=>'<p class="net-hint">'+x+'</p>').join('')+
    (complete?button('back',null,'line-btn','回到调查'):'')+'</main>';
}
function submitWebLead(n) {
  const w=state.web,d=w.draft[n],seen=(...ids)=>ids.every(id=>w.visits.includes(id));
  let why='';
  if(n===0){
    if(![d.proof,d.source].every(id=>w.clips.includes(id))||d.proof!=='paper/proof'||d.source!=='office/dispatch')why='还要把清样和交存凭据各自放回对应栏。';
    else if(d.answer!=='copied')why='再看看排字房收到哪一种单子。两张纸可以抄自一处。';
  }else if(n===1){
    if(!seen('office/cabinet','office/cabinet-old','forum/enamel'))why='需要两次柜卡登记和街坊讲挂钩的原帖。';
    else if(d.field!=='牌座用途')why='点一下新旧登记内容确实有变化的那一行。';
  }else if(n===2){
    if(w.citation!=='forum/replay#copper-first')why='再找找说自己动手敲过、录过的人，引用那一楼。';
    else if(!seen('paper/errata','office/demo'))why='回帖之外，还缺勘误和示范录音登记的核对。';
  }else {
    if(!seen('office/list-transfer','post/rules')||!w.shipments.includes('LH-4417'))why='先核对移交存根、实际查询轨迹和寄存细则。';
    else if(d.answer!=='receipt')why='比对末站记录：留在架上的，和回到移交台的，是同一件东西吗？';
  }
  if(why){netNotice(why);return;}
  if(!w.solved.includes(n))w.solved.push(n);
  persist();netMessage='网上来源已归卷。';refreshNet(true);
}
function netContent(route) {
  if(NET_INDEX.has(route))return netArticle(NET_INDEX.get(route));
  if(Object.hasOwn(NET_SITES,route))return netSiteHome(route);
  if(route.startsWith('section:')){const [,site,...s]=route.split(':');return netSiteHome(site,s.join(':'));}
  if(route.startsWith('search:'))return netSearch(route.slice(7));
  if(route.startsWith('case:'))return netLead(Number(route.slice(5)));
  return route==='clips'?netClips():netHome();
}
document.addEventListener('click',event=>{
  const a=event.target.closest?.('[data-net-link]');
  if(a){
    event.preventDefault();
    if(current()?.type==='web')visitWebRoute(a.dataset.netLink,event.ctrlKey||event.metaKey);
    else openHarbourBrowser(Math.min(state.stage,3),false,a.dataset.netLink);
    return;
  }
  const b=event.target.closest?.('[data-net-op]');
  if(!b||b.disabled||current()?.type!=='web')return;
  const val=b.dataset.netValue,w=state.web,t=netTab();netNotice('');
  switch(b.dataset.netOp){
    case 'newTab':visitWebRoute('home',true);return;
    case 'tab':rememberWebScroll();w.active=Number(val);break;
    case 'closeTab':{
      const i=Number(val);if(w.tabs.length<2)return;rememberWebScroll();w.tabs.splice(i,1);
      if(i<w.active)w.active--;else if(w.active>=w.tabs.length)w.active=w.tabs.length-1;break;
    }
    case 'back':case 'forward':rememberWebScroll();t.pos=Math.max(0,Math.min(t.past.length-1,t.pos+(b.dataset.netOp==='back'?-1:1)));break;
    case 'clip':{
      const id=netRoute();if(!NET_INDEX.has(id))return;
      if(w.clips.includes(id))w.clips=w.clips.filter(k=>k!==id);else w.clips.push(id);
      persist();refreshNet(true);netNotice(w.clips.includes(id)?'网页已夹存。':'网页已从夹中移出。');return;
    }
    case 'author':t.authorOnly=!t.authorOnly;persist();refreshNet(true);return;
    case 'cite':w.citation=val;persist();refreshNet(true);netNotice('已引用这条原帖回复。');return;
    case 'difference':w.draft[Number(netRoute().slice(5))].field=val;persist();refreshNet(true);return;
    case 'hintLead':{const act=Number(val);w.hints[act]=Math.min(2,w.hints[act]+1);persist();refreshNet(true);return;}
    case 'submitLead':if(netRoute()==='case:'+val&&Number(val)<=state.stage)submitWebLead(Number(val));return;
    default:return;
  }
  persist();refreshNet();
});
document.addEventListener('change',event=>{
  const el=event.target;if(!el.hasAttribute?.('data-net-choice')||!netRoute().startsWith('case:'))return;
  state.web.draft[Number(netRoute().slice(5))][el.dataset.netChoice]=el.value;persist();
});
document.addEventListener('submit',event=>{
  const f=event.target;if(!['netAddressForm','netSearchForm','netPostalForm'].includes(f.id))return;
  event.preventDefault();
  if(f.id==='netAddressForm'){const result=parseNetAddress(byId('netAddress').value);if(result.error)netNotice(result.error);else visitWebRoute(result.route);return;}
  if(f.id==='netSearchForm'){const q=byId('netQuery').value.trim().slice(0,150);if(q)visitWebRoute('search:'+q);return;}
  const code=byId('netParcel').value.trim().normalize('NFKC').toUpperCase().replace(/[\s‐‑–—]/g,'').replace(/^LH-?(\d+)$/,'LH-$1').slice(0,24);
  state.web.shownParcel=code;
  if(Object.hasOwn(WEB_SHIPMENTS,code)&&!state.web.shipments.includes(code))state.web.shipments.push(code);
  persist();refreshNet(true);
});
window.addEventListener('pagehide',()=>{
  if(current()?.type==='web'){rememberWebScroll();persist();}
});
