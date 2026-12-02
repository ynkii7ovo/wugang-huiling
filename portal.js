'use strict';

const OPENING_POST = 'forum/cutting';
const CLIPPING = 'paper/morning';
const THREAD_NUMBERS = {cutting:6108,enamel:4871,replay:5250,return:5394,stairs:4336,bench:4691,type:5038,market:4825,knots:4567};
const PORTALS = {
  forum: {mark:'巷', line:'芦岬街坊社区', home:'论坛首页', scope:'搜帖子'},
  paper: {mark:'报', line:'数字报 · 历史报刊', home:'报纸首页', scope:'搜旧报'},
  office:{mark:'岸', line:'港区档案查阅服务', home:'资料首页', scope:'搜目录'},
  post:  {mark:'邮', line:'西堤邮务服务站', home:'服务首页', scope:'搜公告'}
};
function openingPending() { return state.stage===0 && !state.introSeen && !state.openingReply; }
function returningToPost() {
  const t=netTab();
  return !state.openingReply && (openingPending() || t.past[t.pos-1]===OPENING_POST);
}
function openingResumeRoute() {
  if(state.openingReply || !state.web.visits.includes(OPENING_POST)) return OPENING_POST;
  const route=netRoute();
  return route==='home' ? OPENING_POST : route;
}
function portalMark(site) {
  return '<span class="portal-mark mark-'+site+'" aria-hidden="true">'+PORTALS[site].mark+'</span>';
}
function routeSite(route) {
  if(route.startsWith('issue:'))return 'paper';
  const key=route.startsWith('section:')||route.startsWith('find:')?route.split(':')[1]:route.split('/')[0];
  return Object.hasOwn(PORTALS,key)?key:'';
}
function articlePath(article) {
  const [site,slug]=article.id.split('/');
  if(site==='forum'&&THREAD_NUMBERS[slug])return 'thread-'+THREAD_NUMBERS[slug]+'-1-1.html';
  if(site==='paper'&&article.issue)return 'epaper/'+article.date.slice(0,7)+'/'+article.date.slice(8)+'/'+slug+'.htm';
  if(site==='office')return 'gongkai/'+slug;
  if(site==='post')return 'yewu/'+slug;
  return slug;
}
function tabIcon(route) {
  const site=routeSite(route);
  return site?'<i class="tab-site tab-'+site+'" aria-hidden="true">'+PORTALS[site].mark+'</i>':icon('globe');
}
function netChromeHTML() {
  const w=state.web,t=netTab(),route=netRoute(),clipped=w.clips.includes(route);
  const tabs=w.tabs.map((item,i)=>{
    const page=item.past[item.pos], title=netTitle(page);
    return '<div class="net-tab'+(i===w.active?' selected':'')+'">'+
      netButton('tab',i,tabIcon(page)+'<span>'+escapeHTML(title)+'</span>','aria-pressed="'+(i===w.active)+'" aria-label="切换标签：'+escapeHTML(title)+'"')+
      (w.tabs.length>1?netButton('closeTab',i,'×','aria-label="关闭此标签页"'):'')+'</div>';
  }).join('');
  const tools='<button type="button" class="browser-note" data-open-notebook aria-haspopup="dialog" aria-controls="fieldNotebook">'+icon('pencil')+'<span>记录本</span></button>'+
    '<details class="browser-menu"><summary aria-label="浏览器工具" title="浏览器工具">•••</summary><div>'+
    netLink('home','港区搜索')+netLink('clips','我的收藏')+netLink('case:'+currentWebAct(),'本幕调查便笺')+
    (openingPending()?netLink(OPENING_POST,'回到求证帖'):'')+
    button('settings',null,'','声音与设置')+button('close',null,'','返回调查台')+'</div></details>';
  return '<div class="net-tabrow"><div class="net-tabstrip" aria-label="浏览器标签">'+tabs+'</div>'+
    netButton('newTab','','＋','aria-label="新建标签页" title="新建标签页" '+(w.tabs.length>=6?'disabled':''))+
    '<span class="browser-caption">芦岬浏览器</span>'+(modalPath.length>1?button('back',null,'browser-workspace','返回卷宗'):button('close',null,'browser-workspace','调查台'))+'</div>'+
    '<div class="net-location">'+netButton('back','',icon('back'),'aria-label="浏览器后退" title="后退" '+(!t.pos?'disabled':''))+
    netButton('forward','',icon('arrow'),'aria-label="浏览器前进" title="前进" '+(t.pos>=t.past.length-1?'disabled':''))+
    netButton('reload','','↻','aria-label="刷新网页" title="刷新" class="browser-reload"')+
    '<form id="netAddressForm">'+icon('globe')+'<input id="netAddress" aria-label="输入港区网址或搜索词" enterkeyhint="go" autocomplete="off" spellcheck="false" value="'+escapeHTML(netAddress(route))+'"><button type="submit" aria-label="前往网址或搜索" title="前往">↵</button></form>'+
    (NET_INDEX.has(route)?netButton('clip','',clipped?'★':'☆','class="browser-star" aria-label="'+(clipped?'取消收藏':'收藏本页')+'" title="'+(clipped?'取消收藏':'收藏本页')+'" aria-pressed="'+clipped+'"'):'')+tools+'</div>'+
    (state.introSeen&&!webDone(currentWebAct())&&route!=='case:'+currentWebAct()&&route!==OPENING_POST&&!(route===CLIPPING&&returningToPost())?'<div class="browser-task"><span>待查 · '+NET_CASES[currentWebAct()].title+'</span>'+netLink('case:'+currentWebAct(),'回调查便笺　›')+'</div>':'')+
    '<div id="netNotice" role="status" '+(netMessage?'':'hidden')+'>'+escapeHTML(netMessage)+'</div>';
}

