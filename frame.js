'use strict';
const STORE='shijizhao.case';
const docs=[...FRAME_LIFE,...FRAME_OLD,...FRAME_MORE];
const byId=Object.fromEntries(docs.map(d=>[d.id,d]));
const indexOfStep=id=>FRAME_STEPS.findIndex(s=>s.id===id);
const emptyCase=()=>({started:false,introSeen:false,browsing:false,step:0,puzzles:{},read:[],notes:'',quotes:[],snippets:{},stars:[],secrets:[],endings:[],editorial:'',music:true,sound:true,lastEnd:''});
function loadCase(){const base=emptyCase();try{const saved=JSON.parse(localStorage.getItem(STORE)||'null');if(!saved||typeof saved!=='object')return base;
 for(const k of ['started','music','sound'])if(typeof saved[k]==='boolean')base[k]=saved[k];
 for(const k of ['notes','lastEnd','editorial'])if(typeof saved[k]==='string')base[k]=saved[k];
 for(const k of ['quotes','stars','read','secrets','endings'])if(Array.isArray(saved[k]))base[k]=saved[k].filter(x=>typeof x==='string');
 // Earlier saves had the full browser from the first private message.
 base.browsing=typeof saved.browsing==='boolean'?saved.browsing:base.started||base.read.length>0;
 base.introSeen=typeof saved.introSeen==='boolean'?saved.introSeen:base.started||base.browsing;
 if(saved.puzzles&&typeof saved.puzzles==='object'&&!Array.isArray(saved.puzzles))base.puzzles=saved.puzzles;
 if(saved.snippets&&typeof saved.snippets==='object')for(const [id,t] of Object.entries(saved.snippets))if(typeof t==='string')base.snippets[id]=t;
 const pos=saved.currentId?indexOfStep(saved.currentId):-1;base.step=pos>=0?pos:Math.max(0,Math.min(FRAME_STEPS.length-1,Number(saved.step)||0));return base;
 }catch{return base}}
