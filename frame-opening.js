const openingScenes=['photo','shelf','order','strip'];
const openingStops=['item',...openingScenes,'lead'];
const previewStore='shijizhao.opening-preview';
let openingPreview={};
try {
 const stored=JSON.parse(sessionStorage.getItem(previewStore)||'null');
 if(stored&&typeof stored==='object'&&!Array.isArray(stored))openingPreview=stored;
} catch {}

function browserAvailable(){
 return caseState.browsing||caseState.step>indexOfStep('cabinet');
}
function homeRoute(){
 if(!caseState.started)return [caseState.introSeen?'item':'prologue'];
 return caseState.lastEnd?['end',caseState.lastEnd]:['play',stepNow().id];
}
function previewing(){return currentRoute[0]==='replay'}
function pageIsGuided(route){return route[0]==='prologue'||route[0]==='replay'||!browserAvailable()}
function openingWork(id){
 if(!previewing())return workOf(id);
 return openingPreview[id]||=(Object.create(null));
}
function saveOpening(){
 if(!previewing()){save();return}
 try {sessionStorage.setItem(previewStore,JSON.stringify(openingPreview))} catch {}
}
function openingButton(label,action,value=''){
 return '<button class="primary opening-next" data-opening="'+esc(action)+'" data-value="'+esc(value)+'">'+esc(label)+icon('arrow')+'</button>';
}
function storyStart(){
 return '<div class="intro-wrap"><article class="intro-letter">'+
  '<figure class="intro-street">'+photo('wall','向阳路东口，老楼墙根摆着还没取走的快递。')+'</figure>'+
  '<div class="intro-copy"><p class="kicker">林麦　·　4月18日　16:47</p><h1>找货提醒响了</h1>'+
  '<p>六年前，姐姐林乔没回家。后来我在二手网上留了条提醒，找她那台缠着红线的银色相机。</p>'+
  '<p>今天，我刚推上快递柜门，手机在外套口袋里震了一下。这是那条提醒头一回响。</p>'+
  '<button class="phone-alert" data-opening="listing"><span class="alert-mark" aria-hidden="true">槐</span><span><small>槐市闲集　·　刚刚</small><b>查看刚上架的银色相机</b></span>'+icon('arrow')+'</button></div></article></div>';
}
function firstListing(isPreview){
 const resume=!isPreview&&caseState.started;
 return '<div class="wrap listing-wrap"><article class="product opening-listing"><figure class="product-photo">'+photo('camera','柜台上的银色卡片机。黑腕绳在机身边上缠了一长一短两根红线。')+'</figure>'+
  '<div class="product-info"><span class="listing-by">小顾清柜　·　椿城南槐里</span><h1>清柜出一台银色卡片机</h1><div class="price"><small>¥</small>80</div>'+
  '<p class="seller-copy">店里后天交钥匙。今天翻柜子找出来的，电池还在。想试机可以问我。</p>'+
  '<p class="opening-thought">腕绳上的结，一头长，一头短。我给姐姐系的。</p>'+
  '<button class="primary" data-ui="start">'+icon('chat')+' '+(resume?'继续我的调查':'问卖家能不能开机')+'</button></div></article></div>';
}
function counterPhotograph(){
 return '<div class="backdrop">'+photo('lab','照相馆柜台')+'</div><div class="print-on-table">'+photo('pickup','芥黄色外套的女孩左手拎着袋子，背对镜头')+'</div><span class="metalclip"></span>';
}
function openingPhoto(s){
 const cuff=s.looks?.includes('cuff'),edge=s.looks?.includes('edge');
 let picture=counterPhotograph(),caption='我低头看了一眼。那袋葱还挂在我左手上。',question='放大照片里的左袖',action='cuff';
 if(cuff&&!edge){
  picture=photo('pickup','放大的左袖和提袋的手','cuff-closeup');
  caption='两道白线，一针正，一针歪。是我自己补的袖口。可画面右下那一角，怎么翘起来了？';
  question='看看右下角的白边';action='edge';
 }else if(cuff&&edge){
  picture='<div class="edge-closeup">'+counterPhotograph()+'</div>';
  caption='白边下面压着一截夹子。连我脚下的马路，都跟着那个纸角弯了起来。';
  question='问她在哪儿按的快门';action='next';
 }
 return '<p class="reply">你好，能开机吗？方便现在拍一张吗？</p>'+
  chat('小顾','能开。你看，刚按的。')+'<figure class="stage opening-photo"'+(action==='next'?'':' data-inspect="'+action+'"')+'>'+picture+'</figure>'+
  '<p class="opening-thought" aria-live="polite">'+caption+'</p>'+openingButton(question,action);
}
function openingShelf(s){
 const turned=s.turned?.includes('red');
 if(!turned)return chat('小顾','我就在店里。爸刚洗了张相片搁在柜台上，我拿手边这台拍的。你认识相片里的人？')+
  '<p class="reply">那是我。你用的是缠红线的那台吗？</p>'+
  '<figure class="stage strap-photo" data-inspect="turn">'+photo('camera','机身左边，红线缠在腕绳上')+'</figure>'+openingButton('翻看腕绳下面的纸签','turn');
 return chat('小顾','糟了。本来要卖的是旁边那台灰绳的。这个白签是我爸给人留东西用的。')+
  '<figure class="claim-ticket"><small>春和照相　寄存联</small><strong>等人取</strong><span>银色卡片机　尾号 214</span></figure>'+
  '<p class="opening-thought">我妈以前送东西去修，拿回来的就是这种白签。</p>'+openingButton('请她把红绳这台留给我','next');
}
function ticketPaper(){
 return '<div class="order-parts" aria-label="小顾发来的取件联正反两面"><figure><small>寄存袋 · 柜名</small><strong>向阳</strong></figure><figure><small>取件联 · 顺序号</small><strong>042</strong></figure></div>';
}
function openingOrder(s){
 if(!s.unfolded)return chat('小顾','相机已经撤下来了。我爸说，柜台上那张是从一个旧片袋里翻印的。我把取件联发你，你能看整袋。')+
  '<div class="folded-slip" aria-hidden="true"><span>春和照相</span><i></i><small>取件人留存</small></div>'+openingButton('展开小顾发来的取件联','unfold');
 return chat('小顾','我爸这套老相册，要把袋上的柜名和小票的号码连起来填。')+ticketPaper()+
  '<form class="opening-order" data-form="opening-order"><label for="opening-ticket">取件号</label><input class="textinput" id="opening-ticket" name="ticket" autocomplete="off" placeholder="柜名和号码连着填" value="'+esc(s.ticket||'')+'">'+
  (s.msg?'<p class="opening-feedback" role="status">'+esc(s.msg)+'</p>':'')+'<button class="primary opening-next">打开这个片袋'+icon('arrow')+'</button></form>';
}
function openingStrip(s){
 const c=chains.strip,pick=s.chain||[];
 const tiles=c.display.map(id=>{
  const n=pick.indexOf(id);
  return '<button class="tile" data-opening="piece" data-value="'+id+'" aria-pressed="'+(n!==-1)+'">'+photo(id,c.items[id])+'<b>'+c.items[id]+'</b>'+(n!==-1?'<small>第 '+(n+1)+' 格</small>':'')+'</button>';
 }).join('');
 return chat('小顾','袋里有三格，传到手机上顺序乱了。我爸说镜头从左往右挪，先拍的是那面没人的墙。')+
  '<p class="opening-instruction">从没人的那张开始，按拍摄顺序点三张照片。</p><div class="grid3 opening-strip">'+tiles+'</div>'+
  '<p class="striporder" aria-live="polite">'+(pick.length?pick.map(id=>c.items[id]).join(' → '):'')+'</p>'+
  (s.msg?'<p class="opening-feedback" role="status">'+esc(s.msg)+'</p>':'')+
  (pick.length===3?openingButton('翻过接好的底样','next'):'')+
  (pick.length?'<button class="bare undo-piece" data-opening="undo">撤回上一张</button>':'');
}
function openingLead(replay){
 const label=replay?'回到我的调查':'打开燕子的街坊帖';
 return '<figure class="strip-back"><small>春和照相 · 片袋收存章</small><strong>2019 年 4 月 18 日</strong></figure>'+
  '<p class="opening-thought">我把底样翻过来，又对了一次日期。六年前，我还得去燕子家面馆取快递。门口那排柜子是什么时候才有的？</p>'+
  chat('小顾','燕子记得。第一天能用柜子，她还专门在街坊版发了个帖。我给你找着了。')+
  (replay?'<p class="meta">重看开场到这里。你的调查还停在原处。</p>':'')+openingButton(label,replay?'resume':'open-web');
}
function firstResearch(){
 const s=workOf('cabinet');
 return '<div class="wrap opening-wrap"><article class="maincard opening-card"><header><p class="kicker">槐里街坊　/　向阳路东口</p><h1>快递柜是哪年装的？</h1></header>'+
  '<p class="opening-thought">底样收在 2019 年 4 月 18 日。燕子第一次告诉街坊可以来取件，是哪一年？</p>'+
  '<div class="source-link">'+linkDoc('lane-lockers')+'</div>'+
  '<form class="opening-order" data-form="cabinet"><label for="locker-year">第一次收件的年份</label><input id="locker-year" class="textinput" name="year" inputmode="numeric" maxlength="6" placeholder="四位年份" value="'+esc(s.year||'')+'">'+
  reply(s.msg)+'<button class="primary opening-next">和底样上的日期对一对'+icon('arrow')+'</button></form>'+
  '<details class="box compare-prints"><summary>再看看两张街口的照片</summary><div class="art-pair"><figure>'+photo('wall','2019年的底样，灰绿柜门已经入镜')+'<figcaption>2019年收存的底样</figcaption></figure><figure>'+photo('pickup','今天取件时身后的灰绿柜门')+'<figcaption>今天的试机照</figcaption></figure></div></details></article></div>';
}
function openingPage(id,replay=false){
 const step=FRAME_STEPS.find(x=>x.id===id);
 const titles={photo:'小顾发来一张照片',shelf:'腕绳下的白签',order:'小顾发来的取件联',strip:'片袋里的三张照片',lead:'底样背面的日子'};
 const s=replay?(openingPreview[id]||={}):workOf(id==='lead'?'cabinet':id);
 const content={photo:openingPhoto,shelf:openingShelf,order:openingOrder,strip:openingStrip};
 return '<div class="wrap opening-wrap"><article class="maincard opening-card"><header><p class="kicker">'+(id==='photo'||id==='shelf'||id==='order'?'槐市闲集　/　与小顾的私信':'春和照相　/　向阳柜')+'</p>'+
  '<h1>'+titles[id]+'</h1></header><section class="opening-body" aria-label="'+esc(step?.title||titles[id])+'">'+(id==='lead'?openingLead(replay):content[id](s))+'</section></article></div>';
}
function redrawOpening(previous){
 saveOpening();
 const y=window.scrollY;
 render();
 const button=previous&&Array.from(app.querySelectorAll('[data-opening]')).find(b=>b.dataset.opening===previous.action&&b.dataset.value===previous.value);
 const target=button||app.querySelector('.opening-next');
 if(target)target.focus({preventScroll:true});
 if(previous)window.scrollTo(0,y);
 else if(window.scrollY>0)window.scrollTo(0,0);
}
function nextOpening(id){
 saveOpening();
 if(previewing())move(['replay',openingStops[openingStops.indexOf(id)+1]]);
 else advance(id);
}
function handleOpening(action,value=''){
 const id=currentRoute[1],replay=previewing();
 if(action==='listing'){
  if(caseState.started){openingPreview={};try{sessionStorage.removeItem(previewStore)}catch{}move(['replay','item'])}
  else{caseState.introSeen=true;save();move(['item'])}
  return;
 }
 if(action==='resume'){goCurrent();return}
 if(action==='open-web'){
  if(!replay&&caseState.step===indexOfStep('cabinet')){
   caseState.browsing=true;save();move(['read','lane-lockers']);
  }
  return;
 }
 if(!openingScenes.includes(id))return;
 const s=openingWork(id);
 if(id==='photo'){
  if(action==='cuff'||(action==='edge'&&s.looks?.includes('cuff')))pushUnique(s,'looks',action);
  else if(action==='next'&&['cuff','edge'].every(k=>s.looks?.includes(k))){nextOpening(id);return}
 }else if(id==='shelf'){
  if(action==='turn'){s.camera='red';pushUnique(s,'turned','red');playClick('paper')}
  else if(action==='next'&&s.turned?.includes('red')){nextOpening(id);return}
 }else if(id==='order'){
  if(action==='unfold'){s.unfolded=true;playClick('paper')}
  else if(action==='redeem'&&s.unfolded){
   s.ticket=value;if(/^向阳(?:柜)?0*42$/.test(textNorm(value))){s.msg='';nextOpening(id);return}
   s.msg='这袋没查到。把左边的柜名写在前面，再接上右边的号码。';
  }
 }else if(id==='strip'){
  const order=chains.strip.order;s.chain||=[];
  if(action==='piece'&&order.includes(value)){
   if(s.chain.includes(value))s.chain=s.chain.filter(k=>k!==value);else s.chain.push(value);s.msg='';
  }else if(action==='undo'){s.chain.pop();s.msg=''}
  else if(action==='next'){
   if(s.chain.join()===order.join()){s.msg='';nextOpening(id);return}
   s.msg='墙在女孩身后，汤罐从她旁边露出来。看看哪两张边上的东西能接起来。';
  }
 }
 redrawOpening(action==='piece'?{action,value}:null);
}