function siteHeader(site,active='',query='') {
  const info=PORTALS[site],s=NET_SITES[site];
  const sections=[...new Set(NET_ARTICLES.filter(a=>a.id.startsWith(site+'/')&&!a.unindexed).map(a=>a.section))];
  const nav=sections.map(x=>netLink('section:'+site+':'+x,x,x===active?'selected':'')).join('');
  return '<header class="site-banner"><div class="site-utility"><div><span>2016年11月16日　星期三</span><span>'+netLink('home','港区导航')+'<i></i>'+netLink('clips','我的收藏')+'</span></div></div>'+
    '<div class="site-brandbar"><a href="#/web/'+site+'" data-net-link="'+site+'" class="site-identity">'+portalMark(site)+'<span><b>'+s.name+'</b><small>'+info.line+'</small></span></a>'+
    '<form class="site-search" data-site-search="'+site+'"><input name="q" type="search" value="'+escapeHTML(query)+'" aria-label="'+info.scope+'" placeholder="'+info.scope+'" enterkeyhint="search"><button aria-label="'+info.scope+'" type="submit">'+icon('search')+'</button></form></div>'+
    '<nav class="net-site-nav" aria-label="'+s.name+'栏目"><div>'+netLink(site,info.home,!active?'selected':'')+nav+'</div></nav></header>';
}
function siteFoot(site) {
  return '<footer class="site-foot"><div><strong>'+NET_SITES[site].name+'</strong><span>'+netLink(site,PORTALS[site].home)+' · '+netLink('home','港区导航')+'</span></div></footer>';
}
function trail(site,a) {
  const section='section:'+site+':'+a.section;
  return '<nav class="net-crumb" aria-label="当前位置">'+netLink(site,PORTALS[site].home)+'<i>›</i>'+
    (safeNetRoute(section)?netLink(section,a.section):escapeHTML(a.section))+'<i>›</i><span>'+(site==='forum'?'帖子详情':site==='office'?'查阅记录':'正文')+'</span></nav>';
}
function portalRow(a,details=true) {
  return '<li><span>'+escapeHTML(a.date.slice(5))+'</span>'+netLink(a.id,a.title)+(details?'<p>'+escapeHTML(a.summary)+'</p>':'')+'</li>';
}
function issueLookup(selected='1998-11-17') {
  const dates=[...new Set(WEB_PRESS.filter(a=>a.issue).map(a=>a.date))].sort();
  return '<form id="issueLookup" class="issue-lookup"><label for="press-date">按刊期查报</label><select id="press-date" name="issue">'+
    dates.map(d=>'<option value="'+d+'" '+(d===selected?'selected':'')+'>'+d.replace('-','年').replace('-','月')+'日</option>').join('')+
    '</select><button type="submit">查阅版面</button></form>';
}
function pressIssue(date) {
  const items=WEB_PRESS.filter(a=>a.issue&&a.date===date),pages=[...new Set(items.map(a=>a.page))];
  return '<div class="net-website net-paper">'+siteHeader('paper','数字报')+'<main class="net-sitebody portal-home">'+issueLookup(date)+
    '<section class="newspaper-list"><h1>芦岬晚报 · '+date+'</h1>'+pages.map(page=>'<h2>'+escapeHTML(page)+'</h2><ul>'+items.filter(a=>a.page===page).map(a=>portalRow(a)).join('')+'</ul>').join('')+'</section></main>'+siteFoot('paper')+'</div>';
}
function forumList(rows) {
  return '<div class="thread-list"><div class="thread-list-head"><strong>帖子主题</strong><span>回复</span><span>发帖人</span></div>'+rows.map(a=>{
    const count=a.blocks.filter(b=>b.t==='reply').length+(a.id===OPENING_POST&&state.openingReply?2:0);
    return '<article><div><small>'+escapeHTML(a.section)+'</small><h3>'+netLink(a.id,a.title)+'</h3><p>'+escapeHTML(a.date)+'　'+escapeHTML(a.by)+'</p></div><span>'+count+'</span><span>'+escapeHTML(a.by)+'</span></article>';
  }).join('')+'</div>';
}
function relatedRail(site,a) {
  const isForum=site==='forum';
  const rows=NET_ARTICLES.filter(x=>x.id.startsWith(site+'/')&&!x.unindexed&&x.id!==a?.id).slice(0,4);
  return '<aside class="site-rail">'+(isForum?'<div class="lane-photo"><img src="'+media('web-alley.webp')+'" alt="芦岬港街坊沿石阶晾晒的衣物"><div>潮汐巷街坊版</div></div>':'')+
    '<section><h3>'+(isForum?'同版街坊也在聊':site==='paper'?'馆藏旧报':'相关条目')+'</h3><ul>'+rows.map(x=>'<li>'+netLink(x.id,x.title)+'</li>').join('')+'</ul></section></aside>';
}
function netSiteHome(site,section='') {
  const rows=NET_ARTICLES.filter(a=>a.id.startsWith(site+'/')&&!a.unindexed&&(!section||a.section===section));
  let body='';
  if(site==='forum') {
    body='<div class="site-columns"><section><div class="board-title"><h1>'+escapeHTML(section||'街坊议事厅')+'</h1><span>主题 '+rows.length+'</span></div>'+forumList(rows)+'</section>'+relatedRail(site)+'</div>';
  }else if(site==='paper'){
    const feature=rows[0];
    body=(!section?issueLookup():'')+(!section&&feature?'<div class="news-lead"><figure><img src="'+media('web-printroom.webp')+'" alt="晚报旧排字房留存的铅字与清样"><figcaption>资料照片　晚报旧排字房</figcaption></figure><div><small>历史报刊　·　二版</small><h1>'+netLink(feature.id,feature.title)+'</h1><p>'+escapeHTML(feature.summary)+'</p><time>'+feature.date+'</time></div></div>':'')+
      '<div class="newspaper-list"><h2>'+escapeHTML(section||'旧报目录')+'</h2><ul>'+rows.slice(section?0:1).map(a=>portalRow(a)).join('')+'</ul></div>';
  }else if(site==='office'){
    body='<div class="public-index"><h1>'+escapeHTML(section||'公开资料目录')+'</h1><p>岸台旧件、机关登记及移交手续　按登记日期查阅</p><div class="registry-head"><span>资料名称</span><span>栏目</span><span>登记日期</span></div>'+
      rows.map(a=>'<div class="registry-row">'+netLink(a.id,a.title)+'<span>'+escapeHTML(a.section)+'</span><time>'+a.date+'</time></div>').join('')+'</div>';
  }else{
    body=(!section?'<div class="postal-desk"><div><small>西堤营业所</small>'+postalLookup()+'</div><img src="'+media('web-postcounter.webp')+'" alt="西堤邮所的寄存窗口"></div>':'')+
      '<div class="newspaper-list"><h2>'+escapeHTML(section||'营业公告与办事指南')+'</h2><ul>'+rows.filter(a=>section||a.id!=='post/status').map(a=>portalRow(a)).join('')+'</ul></div>';
  }
  return '<div class="net-website net-'+site+'">'+siteHeader(site,section)+'<main class="net-sitebody portal-home">'+body+'</main>'+siteFoot(site)+'</div>';
}
function netHome() {
  const links=Object.entries(NET_SITES).map(([key,s])=>'<a data-net-link="'+key+'" href="#/web/'+key+'">'+portalMark(key)+'<b>'+s.name+'</b></a>').join('');
  return '<main class="net-home portal-search"><div class="search-identity">'+icon('search')+'<h1>芦岬搜索</h1></div>'+netSearchForm('')+
    '<h2>常用网站</h2><div class="portal-shortcuts">'+links+'</div><div class="search-return">'+netLink(openingPending()?OPENING_POST:'case:'+currentWebAct(),openingPending()?'返回街坊求证帖':'查看本幕调查便笺')+'</div></main>';
}