const caseState=loadCase();
let storageWarn=false;
function save(){caseState.currentId=FRAME_STEPS[caseState.step].id;try{localStorage.setItem(STORE,JSON.stringify(caseState))}catch{if(!storageWarn){storageWarn=true;inform('这个浏览器没有给存档空间，本次打开期间仍可继续。')}}}
function workOf(id){return caseState.puzzles[id]||=(Object.create(null))}
const icons={lock:'M7 10V7a5 5 0 0 1 10 0v3 M5 10h14v11H5z M12 14v3',search:'M15 15l6 6 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',note:'M5 3h14v18H5z M8 3v18 M11 8h5 M11 12h5',more:'M4 12h1 M11.5 12h1 M19 12h1',paper:'M5 2h10l4 4v16H5z M14 2v6h5 M8 13h8 M8 17h6',chat:'M3 4h18v13H9l-5 4v-4H3z M7 9h10 M7 13h6',arrow:'M4 12h16 M14 6l6 6-6 6',pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0 M12 8v3',home:'M3 10l9-7 9 7 M6 9v11h12V9',music:'M9 18V5l11-2v12 M9 18a3 2 0 1 1-3-2 M20 15a3 2 0 1 1-3-2',star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',camera:'M2 7h5l2-3h6l2 3h5v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',book:'M2 4q6-2 10 2 4-4 10-2v15q-6-2-10 2-4-4-10-2z M12 6v15'};
function icon(name){return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'}
const app=document.getElementById('app'),panel=document.getElementById('panel'),panelContent=document.getElementById('panel-content');
const addr=document.getElementById('address'),trail=document.getElementById('trail');
const url=(...parts)=>'#/f/'+parts.map(p=>encodeURIComponent(p)).join('/');
function where(){try{return location.hash.startsWith('#/f/')?location.hash.slice(4).split('/').map(decodeURIComponent):homeRoute()}catch{return homeRoute()}}
let currentRoute=[],activeSite='shop',hintStage=0,noticeTimer=0;
function inform(message){const n=document.getElementById('notice');n.textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.textContent='',2800)}
const initialIndex=Number(history.state?.frameIndex)||0;let stackMax=initialIndex;
try{stackMax=Math.max(initialIndex,Number(sessionStorage.getItem('shijizhao.navmax'))||0);history.replaceState({...history.state,frameIndex:initialIndex},'')}catch{}
function move(parts,replace=false){const to=url(...parts);if(location.hash!==to){const i=(Number(history.state?.frameIndex)||0)+(replace?0:1);try{history[replace?'replaceState':'pushState']({frameIndex:i},'',to);if(!replace){stackMax=i;try{sessionStorage.setItem('shijizhao.navmax',String(i))}catch{}}}catch{location.hash=to}}closePanel();hintStage=0;render();window.scrollTo(0,0)}
function closePanel(){if(panel.open)panel.close()}
function goCurrent(){move(homeRoute())}
function stepNow(){return FRAME_STEPS[caseState.step]}
function docAt(id){
 const fixed={'shop-repair':0,'shop-owner':0,'shop-cups':0,'lane-shop':0,'lane-portrait':0,'lane-lost':0,'lab-wait':1,'shop-bag':1,'lab-counter':1,'shop-clear':1,'lane-appeal':1,'home-sleeve':0,'home-extras':1,'home-sugar':1,'lab-dark':1,'lab-return':'loan','lab-borrow':'loan','lab-strip':'strip','lab-margin':'angle','lab-glass':'knock','home-pin':'author','cut-policy':'edit','cut-scheduled':'crop','cut-transfer':'copies','lane-edit':'newsroom','home-mom':'battery','home-address':'voice','home-phone':'voice','lab-three':'battery','lab-timer':'exposure','home-note':'meeting','lane-booth':2,'lab-bike':2,'lane-again':'crop','cut-shifts':'crop'};
 if(fixed[id]!==undefined)return typeof fixed[id]==='number'?fixed[id]:indexOfStep(fixed[id]);
 const i=FRAME_STEPS.findIndex(s=>s.docs.includes(id));return i<0?0:i;
}
function canRead(id){return browserAvailable()&&!!byId[id]&&docAt(id)<=caseState.step}
function linkDoc(id){const d=byId[id];return canRead(id)?'<a class="doc-link" href="'+url('read',id)+'">'+icon('paper')+'<span>'+esc(d.title)+'</span><span class="go">›</span></a>':''}
function mast(site,guided){const s=FRAME_SITES[site],brand='<span class="brandmark">'+s.mark+'</span>'+s.name;
 if(guided)return '<div class="mast guided-mast"><div class="wrap"><span class="logo">'+brand+'</span></div></div>';
 return '<div class="mast"><div class="wrap"><a class="logo" href="'+url('site',site)+'">'+brand+'</a><span class="tagline">'+s.sub+'</span><nav class="mastnav"><a class="bare" href="'+url('site',site)+'">首页</a><button class="search-open" data-ui="search" data-key="'+site+'">'+icon('search')+' 站内搜索</button></nav></div></div>'}
