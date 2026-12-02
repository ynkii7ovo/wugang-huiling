FRAME_MORE.push(
 {id:'lab-tile',site:'lab',title:'老相册里分成六块的那张图',by:'顾成 · 冲印同行留言',date:'2019-04-18 17:12',summary:'“大图一发就糊，我分成六块传。帮我看看，她两只手拿着什么？”',body:['老夏　翻出当时的聊天了。你把带附件的老帖开一下，我没把它下载到本机，一直在那个冲印相册里。','顾成　有六块是我分开发的。那阵子发大图到群里，一放大就只剩色块。有个同行说白边那人像是乔乔她妈。我问他手上有没有机子。','迁移公告　此帖保留当日时间。较早的附件按文件入库顺序重新排列。您可以把缩略图挪到空白相册桌面上，随意交换位置。'],links:['lab-strip','lab-return']},
 {id:'lane-guests',site:'lane',title:'能讲讲那天下午的人，还剩这几位',by:'阿彭 · 街坊回信',date:'2025-04-18',summary:'梁姐每天关了缝纫店才回信。徐小棠下班早一些，头像从没换过。',body:['徐小棠　我就在街坊号上。是我给麦麦戴的护腕，有什么我知道的直接问我。','阿满　我周日也在店里，愿意说。只别又把我写成在车站看见姐姐的人，我那下午从头到尾都在给客人修耳边。','梁姐　我把店门钥匙交给儿子了，今天我有空。谁让我帮着回忆，我都会说清我当时站在哪儿。'],links:['lane-copies','cut-slate']},
 {id:'home-season',site:'home',title:'姐，咱们家现在换了几样东西',by:'林麦 · 窗边的问答',date:'2025-04-18',summary:'她想知道门口那棵树、楼底的狗、还有妈妈出门前找两次的钥匙。',body:['楼底那只黄狗跑丢过半天，最后发现在楼上睡。现在它老得上不去楼了，太阳好时还趴在门口。','我跟姐姐说，厨房换了小冰箱，旧柜门上她量我身高的线没有丢，妈连柜门一起拆了，靠在新冰箱后头。','她半天没再写。我蹲下往柜台底下望，看见她正偷偷把脸埋在袖子里。我就也蹲在那儿，过一会儿才跟她说别的。'],links:['home-note','home-extras']}
);
const FRAME_VISITS={
 mosaic:{after:'loan',site:'lab',who:'顾成',title:'六块旧附件',line:'当年我还给同行看过最右那一格。老网页的大图一传就糊，我拆成六块发。你拼起来，给我看那个人拿机子了没。',docs:['lab-tile','lab-strip','lab-return'],hint:'先找上下连起来的柜门和门框，再沿灰毛衣的领口、手指、汤罐往两边接。点两块即可互换。',help:'打开“读每一块的图像描述”，可以依照左上、正上、右上、左下、正下、右下六格复位。拼好后看妈妈的双手。',result:'我妈两只手都在汤罐上。她站在照片里。镜头后头一定还有一个人。'},
 interviews:{after:'copies',site:'lane',who:'林麦',title:'找那天在场的人说几句话',line:'阿满的店开门了。我先问他那天下午在哪，再去找记得我那只手的人。有些话，我想听他们自己说。',docs:['lane-guests','lane-copies','cut-slate'],hint:'问徐小棠护腕是谁的、她怎么认得。问梁姐，当年的女孩为何要走那几步。问题可以自己打字。',help:'徐小棠聊“护腕”后追问“怎么认出”。梁姐聊“车站”后追问“为什么请我穿姐姐的外套”。阿满和其他问题可自由问。',result:'小棠说她见过那只手。梁姐说她见过我穿上那件衣服。我把两段话记在一起，重新打开原片。'}
};
for(const [id,story] of Object.entries(FRAME_VISITS))FRAME_STEPS.splice(FRAME_STEPS.findIndex(s=>s.id===story.after)+1,0,{...story,id});
FRAME_STEPS.find(s=>s.id==='meeting').docs.push('home-season');
FRAME_STEPS.find(s=>s.id==='align').docs.push('home-gap');
const sixPieces=['左上，暗窗、灰绿柜与背景','正上，妈妈的短发和眉眼','右上，门框与斜胶带','左下，窗沿和靠近柜子的衣袖','正下，两只手与绿色提梁','右下，罐身边缘和木门'];
const mosaicStart=[4,0,5,2,1,3];
function mosaic(s){
 const tiles=s.tiles||mosaicStart,done=tiles.every((t,i)=>t===i);
 return '<div class="box"><h3>顾成的冲印相册　<small>2019 / 04 / 18</small></h3><p>依次点两块，它们会交换位置。对齐了，窗框和毛衣的纹理就能接上。</p><div class="mosaic-board">'+tiles.map((t,i)=>btn('<span class="mosaic-crop"><img src="'+asset('frame-soup.webp')+'" alt="'+sixPieces[t]+'" style="left:-'+(t%3*100)+'%;top:-'+(Math.floor(t/3)*100)+'%"></span>'+(s.describe?'<small>'+sixPieces[t]+'</small>':''),'piece',String(i),{cls:'mosaic-piece',on:s.pick===i})).join('')+'</div>'+btn(s.describe?'收起图像描述':'读每一块的图像描述','description')+(done?'<p class="response">整幅接上了。绿色的提梁在一只手里，另一只手托住罐底。</p>':'')+'</div>'+group('照片上的妈妈当时在做什么？','holding',{camera:'一手举相机，一手抱汤罐',soup:'两只手都护着那罐汤',wave:'站在门口招手'},s.holding)+goBtn('把全图存回老相册','finishVisit');
}
const neighbours={
 xu:{name:'徐小棠',job:'初三女篮的旧队友',opener:'听得见。我在晒球衣，蓝色记号笔放洗衣机里跟着洗了半天，现在一手蓝。你说。',topics:{
  wrist:['护腕是谁的？','是我的。你那天很要面子，说落地没撑好。我给你套左腕上，把那只手往你书包带里塞，省得垂着疼。',['护腕','手腕','受伤','左手']],
  mark:['你怎么认得是同一只？','粘带末端剪开过，没有剪齐，伸出个三角。我拉紧了它正好戳你小指。衣服可以认错，这个角我自己剪的。',['怎么认','三角','剪','记号','粘带'],'wrist'],
  qiao:['你认识我姐吗？','见过。她来接你总提一个空袋子，顺路买晚饭的菜。你比赛输了，她先凶两句，凶完再把你自行车骑回去。',['我姐','林乔','姐姐']],
  today:['现在还打球吗？','打。现在输球没人去哭了，都在地上找护膝。你回椿城久一点的话，周六还有个位置。',['打球','后来','现在','球衣']]
 }},
 liang:{name:'梁姐',job:'那期节目的采访人',opener:'我在，今天不用赶回去踩缝纫机。麦麦，有句话你要问好多年了吧。',topics:{
  station:['你在车站哪儿？','我站在树那头给你招手。老金在我身后偏左举机子。你走过来第一句是：“姐姐要往哪走？”我跟你说，走到我这儿就行。',['车站','站前','树','在哪','招手']],
  coat:['为什么请我穿姐姐的外套？','有人记得一件浅蓝衣服，没人能说清在哪儿见过。我想让电视机前的人看看样子。你抱着衣服到场，说洗过了，可能显浅。我应该把“情景补拍”当面给你看过才放那条片。',['外套','为什么','谁让','牛仔','补走'],'station'],
  stop:['那张寻人图后来怎样了？','你妈给我打来电话，先说听到乔乔，又让我把纸单收回来。她原话我记在帖子里。有个字她怕我漏掉，叫我重念一遍。',['寻人','撤','后来','原帖']],
  sew:['那件外套还在吗？','在你们家。我把走路那场留下的别针取下来，接过你校服，亲手把外套叠了给你。袖口里还有一道你的笔印。',['衣服去哪','缝纫','别针','校服']]
 }},
 man:{name:'阿满',job:'站前的理发师',opener:'能讲，我把吹风机关了。',topics:{
  saw:['你在站前见过谁？','我就在南槐里那间店。我“看见过”的是手机上的画面。有人把“阿满手里有图”说成“阿满那天在场”，接电话的人都快把我问糊涂了。',['站前','在哪','目击','见过']],
  mark:['图上的半个白圈呢？','我用拇指按暂停，蹭了下音量，正巧卡在那格。我没弄清怎么关，就把图发给燕子了。后来大家那几张右下角都剩一半白圈。',['白圈','音量','截图','转发'],'saw'],
  why:['六年了为什么还留图？','理发店的手机从来没换过，贴膜裂了条缝。有次我小女儿拿它画太阳，把那个半圈也当太阳涂黄了。我怕原图没了，单独留了一份。',['为什么','六年','留图','手机']]
 }}
};
function interview(s){
 const key=s.guest||'man',g=neighbours[key],talks=s.talks||{},seen=talks[key]||[];
 const choices=Object.fromEntries(Object.entries(g.topics).filter(([,t])=>!t[3]||seen.includes(t[3])).map(([k,t])=>[k,t[0]]));
 return '<div class="box"><h3>街坊私信</h3>'+choicesDirect(Object.fromEntries(Object.entries(neighbours).map(([k,g])=>[k,g.name])),'guest',[key])+'<small>'+g.job+'</small>'+chat(g.name,g.opener)+seen.map(k=>g.topics[k]?'<p class="reply">'+esc(g.topics[k][0])+'</p>'+chat(g.name,g.topics[k][1]):'').join('')+'<div class="file-group"><h2>我想问</h2>'+choicesDirect(choices,'askTopic',seen)+'<form class="row" data-form="neighbour"><label class="sr" for="own-question">自己问一句</label><input class="textinput" id="own-question" name="question" maxlength="100" placeholder="也可以自己打字问"><button>发出</button></form></div></div>'+goBtn('带着他们的话看原片','finishVisit');
}
function visitScene(id,s){return id==='mosaic'?mosaic(s):interview(s)}
function askNeighbour(question){
 const s=workOf('interviews'),g=neighbours[s.guest||'man'],seen=s.talks?.[s.guest||'man']||[];
 const texts=Object.entries(g.topics).filter(([,t])=>!t[3]||seen.includes(t[3]));
 const match=texts.map(([k,t])=>[k,t[2].filter(word=>question.includes(word)).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1])[0];
 if(match){visitAction('interviews','askTopic',match[0]);return}
 s.msg=g.name+'想了想。“这事我说不准。你问我在场那一段吧。”';refresh(true);
}
function visitAction(id,act,val){
 const s=workOf(id);let m='';
 if(act==='piece'){s.tiles||=[...mosaicStart];const i=Number(val);if(s.pick===undefined||s.pick===null)s.pick=i;else{[s.tiles[s.pick],s.tiles[i]]=[s.tiles[i],s.tiles[s.pick]];s.pick=null;playClick('paper')}}
 else if(act==='description')s.describe=!s.describe;
 else if(act==='set'){const [k,v]=val.split('|');s[k]=v}
 else if(act==='guest')s.guest=val;
 else if(act==='askTopic'){const k=s.guest||'man',t=neighbours[k].topics[val];s.talks||={};const seen=s.talks[k]||=[];if(t&&(!t[3]||seen.includes(t[3]))){if(!seen.includes(val))seen.push(val);else m=neighbours[k].name+'又把刚才那句话讲了一遍。'}}
 else if(act==='finishVisit'){
  const ok=id==='mosaic'?s.tiles?.every((t,i)=>t===i)&&s.holding==='soup':s.talks?.xu?.includes('mark')&&s.talks?.liang?.includes('coat');
  if(ok){advance(id);return}m=id==='mosaic'?'还有画边没对上，或者没看清两只手。可以打开每块图的文字描述。':'我还想当面问清，小棠靠什么认出护腕，以及当初为什么让我穿姐姐的外套。';
 }
 s.msg=m;refresh(true);
}
function sideArticleExtra(id){
 const access={'lane-portrait':['portrait','看袋底夹着的铅笔便条'],'lab-wait':['print','翻过纸字的背面'],'lab-postcard':['ticket','用手摸摸旧票的背面']};
 if(!access[id]||(id==='lab-postcard'&&!workOf('practice').fareDone))return '';
 const [k,label]=access[id];return '<div class="actions"><button class="bare" data-ui="found-paper" data-key="'+k+'">'+label+'</button></div>';
}
function littlePaper(k,answer){
 const data={portrait:{title:'小鲁的铅笔便条',q:'“我认得我爸那只手。你说他在画边，是替我举着什么？”',answers:{coat:'打过圆补丁的棉袄',bag:'午饭袋',camera:'卡片机'},good:'coat',result:'小鲁把洗好的全幅照片送了回去。第二天他爸来留言：“早晓得当时也算拍我，怎么都该把头发梳一梳。”'},
 print:{title:'纸字背后的回信',q:'纸背有行铅笔字。“顾师傅，我终于会念那四个字了。”小顾把少掉的字放在哪张牌上？',answers:{wait:'立等可＿',shop:'谢绝讲＿',old:'旧照翻＿'},good:'wait',result:'顾叔在旧胶痕上把“取”贴正。那孩子在信封里还装了另一张空白的纸，说下次碰见认不得字的小孩，还可以撕。'},
 ticket:{title:'三个车票孔',q:'车票背面有一辆指甲刻的小汽车。姐姐把一把假想的钥匙放进你手心。',answers:{drive:'这回换我开',save:'把车票留给她'},good:'either',result:'她用指甲在车尾添了一道短线，算作排出的尾气。那辆车在姐妹俩的手指头中间，终于又往前动了一点。'}};
 const p=data[k];if(!p)return;
 if(answer===p.good||(p.good==='either'&&answer)){if(!caseState.secrets.includes(k))caseState.secrets.push(k);save();dialogBox(p.title,'<p>'+p.result+'</p><div class="actions"><button data-ui="close">把它夹进随手记</button></div>');return}
 dialogBox(p.title,'<p>'+p.q+'</p>'+(answer?'<p class="figure-caption">翻翻这篇帖子里提到的那个小细节。</p>':'')+'<div class="choices">'+Object.entries(p.answers).map(([v,s])=>'<button data-ui="paper-answer" data-key="'+k+'|'+v+'">'+s+'</button>').join('')+'</div>');
}