function avatar(name) {
  const chars=Array.from(name);
  const colour=chars.reduce((n,c)=>n+c.codePointAt(0),0)%5;
  return '<span class="forum-avatar avatar-'+colour+'" aria-hidden="true">'+escapeHTML(chars.at(-1))+'</span>';
}
function authorLine(by,date,floor,tag='') {
  return '<header class="floor-author">'+avatar(by)+'<div><b>'+escapeHTML(by)+'</b>'+ (tag?'<em>'+tag+'</em>':'')+
    '<small>发表于 '+escapeHTML(date)+'</small></div><span>'+floor+'</span></header>';
}
function forumReply(b,a,number) {
  if(netTab().authorOnly&&b.by!==a.by)return '';
  const ref=a.id+'#'+(b.ref||String(number));
  return '<article class="net-reply">'+authorLine(b.by,b.date,number+'楼',b.by===a.by?'楼主':'')+
    '<p>'+escapeHTML(b.text)+'</p>'+netButton('cite',ref,state.web.citation===ref?'已引用':'引用此楼')+'</article>';
}
function cuttingAttachment() {
  return '<a class="cutting-attachment" data-net-link="'+CLIPPING+'" href="#/web/'+encodeURIComponent(CLIPPING)+'">'+
    '<span class="clipping-paper" aria-hidden="true"><b>芦岬晚报</b><i></i><i></i><i></i></span><span><small>楼主所附 · 1998年11月17日二版</small><strong>打开剪报原文</strong></span><b aria-hidden="true">›</b></a>';
}
function openingAnswers() {
  if(state.openingReply){
    return '<div id="openingReply" class="opening-sent"><h3>最新回复</h3><article class="net-reply">'+authorLine('声像室值班员','2016-11-16 20:04','2楼','我的回复')+
      '<p>我核过原文了。报纸写的是岸台记下来铃，没写电话从哪儿打来。</p></article><article class="net-reply">'+authorLine('卖报亭的阿禾','2016-11-16 20:06','3楼','楼主')+
      '<p>谢谢。那我先把剪报背面那个问号留着。当年一起抬担架的人还在，我再去问问。</p></article>'+
      '<div class="parcel-alert">'+icon('mail')+'<div><b>收发室发来一条站内信</b><p>值班的同事，柜台给你留了一只铁盒。盒盖上也写着“白礁”。</p>'+
      button('openParcel',null,'forum-primary',state.introSeen?'回到案卷':'去收发室拆铁盒')+'</div></div></div>';
  }
  if(!state.web.visits.includes(CLIPPING))return '<div class="reply-wait" id="openingReply">你以「声像室值班员」的身份浏览。读过剪报，就能在这里回帖。</div>';
  return '<form id="openingReplyForm" class="opening-compose"><fieldset><legend>回复楼主</legend><p>你看过旧报了。你愿意用哪句话署名回复？</p>'+
    [['tower','短讯确认是灯塔打来的。'],['log','只记了岸台收到来铃，没写从哪里打来。'],['clinic','担架从卫生所借出，电话也是卫生所打的。']].map(([v,label])=>'<label><input type="radio" name="openingAnswer" value="'+v+'" required><span>'+label+'</span></label>').join('')+
    '</fieldset><p class="reply-feedback" aria-live="polite"></p><button type="submit" class="forum-primary">发表回复</button></form>';
}
function scrollToOpeningReply() {
  requestAnimationFrame(()=>{const el=byId('openingReplyForm')||byId('openingReply');if(el)el.scrollIntoView({block:'center'});});
}
function submitOpeningReply(form) {
  const choice=form.elements.openingAnswer?.value;
  if(!state.web.visits.includes(CLIPPING)||!choice)return;
  if(choice!=='log'){
    form.querySelector('.reply-feedback').textContent=choice==='tower'?'剪报哪一句提到了灯塔？打开楼主附的原文，再看一遍第二段。':'卫生所确实借出了担架。再看看报纸写下的是接电话的一端，还是打电话的一端。';
    return;
  }
  state.openingReply=true;state.started=true;persist();refreshNet(true);scrollToOpeningReply();
}
function netArticle(a) {
  const site=a.id.split('/')[0], isOpening=a.id===OPENING_POST;
  let content='';
  if(site==='forum'){
    const at=a.blocks.findIndex(b=>b.t==='reply');
    const original=at<0?a.blocks:a.blocks.slice(0,at);
    const discussion=at<0?[]:a.blocks.slice(at);
    const replies=discussion.filter(b=>b.t==='reply');
    let number=1,visible=true;
    const floors=discussion.map(b=>{
      if(b.t==='reply'){visible=!netTab().authorOnly||b.by===a.by;return forumReply(b,a,++number);}
      return visible?'<div class="reply-attachment">'+renderNetBlock(b,a,0)+'</div>':'';
    }).join('');
    const count=isOpening?(state.openingReply?2:0):replies.length;
    content='<div class="site-columns"><section class="forum-thread"><header class="thread-title"><span class="thread-section">'+escapeHTML(a.section)+'</span><h1>'+escapeHTML(a.title)+'</h1>'+
      '<div class="thread-meta">'+(isOpening?'你已登录为「声像室值班员」':'主题发起于 '+escapeHTML(a.date))+'<i></i>'+count+' 条回复</div></header><article class="first-floor">'+
      authorLine(a.by,isOpening?a.date+' 19:42':a.date,'1楼','楼主')+'<div class="net-prose">'+original.map((b,i)=>renderNetBlock(b,a,0)+(isOpening&&i===0?cuttingAttachment():'')).join('')+'</div></article>'+
      (isOpening?openingAnswers():'<div class="net-reply-head"><h3>全部回复 <small>'+count+'</small></h3>'+netButton('author','',netTab().authorOnly?'查看全部回复':'只看楼主','aria-pressed="'+netTab().authorOnly+'"')+'</div>'+
      floors)+'</section>'+relatedRail(site,a)+'</div>';
  }else{
    const notices=a.id===CLIPPING&&returningToPost();
    const section=site==='paper'?'历史报刊 · '+a.section:site==='office'?'馆藏公开目录':a.section;
    content='<div class="site-columns"><article class="official-article"><header><small>'+escapeHTML(section)+'</small><h1>'+escapeHTML(a.title)+'</h1>'+
      '<div class="net-byline"><time>'+escapeHTML(a.date)+'</time><span>'+escapeHTML(a.by)+'</span>'+(a.issue?netLink('issue:'+a.date,'查看同日版面'):'')+'</div></header>'+
      (a.id==='post/status'?postalLookup():'')+'<div class="net-prose">'+a.blocks.map(b=>renderNetBlock(b,a,0)).join('')+'</div>'+
      (notices?'<div class="back-to-post"><span>来自潮汐巷 · 阿禾的求证帖</span>'+netButton('openingBack','','回帖子答复楼主　→','class="forum-primary"')+'</div>':'')+
      '</article>'+relatedRail(site,a)+'</div>';
  }
  const jump=a.id===CLIPPING&&returningToPost()?'<div class="from-forum"><span>'+icon('back')+' 来自潮汐巷的附件</span>'+netButton('openingBack','','返回回帖')+'</div>':'';
  return '<div class="net-website net-'+site+'">'+siteHeader(site,a.section)+'<main class="net-sitebody net-document">'+trail(site,a)+jump+content+'</main>'+siteFoot(site)+'</div>';
}