function crumbs(site,last){return '<div class="bread"><a href="'+url('site',site)+'">'+FRAME_SITES[site].name+'</a>　›　'+esc(last)+'</div>'}
function avatar(name){return '<span class="avatar" aria-hidden="true">'+esc(name.slice(-1))+'</span>'}
function chat(name,text){return '<div class="chat">'+avatar(name)+'<div class="bubble"><small>'+esc(name)+'</small>'+esc(text)+'</div></div>'}
function files(step){return '<div class="file-group"><h2>'+({shop:'聊天里的附件',lab:'柜台上的资料',lane:'帖子里提到的网页',cut:'工程里的附件',home:'消息里的附件'}[step.site])+'</h2>'+step.docs.filter(canRead).map(linkDoc).join('')+'</div>'}
function hintLink(){return '<button class="bare" data-ui="hint">卡住了，想找个方向</button>'}
function product(){return '<div class="wrap">'+crumbs('shop','数码相机')+'<article class="product"><figure class="product-photo">'+photo('camera','旧银色卡片机搁在木柜台上，黑腕绳绕着两截红线')+'<figcaption class="photo-count">实拍 1 / 1</figcaption></figure><div class="product-info"><span class="tag">'+(caseState.step>1?'卖家已留货':'同城自提')+'</span><h1>清柜出一台银色卡片机</h1><div class="price"><small>¥</small>80</div><div class="seller">'+avatar('顾')+'<div><b>小顾清柜</b><small>椿城 · 南槐里　春和照相</small></div></div><div class="reminder"><small>我的找货提醒</small><p>姐姐失踪六年了。这条腕绳上的红线，是我给她缠的。</p></div><button class="primary" data-ui="start">'+icon('chat')+' '+(caseState.started?'回到我的调查':'问卖家能不能开机')+'</button></div></article><section class="sale-description"><h2>宝贝描述</h2><p>店里后天交钥匙，今天收拾柜子翻出来的。电池还在，按键也都在。要试机可以私信，我在店里。</p><small>4月18日 16:46 发布于椿城</small></section></div>'}
function scene(step){
 if(step.id==='cabinet')return firstResearch();
 const s=workOf(step.id),i=indexOfStep(step.id),returning=i<caseState.step||(caseState.lastEnd&&i===caseState.step);
 const previous=returning?'这段已经查过，你可以再试一遍。':FRAME_STEPS[i-1].result;
 const aside='<h2>翻到一半的网页</h2>'+files(step)+hintLink()+'<div class="file-group">'+linkToNotebook()+'</div>';
 return '<div class="wrap"><div class="scene-layout"><article class="maincard"><header><p class="kicker">'+FRAME_SITES[step.site].sub+'　/　'+step.who+'</p><h1>'+esc(step.title)+'</h1></header>'+
  '<p class="previous">'+esc(previous)+'</p>'+chat(step.who,step.line)+'<div class="mobile-files">'+files(step)+'</div><section class="interact">'+sceneContent(step.id,s)+'</section>'+reply(s.msg)+
  '<div class="mobile-files">'+hintLink()+'</div></article><aside class="sidecard desktop-files">'+aside+'</aside></div></div>';
}
function linkToNotebook(){return '<button class="bare" data-ui="notes">'+icon('note')+' 随手记</button>'}
function docEntry(d){return '<a class="entry" href="'+url('read',d.id)+'"><b>'+esc(d.title)+'</b><span>'+esc(d.summary)+'</span><small>'+esc(d.by)+'　'+esc(d.date)+'</small></a>'}
function homePage(s){
 const title={shop:'同城闲置',lab:'冲印柜台',lane:'南槐里街坊版',cut:'节目与素材',home:'我的消息收藏'}[s];
 const list=docs.filter(d=>d.site===s&&canRead(d.id));return '<div class="wrap"><div class="listing"><div class="site-head"><h1>'+title+'</h1><p>'+({shop:'街坊们刚挂出来的东西。',lab:'老客人的取件联、洗印单和柜台留言。',lane:'街口有事，来这里问一句。',cut:'节目组留存的成片、原素材和排期。',home:'照片、短信，还有一些没舍得删的旧消息。'}[s])+'</p></div>'+((s==='shop')?'<a class="doc-link" href="'+url('item')+'">'+icon('camera')+' 银色卡片机　¥80</a>':'')+list.map(docEntry).join('')+(!list.length?'<p class="muted">这一页暂时没有你收到的附件。</p>':'')+'</div></div>';
}
const docImages={'shop-repair':['camera','腕绳上的两根红线'],'lab-dark':['lab','小顾用手机拍的柜台全景'],'lab-strip':['wall','底样Q31 · 快递柜旁的墙'],'lab-margin':['reflection','窄镜条里的半张脸'],'home-pin':['sisters','妈妈相册里给妹妹卷袖子的人'],'home-sleeve':['pickup','林麦今天穿的黄外套'],'cut-contact':['walk','摄制全幅'],'lane-lockers':['wall','快递柜旁边的燕子'],'lab-timer':['lab','摆自拍的柜台']};
function article(d){
 const f=docImages[d.id],links=(d.links||[]).map(linkDoc).join('');
 let body=d.body.map((p,i)=>'<p data-para="'+i+'">'+esc(p)+'</p>').join('');
 if(d.id==='cut-scheduled'&&caseState.editorial)body='<p class="response">'+(caseState.editorial==='correct'?'阿彭更新了排期。20:00 播匿名订正《站前短片的来历》。封面只留裁线和拍摄日期。':'阿彭更新了排期。周年预告已撤下，今晚留空。')+'</p><details><summary>看原来的草稿</summary>'+body+'</details>';
 const secret=d.id==='home-extras'?'<div class="actions"><button data-ui="pocket">摸摸黄外套的口袋</button></div>':'';
 const attach=f?'<button class="tile" data-ui="photo" data-key="'+d.id+'">'+photo(f[0],f[1])+'<small>'+esc(f[1])+' · 点击放大</small></button>':'';
 return '<div class="wrap"><div class="article-layout"><article class="article">'+crumbs(d.site,({shop:'闲置详情',lab:'柜台资料',lane:'帖子正文',cut:'素材详情',home:'收藏消息'}[d.site]))+'<h1>'+esc(d.title)+'</h1><p class="meta">'+esc(d.by)+'　'+esc(d.date)+'</p><div class="article-body">'+body+'</div>'+attach+secret+sideArticleExtra(d.id)+'<div class="actions"><button data-ui="quote" data-key="'+d.id+'">'+icon('note')+' 摘到随手记</button><button data-ui="star" data-key="'+d.id+'">'+icon('star')+' '+(caseState.stars.includes(d.id)?'已收藏':'收藏网页')+'</button></div>'+(links?'<div class="file-group"><h2>本页提到</h2>'+links+'</div>':'')+'</article><aside class="sidecard"><h2>'+FRAME_SITES[d.site].name+'</h2><a class="doc-link" href="'+url('site',d.site)+'">返回'+FRAME_SITES[d.site].name+'首页　›</a>'+linkToNotebook()+'</aside></div></div>';
}
function searchPage(scope,term=''){const words=term.trim().toLowerCase().split(/\s+/).filter(Boolean);const list=docs.filter(d=>canRead(d.id)&&(scope==='all'||d.site===scope)&&words.every(w=>[d.title,d.summary,d.by,d.date,...d.body].join(' ').toLowerCase().includes(w)));return '<div class="wrap"><div class="listing"><h1>'+(scope==='all'?'浏览器搜索':FRAME_SITES[scope].name+'站内搜索')+'</h1>'+searchForm(scope,term)+'<small>'+list.length+' 篇网页</small>'+list.map(docEntry).join('')+(!list.length?'<p class="box">没有找到这个词。可以试试物件、街名，或发帖人怎么称呼它。</p>':'')+'</div></div>'}
function searchForm(scope,term=''){return '<form class="row box" data-form="search"><input type="hidden" name="scope" value="'+esc(scope)+'"><label class="sr" for="query">网页地址或关键词</label><input class="textinput" id="query" name="query" type="search" placeholder="搜帖子、日期或人名" value="'+esc(term)+'"><button>搜索</button></form>'}
function ending(id){const end=FRAME_ENDINGS[id];let extra=caseState.secrets.includes('sugar')?'<p>我把那张橘子糖纸摊开。姐姐看见两个针眼，伸手在玻璃上点了第三下。我们小时候的车票，今天又坐了一站。</p>':'';
 return '<div class="wrap"><article class="article ending"><header><p class="kicker">林麦　/　4月18日以后</p><h1>'+end.title+'</h1></header><p><b>'+end.lead+'</b></p>'+end.body.map(s=>'<p>'+s+'</p>').join('')+extra+'<p class="previous">'+(caseState.editorial==='correct'?'那天八点，节目播了订正。画面只放了裁线和那页日期，没人再看见十五岁的我穿着姐姐的外套走向车站。':'那天八点，街坊号换了条修路消息。我在消息里问阿彭还留不留原片。他说，给你们留着。')+'</p><div class="actions"><button class="primary" data-ui="revisit">再回一次照相馆</button>'+linkToNotebook()+'</div><p class="meta">已发现 '+caseState.endings.length+' / 3 个结局</p></article></div>'}