function deskDirection() {
  const n=nextAct();
  if(openingPending())return {action:'post',title:'阿禾在等一条回帖',note:'十八年前的那通电话，旧报究竟写没写来处？',go:'回到求证帖'};
  if(!state.introSeen&&state.stage===0)return {action:'parcel',title:'收发室替你收了一件东西',note:'铁盒已经送到值班桌。盒盖上写着“白礁来电”。',go:'拆开铁盒'};
  if(n===4)return {action:'ending',title:state.ending?'结案卷已经签收':'案卷等你签字',note:'你的结案意见会附在这宗档案后面。',go:state.ending?'重看结案卷':'填写结案意见'};
  if(!webDone(n))return {action:'web',n,title:NET_CASES[n].title,note:NET_CASES[n].prompt,go:'继续网上查证'};
  const id=benchKeys(n).find(id=>!boardState(id).done);
  if(id)return {action:'object',n,id,title:OBJECTS[id].title,note:OBJECTS[id].lead,go:'查验这件原物'};
  if(!nightState(n).done)return {action:'night',n,title:NIGHT_FILES[n].title,note:acts[n].note,go:'前往现场'};
  if(n===3&&!hearingDone(3))return {action:'hearing',n,title:FINAL_HEARING.title,note:'四件原物已经查完，可以带回执去听证席。',go:'去听证席'};
  return {action:'core',n,title:acts[n].name,note:'本幕的原物和旁证都已就绪，可以填写复核意见。',go:'填写本幕复核'};
}
function openDeskDirection() {
  const d=deskDirection();
  switch(d.action){
    case 'post':openHarbourBrowser(0,false,openingResumeRoute());break;
    case 'parcel':case 'ending':startCase();break;
    case 'web':openHarbourBrowser(d.n,true);break;
    case 'object':workAction('workOpen',d.id);break;
    case 'night':nightAction('nightOpen',String(d.n));break;
    case 'hearing':workAction('hearing',String(d.n));break;
    case 'core':openChapter(d.n);break;
  }
}
function deskPage() {
  const d=deskDirection(),n=nextAct(),raw=available(),slot=Math.min(n,3);
  const side=raw.slice(-3).reverse().map(it=>'<li>'+button('evidence',it.id,'desk-file',icon(it.icon)+'<span>'+escapeHTML(it.title)+'</span>')+'</li>').join('');
  return '<div class="duty-desk"><header class="duty-heading"><p>潮痕档案馆　/　声像室值班</p><h1>雾港回铃</h1></header>'+
    '<div class="duty-layout"><section class="duty-letter"><div class="duty-meta"><span>当前待办</span><span>'+(n<4?fieldNames[slot]:'结案')+'</span></div><h2>'+escapeHTML(d.title)+'</h2><p>'+escapeHTML(d.note)+'</p>'+
    '<div class="hero-actions">'+button('deskGuide',null,'gold-btn',escapeHTML(d.go)+' '+icon('arrow'))+'</div></section>'+
    '<aside class="duty-files"><h2>手边的材料</h2><ul>'+side+'</ul>'+button('view','archive','text-btn','查阅全部馆藏　›')+'</aside></div>'+
    '<details class="duty-more"><summary>其他调查入口</summary><div>'+button('start',null,'sub-btn','打开当前卷宗')+button('web',null,'sub-btn','浏览港区网站')+
    button('atlas',slot,'sub-btn','本幕调查地点')+button('workOpen',benchKeys(slot)[0],'sub-btn desk-work-link','原物复原室')+
    button('webOpening',null,'sub-btn','重访阿禾的帖子')+'</div></details></div>';
}