function header(site,part,guided){
 const intro=part[0]==='prologue',section=part[0]==='replay'?(part[1]==='item'?'item':'play'):part[0];
 const slug=section==='item'?'item/0418':section==='site'?'':section==='read'?'p/'+part[1]:section==='play'?(site==='shop'?'messages/':'view/')+part[1]:section;
 const address=icon('lock')+'<span>'+FRAME_SITES[site].host+(slug?'/'+esc(slug):'')+'</span>';
 const plain=document.getElementById('plain-address'),mark=document.getElementById('opening-brand');
 addr.hidden=guided;plain.hidden=!guided||intro;mark.hidden=!intro;
 addr.innerHTML=address;plain.innerHTML=address;
 document.querySelector('.arrows').hidden=intro;
 document.getElementById('back').disabled=!(history.state?.frameIndex>0);
 document.getElementById('forward').disabled=(history.state?.frameIndex||0)>=stackMax;
 document.getElementById('menu').setAttribute('aria-label',guided?'声音与设置':'浏览器菜单');
}
function render(){
 let r=where(),[type,key,term]=r,body,title,site='shop';const current=stepNow();
 if(!browserAvailable()&&['read','site','search'].includes(type))return move(homeRoute(),true);
 if(type==='prologue'){body=storyStart();title='找货提醒'}
 else if(type==='replay'){
  if(!caseState.started||!openingStops.includes(key))return move(['prologue'],true);
  site=['strip','lead'].includes(key)?'lab':'shop';body=key==='item'?firstListing(true):openingPage(key,true);title='重看开场';
 }
 else if(type==='play'){
  const i=indexOfStep(key);
  if(!caseState.started||i<0||i>caseState.step)return move(homeRoute(),true);
  const step=FRAME_STEPS[i];site=step.site;title=step.title;
  if(openingScenes.includes(key)){site=key==='strip'?'lab':'shop';body=openingPage(key)}
  else if(key==='cabinet'&&!browserAvailable()){site='lab';body=openingPage('lead');title='底样背面的日子'}
  else body=scene(step);
 }
 else if(type==='read'&&canRead(key)){const d=byId[key];if(!caseState.read.includes(key)){caseState.read.push(key);save()}site=d.site;body=article(d);title=d.title}
 else if(type==='site'&&FRAME_SITES[key]){site=key;body=homePage(site);title=FRAME_SITES[site].sub}
 else if(type==='search'&&(key==='all'||FRAME_SITES[key])){site=key==='all'?'shop':key;body=searchPage(key,term);title='搜索网页'}
 else if(type==='end'&&FRAME_ENDINGS[key]&&caseState.endings.includes(key)){site='home';body=ending(key);title=FRAME_ENDINGS[key].title}
 else if(type==='item'){
  if(!caseState.introSeen&&!caseState.started)return move(['prologue'],true);
  body=browserAvailable()?product():firstListing(false);title='清柜出一台银色卡片机';
 }else return move(homeRoute(),true);
 currentRoute=r;activeSite=site;
 const guided=pageIsGuided(r);document.body.className=site+(guided?' guided':'')+(type==='prologue'?' prologue':'');
 app.innerHTML=(type==='prologue'?'':mast(site,guided))+body;header(site,r,guided);
 document.title=type==='prologue'?'试机照 · 找货提醒':title+' · '+FRAME_SITES[site].name+'｜试机照';
 const firstSource=type==='read'&&key==='lane-lockers'&&current.id==='cabinet';
 trail.innerHTML=caseState.started&&['read','site','search'].includes(type)?'<button data-ui="current">‹　'+(firstSource?'看完了，回去对照旧照片':'回到'+esc(caseState.lastEnd?'结局':current.title))+'<span>继续</span></button>':'';
 syncMusic();
}
function refresh(keep){save();const y=window.scrollY,focus=document.activeElement,k=focus?.dataset;render();if(keep){if(k?.slider){app.querySelector('input[data-slider="'+k.slider+'"]')?.focus({preventScroll:true})}window.scrollTo(0,y)}}
function advance(id){const i=indexOfStep(id);if(i<caseState.step){move(['play',FRAME_STEPS[i+1].id]);return}if(i<FRAME_STEPS.length-1){caseState.step=i+1;save();move(['play',stepNow().id])}}
function endCase(which){caseState.lastEnd=which;if(!caseState.endings.includes(which))caseState.endings.push(which);save();playClick('shutter');move(['end',which])}
function dialogBox(title,body){panelContent.innerHTML='<header><h2>'+esc(title)+'</h2><button data-ui="close" aria-label="关闭弹窗">关闭</button></header>'+body;if(!panel.open)panel.showModal()}
function showDetail(name,title,caption,pos){save();const art=photo(name,title);const xy=pos||[50,50];dialogBox(title,'<figure class="stage"><img src="'+asset('frame-'+name+'.webp')+'" style="transform:scale(1.7);transform-origin:'+xy[0]+'% '+xy[1]+'%" alt="'+esc(caption)+'"></figure><p>'+esc(caption)+'</p><details><summary>看整张照片</summary><div class="stage">'+art+'</div></details>')}
function notes(){dialogBox('随手记','<label for="hand-notes">我写的</label><textarea id="hand-notes" placeholder="人名、日期、一个还没想通的地方……">'+esc(caseState.notes)+'</textarea><p class="meta">自动保存在当前浏览器。按 Esc 或点关闭回到原处。</p>'+((caseState.quotes.length)?'<div class="file-group"><h2>网页摘记</h2>'+caseState.quotes.map(id=>{const d=byId[id];return d?'<div class="noted">'+esc(caseState.snippets[id]||d.summary)+linkDoc(id)+'</div>':''}).join('')+'</div>':'')+(caseState.secrets.length?'<div class="file-group"><h2>夹在本子里</h2>'+caseState.secrets.map(id=>'<p>'+({sugar:'打了两个针眼的橘子糖纸',portrait:'小鲁父亲露出棉袄的全幅照',print:'寄回照相馆的一个“取”字',ticket:'刻着小汽车的旧票根'}[id]||esc(id))+'</p>').join('')+'</div>':''))}
function directory(){
 const audioControls='<button data-ui="music">'+icon('music')+'　配乐'+(caseState.music?'已开':'已关')+'</button><button data-ui="fx">物件音效'+(caseState.sound?'已开':'已关')+'</button>';
 const replayLink=caseState.started?'<a class="doc-link" href="'+url('prologue')+'">重看开场</a>':'';
 const legacy='<a class="bare" href="'+(window.PACKED_MEDIA?'雾港回铃.html':'harbour.html')+'">旧作《雾港回铃》</a>';
 if(pageIsGuided(currentRoute)){
  const resume=caseState.started&&(previewing()||currentRoute[0]==='prologue')?'<button data-ui="current">回到我的调查</button>':'';
  dialogBox('声音与设置','<div class="menu-list">'+audioControls+resume+'</div><details class="box"><summary>其他入口</summary>'+replayLink+legacy+'</details>');return;
 }
 const sites=Object.entries(FRAME_SITES).map(([id,s])=>'<a class="doc-link" href="'+url('site',id)+'">'+s.name+'　›</a>').join('');
 const past=FRAME_STEPS.slice(0,caseState.step+1).map(step=>'<a class="doc-link" href="'+url('play',step.id)+'">'+esc(step.title)+'</a>').join('');
 dialogBox('浏览器','<div class="menu-list"><button data-ui="current">'+icon('chat')+'　继续当前调查</button><button data-ui="notes">'+icon('note')+'　随手记</button>'+audioControls+'</div>'+
  '<div class="file-group"><h2>常用网站</h2>'+sites+'</div><details class="box"><summary>去过的现场</summary>'+replayLink+past+'</details>'+
  (caseState.stars.length?'<details class="box"><summary>收藏夹</summary>'+caseState.stars.map(linkDoc).join('')+'</details>':'')+legacy);
}
function pocket(stage=0){const lines=['外套左边口袋是我自己的钥匙，右边有一层磨薄的布。','手指从破洞伸下去，碰到一层脆纸。','两颗糖早就吃掉了。我从夹层里取出一张橘子糖纸，上面扎着两个旧针眼。'];dialogBox('黄外套的口袋','<p>'+lines[stage]+'</p><div class="actions">'+(stage===0?'<button data-ui="deep-pocket">沿右口袋的针脚摸</button>':stage===1?'<button data-ui="get-sugar">翻开里衬</button>':'<button data-ui="close">夹进本子</button>')+'</div>')}
const musicTracks=['lampwick','safelight','parallax','foldlight','ebb'];let trackName='',audioPlayer=null,effectCtx=null;
function syncMusic(){if(!caseState.music||!caseState.started){audioPlayer?.pause();return}const id=previewing()||currentRoute[0]==='prologue'?'lampwick':caseState.lastEnd?'ebb':musicTracks[caseState.step<6?0:caseState.step<12?1:caseState.step<17?2:caseState.step<21?3:4];if(!audioPlayer){audioPlayer=new Audio();audioPlayer.loop=true;audioPlayer.volume=.27}if(trackName!==id){trackName=id;audioPlayer.src=asset('score-'+id+'.mp3')}if(audioPlayer.paused)audioPlayer.play().catch(()=>{})}
function playClick(kind){if(!caseState.sound)return;try{effectCtx||=new (window.AudioContext||window.webkitAudioContext)();if(effectCtx.state==='suspended')effectCtx.resume().catch(()=>{});const t=effectCtx.currentTime,g=effectCtx.createGain(),o=effectCtx.createOscillator();o.type='triangle';o.frequency.setValueAtTime(kind==='shutter'?370:kind==='paper'?160:245,t);o.frequency.exponentialRampToValueAtTime(64,t+.045);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(kind==='shutter'?.09:.045,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+.052);o.connect(g);g.connect(effectCtx.destination);o.start(t);o.stop(t+.06)}catch{}}
document.getElementById('back').addEventListener('click',()=>history.back());
document.getElementById('forward').addEventListener('click',()=>history.forward());
document.getElementById('notebook').innerHTML=icon('note')+'<span>随手记</span>';
document.getElementById('menu').innerHTML=icon('more')+'<span>菜单</span>';
document.getElementById('notebook').onclick=notes;document.getElementById('menu').onclick=directory;
addr.onclick=()=>{if(!pageIsGuided(currentRoute))dialogBox('查网址或搜网页',searchForm('all')+'<div class="file-group">'+Object.entries(FRAME_SITES).map(([id,s])=>'<a class="doc-link" href="'+url('site',id)+'">'+s.name+'　'+s.host+'</a>').join('')+'</div>')};
panel.addEventListener('click',e=>{if(e.target===panel)closePanel()});
panel.addEventListener('close',()=>{if(currentRoute[0]==='play'){const y=window.scrollY;render();window.scrollTo(0,y)}});
document.addEventListener('click',e=>{
 const l=e.target.closest('a[href^="#/f/"]');if(l&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();try{move(l.hash.slice(4).split('/').map(decodeURIComponent))}catch{}return}
 const inspection=e.target.closest('figure[data-inspect]');if(inspection){handleOpening(inspection.dataset.inspect);return}
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.opening){handleOpening(b.dataset.opening,b.dataset.value??'');return}
 if(b.dataset.act==='p'&&currentRoute[0]==='play'){handleScene(currentRoute[1],b.dataset.do,b.dataset.val??'');return}
 const {ui,key}=b.dataset;
 if(ui==='start'){if(previewing()){move(['replay','photo']);return}if(!caseState.started){caseState.started=true;caseState.introSeen=true;save()}goCurrent()}
 else if(ui==='current')goCurrent();
 else if(ui==='close')closePanel();
 else if(ui==='notes')notes();
 else if(ui==='search')move(['search',key,'']);
 else if(ui==='hint'&&currentRoute[0]==='play'){const st=FRAME_STEPS[indexOfStep(currentRoute[1])];hintStage=1;dialogBox('想想下一步','<p>'+esc(st.hint)+'</p><div class="actions"><button data-ui="hint-more">再具体一点</button></div>')}
 else if(ui==='hint-more'){dialogBox('再具体一点','<p>'+esc(FRAME_STEPS[indexOfStep(currentRoute[1])].help)+'</p>')}
 else if(ui==='quote'){const selected=window.getSelection();const line=selected&&selected.toString().trim()&&selected.anchorNode?.parentElement?.closest('.article-body')?selected.toString().trim():byId[key].body[0];caseState.snippets[key]=line.slice(0,1800);if(!caseState.quotes.includes(key))caseState.quotes.push(key);save();inform('已摘到随手记，点摘记可回原网页。')}
 else if(ui==='star'){caseState.stars=caseState.stars.includes(key)?caseState.stars.filter(x=>x!==key):[...caseState.stars,key];refresh(true)}
 else if(ui==='photo'){const [name,caption]=docImages[key];showDetail(name,caption,byId[key].summary)}
 else if(ui==='pocket')pocket(caseState.secrets.includes('sugar')?2:0);
 else if(ui==='deep-pocket')pocket(1);
 else if(ui==='found-paper')littlePaper(key);
 else if(ui==='paper-answer')littlePaper(...key.split('|'));
 else if(ui==='get-sugar'){if(!caseState.secrets.includes('sugar'))caseState.secrets.push('sugar');save();playClick('paper');pocket(2)}
 else if(ui==='music'){caseState.music=!caseState.music;save();syncMusic();directory()}
 else if(ui==='fx'){caseState.sound=!caseState.sound;save();directory()}
 else if(ui==='revisit'){caseState.lastEnd='';save();move(['play','timer'])}
});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='opening-ticket'){openingWork('order').ticket=t.value;saveOpening();return}if(t.id==='hand-notes'){caseState.notes=t.value;save();return}if(t.dataset.slider&&currentRoute[0]==='play'){const v=Number(t.value),k=t.dataset.slider,s=workOf(currentRoute[1]);s[k]=v;t.closest('label').querySelector('output').textContent=String(v);if(k==='crop'){app.querySelector('.film-mask.left').style.width=(24-v*.24)+'%';app.querySelector('.film-mask.right').style.width=(12-v*.12)+'%'}if(k==='offset')app.querySelector('.stamp-half.right').style.transform='translateY('+v*7+'px)';if(k==='dx'||k==='dy')app.querySelector('.overlay').style.transform='translate('+(s.dx??2)*11+'%,'+(s.dy??-1)*14+'%) scaleX('+(s.flipped?1:-1)+')';save()}});
document.addEventListener('change',e=>{if(e.target.dataset.slider&&currentRoute[0]==='play'){workOf(currentRoute[1])[e.target.dataset.slider]=Number(e.target.value);refresh(true)}});
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();const data=new FormData(f);
 if(f.dataset.form==='opening-order'){handleOpening('redeem',String(data.get('ticket')||''));return}
 if(f.dataset.form==='neighbour'&&currentRoute[1]==='interviews'){askNeighbour(String(data.get('question')||'').trim());return}
 if(f.dataset.form==='search'){const q=String(data.get('query')||'').trim(),site=Object.entries(FRAME_SITES).find(([,s])=>q.replace(/^https?:\/\//,'').replace(/\/$/,'')===s.host);move(site?['site',site[0]]:['search',String(data.get('scope')||'all'),q]);return}
 if(currentRoute[0]==='play'){const s=workOf(currentRoute[1]);if(f.dataset.form==='cabinet')s.year=data.get('year');handleScene(currentRoute[1],'check','')}
});
window.addEventListener('popstate',()=>{closePanel();hintStage=0;render()});
window.addEventListener('hashchange',()=>{closePanel();render()});
document.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='n'){e.preventDefault();if(panel.open)closePanel();else notes()}});
// A returning browser may still have the previous HTML while its scripts have refreshed.
if(!document.getElementById('plain-address')&&!window.PACKED_MEDIA){
 const fresh=new URL(location.href);fresh.searchParams.set('entry','notice');
 if(fresh.href!==location.href)location.replace(fresh.href);
 else{
  const retry=document.createElement('a');fresh.searchParams.set('refresh',String(Date.now()));
  retry.href=fresh.href;retry.textContent='重新打开《试机照》';retry.className='primary';app.replaceChildren(retry);
 }
}else render();
