const OBJECTS={button:['◎','蓝纽扣'],clip:['♧','长尾夹'],foil:['◇','糖纸'],empty:['·','空框'],person:['人','人影']};
const SIDES={L:'左边',C:'中间',R:'右边'};
const FLIP={L:'R',C:'C',R:'L'};
const stripNames={wall:'墙上的燕子',pickup:'提袋的女孩',soup:'端汤的人'};
const chains={
 strip:{items:stripNames,order:['wall','pickup','soup'],display:['soup','wall','pickup'],ask:'沿着墙，把三格底样依次放回片袋。',fail:'看两张边上的共同东西。墙在女孩身后，汤罐刚从她那格的另一边露头。'},
 copies:{items:{tv:'节目方片',man:'阿满',yan:'燕子',liu:'大刘'},order:['tv','man','yan','liu'],display:['yan','tv','liu','man'],ask:'谁的图存自谁？从第一份方片开始，依次连出转发顺序。',fail:'阿满亲手截过一次图。另两人说的都是从别人手里存图。'},
 voice:{items:{silver:'银机的伴音',mother:'妈妈的旧手机',booth:'顾叔的电话',studio:'节目组话筒'},order:['silver','booth','mother'],display:['studio','mother','silver','booth'],ask:'把发出那句话的东西，接到最后听到它的人手里。',fail:'节目组那天下午拍了补走。晚上的电话从照相馆打来，听筒里两次咳嗽一模一样。'},
 battery:{items:{strap:'滑下来的书包带',battery:'拔出的电池',key:'卷帘门钥匙',click:'响过两下的相机'},order:['strap','click','battery'],display:['battery','key','strap','click'],ask:'妈妈低下头，说她记得三样东西。你陪她一件一件想。',fail:'她先看见你背着书包站进白框。两声快门以后，她把手伸向电池。'}
};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function asset(file){return window.PACKED_MEDIA?.[file]??('assets/'+file)}
function photo(name,alt,cls=''){return '<img class="'+cls+'" src="'+asset('frame-'+name+'.webp')+'" alt="'+esc(alt)+'">'}
function btn(label,action,value='',options={}) {
 return '<button type="button" class="'+(options.cls||'choice')+'" data-act="p" data-do="'+esc(action)+'" data-val="'+esc(value)+'"'+(options.on===undefined?'':' aria-pressed="'+Boolean(options.on)+'"')+(options.disabled?' disabled':'')+'>'+label+'</button>';
}
function group(label,key,items,current){return '<div class="box"><h3>'+label+'</h3><div class="choices">'+Object.entries(items).map(([val,label])=>btn(esc(label),'set',key+'|'+val,{on:current===val})).join('')+'</div></div>'}
function hot(label,act,val,x,y,done){return '<button class="hot'+(done?' done':'')+'" aria-label="'+esc(label)+'" data-act="p" data-do="'+act+'" data-val="'+val+'" style="left:'+x+'%;top:'+y+'%">'+(done?'✓':'+')+'</button>'}
function goBtn(label,action='check'){return btn(label,action,'',{cls:'primary'})}
function range(label,key,value,min,max,left,right){return '<label class="range-label"><span><b>'+label+'</b><output>'+value+'</output></span><input type="range" data-slider="'+key+'" min="'+min+'" max="'+max+'" value="'+value+'"><span><small>'+left+'</small><small>'+right+'</small></span></label>'}
function desk(title,obj,side='C',aged=false){let v=OBJECTS[obj]||OBJECTS.empty;return '<div class="pane'+(aged?' aged':'')+'"><div class="pane-title">'+title+'</div><div class="tableview" role="img" aria-label="'+esc(v[1]+(obj==='empty'?'':'在'+SIDES[side]))+'">'+['L','C','R'].map(s=>'<span class="object">'+(s===side&&obj!=='empty'?v[0]:'')+'</span>').join('')+'</div><span>'+(obj==='empty'?'框内空着':v[1]+' · '+SIDES[side])+'</span></div>'}
function choicesDirect(sets,action,selected){return '<div class="choices">'+Object.entries(sets).map(([v,k])=>btn(esc(k),action,v,{on:selected?.includes(v)})).join('')+'</div>'}
function reply(text){return text?'<p class="response" role="status">'+esc(text)+'</p>':''}
function captureStage(s) {
 return '<figure class="stage" aria-label="卖家发来的试拍"><div class="backdrop">'+photo('lab','绿色柜台、夹子和门框')+'</div><div class="print-on-table">'+photo('pickup','芥黄色衣服的女孩背对镜头，左手提着一袋葱')+'</div><span class="metalclip"></span>'+
 hot('放大女孩左袖','look','cuff',42,52,s.looks?.includes('cuff'))+hot('查看照片右下的白角','look','edge',79,76,s.looks?.includes('edge'))+hot('查看玻璃上的斜线','look','tape',88,29,s.looks?.includes('tape'))+'</figure>';
}
function chainView(id,s) {
 const c=chains[id],picked=s.chain||[];
 return '<div class="box"><h3>'+c.ask+'</h3><div class="'+(id==='strip'?'grid3':'choices')+'">'+c.display.map(v=>{
 const n=picked.indexOf(v);let label=c.items[v];if(id==='strip')label=photo(v,label)+'<b>'+label+'</b>';return btn(label+(n>=0?' · '+(n+1):''),'chain',v,{cls:id==='strip'?'tile':'choice',on:n>=0});}).join('')+'</div><p class="striporder">'+(picked.map(v=>c.items[v]).join(' → ')||'尚未放入')+'</p>'+btn('撤回上一件','undo')+'</div>'+goBtn(id==='strip'?'合上片袋':id==='copies'?'追到第一张图':id==='voice'?'接通信号':'听妈妈说完');
}
function sceneContent(id,s){
 if(FRAME_VISITS[id])return visitScene(id,s);
 if(FRAME_DESKS[id])return deskScene(id,s);
 if(chains[id])return chainView(id,s);
 if(id==='photo')return captureStage(s)+'<p>我低头看了一眼。那袋葱还挂在我左手上。</p><p class="figure-caption">点照片里的细节可放大。</p>'+choicesDirect({cuff:'放大袖口',edge:'翻看白边',tape:'门框的斜线'},'look',s.looks)+goBtn('问她在哪里按的快门');
 if(id==='shelf'){
 const cams={red:['银色卡片机','黑腕绳上有两道红线','白签 · 寄存 · 尾号214'],gray:['另一台银机','腕带是一整条灰绳','橙签 · 80元 · 尾号417'],black:['柜台借用机','黑机身，底角有处磕扁','磨花的借用牌 · B机']};
 return '<div class="grid3">'+['gray','black','red'].map(k=>btn('<span class="paper-tag '+(k==='gray'?'orange':'')+'">'+(s.turned?.includes(k)?cams[k][2]:cams[k][0])+'</span><small>'+cams[k][1]+'</small>','turn',k,{cls:'tile',on:s.camera===k})).join('')+'</div><p class="figure-caption">点机器翻背签，最后拿起的一台会留在柜台。</p>'+goBtn('请小顾把这台留下');
 }
 if(id==='order')return '<div class="receipt"><h3>春和照相 · 冲印取件</h3><p>柜名写在寄存袋上，号码印在取件联右下。</p></div><form data-form="order"><label class="range-label">取件号 <input class="textinput" name="ticket" autocomplete="off" placeholder="柜名和号码" value="'+esc(s.ticket||'')+'"></label><button class="primary">查看这袋照片</button></form>';
 if(id==='cabinet')return '<div class="box"><h3>街口照片</h3><figure class="stage">'+photo(s.yearView==='old'?'wall':'pickup',s.yearView==='old'?'旧底样同一排绿柜和白燕':'今天的绿柜和取件人')+'</figure>'+choicesDirect({old:'翻到旧样纸',new:'看今天的柜门'},'compare',[s.yearView||'new'])+'</div><form data-form="cabinet"><label>这排柜子第一次收件是哪年？ <input class="textinput" name="year" inputmode="numeric" maxlength="6" placeholder="四位年份" value="'+esc(s.year||'')+'"></label><div class="actions"><button class="primary">和旧册的日期比一比</button></div></form>';
 if(id==='stamp'){let offset=s.offset??2,leaf=s.leaf??'blue';return '<div class="box"><h3>样纸边的半枚骑缝章</h3><div class="viewer-stamp"><span class="stamp-half left">四</span><span class="stamp-half right" style="transform:translateY('+offset*7+'px);color:'+(leaf==='green'?'#497055':'#526790')+';border-color:'+(leaf==='green'?'#497055':'#526790')+'">'+(leaf==='green'?'月':'号')+'</span></div>'+group('摊开哪一页','leaf',{blue:'蓝章 · 取件联',green:'绿章 · 四月旧册'},leaf)+range('把断开的横笔移到齐平','offset',offset,-3,3,'往上','往下')+'</div>'+goBtn('压住这道接缝');}
 if(id==='paper'){const run=s.last||{},records=s.trials||[];return group('相纸','surface',{gloss:'亮面',matte:'哑面',direct:'直接拍柜台'},s.surface||'gloss')+group('放一样东西','object',{button:'蓝纽扣',clip:'长尾夹',foil:'糖纸'},s.object||'button')+group('放在哪边','side',{L:'我的左手边',R:'我的右手边'},s.side||'L')+'<div class="desk-pair">'+desk('我面前的柜台',s.object||'button',s.side||'L')+desk('旧样纸的这一格',run.surface==='gloss'?run.object:'empty',FLIP[run.side]||'C',true)+'</div><div class="row">'+btn('按一次快门','trial','',{cls:'gold'})+btn('收起试片','check')+'</div>'+(records.length?'<details class="box"><summary>桌上的试片 · '+records.length+' 张</summary>'+records.slice(-8).map(t=>'<p>'+({gloss:'亮面',matte:'哑面',direct:'直拍'}[t.surface])+'，'+SIDES[t.side]+OBJECTS[t.object][1]+'。旧照'+(t.surface==='gloss'?'的'+SIDES[FLIP[t.side]]+'也出现了它。':'没有动。')+'</p>').join('')+'</details>':'');}
 if(id==='knock'){
 const seq=s.signal||[],echo=s.echo||[],sym={L:'左',C:'中',R:'右'};
 return '<div class="box"><h3>在三格玻璃上敲两下</h3><p>我这边　'+(seq.map(v=>sym[v]).join(' → ')||'还没人敲')+'</p>'+choicesDirect({L:'左格',C:'中格',R:'右格'},'knock')+'</div>'+(seq.length===2?'<div class="box"><h3>她把手移到了对面。按她看见的顺序接住。</h3><p>纸那面　'+(echo.map(v=>sym[v]).join(' → ')||'她等着我')+'</p>'+choicesDirect({L:'她的左格',C:'她的中格',R:'她的右格'},'echo')+'</div>':'')+'<div class="row">'+btn('擦掉重来','clearSignal')+goBtn('等她写一个字')+'</div>';
 }
 if(id==='loan')return '<div class="ledger"><b>16:08</b><span>借用机B　领用人 __________</span><b>16:35</b><span>窗台收机　经手人 __________</span></div>'+group('有蓝色笔拖痕的纸角贴在哪栏？','signed',{out:'领用人',returned:'交机人'},s.signed)+group('顾叔下午收回了什么？','found',{person:'林乔本人到柜台',body:'窗台上的机身'},s.found)+goBtn('把借机卡归回去');
 if(id==='angle'){const val=s.margin??0;return '<div class="box"><h3>Q32 · 六寸以外</h3><figure class="stage">'+photo('pickup','裁下的六寸照片和边缘')+'<div style="position:absolute;top:0;bottom:0;right:0;width:'+val*.38+'%;border-left:'+(val?'3px solid #f4ead5':'0')+'">'+(val?photo('reflection','窄镜里的半张脸和黑色相机'):'')+'</div>'+(val>=85?hot('放大镜里的半张脸','mirrorEdge','',85,47,s.edge):'')+'</figure>'+range('向右退裁线','margin',val,0,100,'六寸纸边','底片齿孔')+(val>=85?btn('放大镜条','mirrorEdge'):'')+'</div>'+goBtn('留下整幅扫描');}
 if(id==='author')return '<div class="art-pair"><figure>'+photo('reflection','镜条里的人把黑色卡片机举到眉骨，露出半张脸和浅色发卡')+'<figcaption>Q32 底样边缘</figcaption></figure><figure>'+photo('sisters','林乔给妹妹卷袖子，头上夹着同一只月牙夹')+'<figcaption>妈妈拍的两姐妹</figcaption></figure></div>'+group('今天拍下柜台上这张六寸相片的人','outer',{mom:'陈素兰',gu:'小顾',qiao:'林乔'},s.outer)+group('在Q32镜条里举着黑机B的人','inner',{mai:'林麦',qiao:'林乔',gu:'顾叔'},s.inner)+group('你拿什么向妈妈认人？','proof',{coat:'外套颜色',pin:'镜里的半张脸和缺尖月牙夹',date:'文件修改日期'},s.proof)+goBtn('把两张照片递给妈妈');
 if(id==='crop'){const n=s.crop??0;return '<div class="box"><figure class="stage">'+photo('walk','站前路边的女孩，全幅左边有黑白拍板和红纸告示')+'<i class="film-mask left" style="width:'+(24-n*.24)+'%"></i><i class="film-mask right" style="width:'+(12-n*.12)+'%"></i>'+(n>=85?hot('看左边场记板','film','slate',5,53,s.film?.includes('slate'))+hot('看门口红纸','film','notice',28,15,s.film?.includes('notice')):'')+'</figure>'+range('展开方片左右被裁去的部分','crop',n,0,100,'转发的方片','摄制全幅')+(n>=85?choicesDirect({slate:'看左边场记板',notice:'看门口红纸'},'film',s.film):'')+'</div>'+goBtn('把全幅发给当年的街坊');}
 if(id==='dates'){const days=s.days||[];return '<div class="box"><h3>2019年4月 · 把红纸仍在门上的日期圈出来</h3><div class="calendar">'+['一','二','三','四','五','六','日'].map(x=>'<small>'+x+'</small>').join('')+Array.from({length:30},(_,i)=>btn(String(i+1),'day',String(i+1),{cls:'day'+(days.includes(String(i+1))?' on':''),on:days.includes(String(i+1))})).join('')+'</div></div>'+group('拍摄单把时间又缩小到哪一天？','shoot',{18:'18日',20:'20日',21:'21日',22:'22日'},s.shoot)+goBtn('把影片贴回这一天');}
 if(id==='wrist'){const n=s.head??0;return '<div class="box"><h3>站前 · 补走第二条</h3><figure class="stage">'+photo('walk','回头时左袖里露出护腕')+'<div class="film-mask left" style="width:'+(n>=3?0:58-n*4)+'%"></div>'+(n>=3?hot('细看左手腕','wrist','',55,49,s.brace):'')+'</figure>'+range('逐格移到她回头时','head',n,0,5,'进树荫','回头')+(n>=3?btn('放大露出袖口的手腕','wrist'):'')+'</div>'+goBtn('对照校队的旧留言');}
 if(id==='sound'){const a=s.audioStart??2,b=s.audioEnd??3;const lines=FRAME_OLD.find(x=>x.id==='cut-audio').body;return '<div class="box"><h3>四句原声 · 文字轨</h3>'+lines.map((l,i)=>'<p style="opacity:'+(i>=a&&i<=b?1:.43)+'">'+(i+1)+'　'+esc(l)+'</p>').join('')+range('起点','audioStart',a,0,3,'第一句','第四句')+range('终点','audioEnd',b,0,3,'第一句','第四句')+'</div>'+goBtn('生成带原话的预览');}
 if(id==='edit')return '<div class="receipt"><b>20:00 · 周年节目待发</b><p>'+esc(({false:'最后目击，六年零消息',correct:'订正：站前短片拍的是家属补走',pause:'撤下预告，今晚空档'}[s.headline||'false']))+'</p></div>'+group('节目单标题','headline',{false:'沿用“最后目击”',correct:'把补拍写进标题',pause:'撤下整期'},s.headline)+((s.headline==='correct')?group('订正页的封面','cover',{face:'沿用女学生的正脸',blank:'只留裁线和拍摄日期'},s.cover):'')+goBtn('把预览回给阿彭');
 if(id==='exposure'){let n=s.frame??1;return '<div class="box"><h3>2019年橱窗 · 第 '+n+' 张</h3><div class="desk-pair">'+desk('玻璃外的白框',n<3?'person':'empty')+desk('旧照片的白框',n<3?'empty':'person','C',true)+'</div>'+choicesDirect({1:'第一张',2:'第二张',3:'第三张'},'expose',[String(n)])+'</div>'+goBtn('标出两边第一次换位的底片');}
 if(id==='bench'){let left=s.present||'button',right=s.past||'clip',n=s.n||0,swapped=n===3;return group('今天的框里放','present',{empty:'留空',button:'纽扣',clip:'长尾夹',foil:'糖纸'},left)+group('请姐姐在旧框里放','past',{empty:'留空',button:'纽扣',clip:'长尾夹',foil:'糖纸'},right)+'<div class="desk-pair">'+desk('柜台 · 今天',swapped?right:left)+desk('相纸 · 六年前',swapped?left:right,'C',true)+'</div><p>这一组快门　'+n+' / 3</p><div class="choices">'+btn('拍一张','shutter','one',{cls:'gold',disabled:n===3})+btn('连拍到第三张','shutter','all',{disabled:n===3})+btn('清出白框再试','newRun')+'</div>'+(s.benchLog?.length?'<details class="box"><summary>已拍的底片 · 可以逐张回看</summary>'+s.benchLog.slice(-5).map(x=>'<p>'+[1,2,3].map(k=>k+'　'+OBJECTS[k===3?x.right:x.left][1]+'／'+OBJECTS[k===3?x.left:x.right][1]).join('　·　')+'</p>').join('')+'</details>':'')+goBtn('告诉姐姐该站在哪里');}
 if(id==='align'){const x=s.dx??2,y=s.dy??-1;return '<div class="box"><h3>玻璃上的白框</h3><div class="alignment"><div class="target"><i></i><em></em></div><div class="overlay" style="transform:translate('+x*11+'%,'+y*14+'%) scaleX('+(s.flipped?1:-1)+')"><i></i><em></em></div></div>'+btn(s.flipped?'已翻到隔窗那面，再翻回':'翻转纸片','flip','',{on:!!s.flipped})+range('左右贴齐','dx',x,-3,3,'向左','向右')+range('上下贴齐','dy',y,-2,2,'往上','往下')+'</div>'+goBtn('贴牢这两个角');}
 if(id==='meeting')return '<div class="art-pair"><figure>'+photo('sisters','旧照片里姐姐低头替妹妹卷着袖口')+'<figcaption>她留着的那天</figcaption></figure><figure>'+photo('pickup','今天已经长大的妹妹')+'<figcaption>我出门的今天</figcaption></figure></div>'+choicesDirect({cuff:'给她看卷起来的袖口',bag:'把葱从袋子里抽出来',red:'给她看那两根红线',...(caseState.secrets.includes('sugar')?{candy:'展开口袋里那张糖纸'}:{})},'showThing',[s.shown])+goBtn('约她站到白线里');
 if(id==='timer')return group('盖在取景框前的相纸','finishPaper',{gloss:'亮面朝上',matte:'盖上哑面'},s.finishPaper)+group('快门怎么走','timer',{hand:'手按',clock:'拨到小钟，让它自拍'},s.timer)+group('我站在哪里','stand',{in:'留在白线里',out:'退到框外的脚垫'},s.stand)+'<div class="desk-pair">'+desk('柜台 · 我这边',s.stand==='in'?'person':'empty')+desk('旧照片 · 姐姐','person','C',true)+'</div>'+goBtn('把这一次拍完');
 return '';
}

const findLines={cuff:'左袖那道白线是一歪一正的两个叉。我自己缝的，第二针还扎过手。',edge:'白角翘起来，底下压着一道夹子的影子。柜子、女孩和马路，都在桌上这张相纸里。',tape:'斜线贴在照相馆的木门框上。在女孩身后那扇玻璃里，还能看见它的另一头。'};
function pushUnique(s,key,v){s[key]||=[];if(!s[key].includes(v))s[key].push(v)}
function textNorm(v){return String(v||'').normalize('NFKC').trim().replace(/[\s\-－·号]/g,'').toLowerCase()}
function handleScene(id,action,val){
 if(FRAME_VISITS[id]){visitAction(id,action,val);return}
 if(FRAME_DESKS[id]){deskAction(id,action,val);return}
 const s=workOf(id);let msg='';const okay=(x,m)=>{if(!x){s.msg=m;refresh(true);return false}return true};
 if(action==='set'){const [k,v]=val.split('|');s[k]=v;if(id==='bench'){s.n=0} }
 else if(action==='look'){pushUnique(s,'looks',val);showDetail(val==='cuff'?'pickup':'lab',val==='cuff'?'左袖和手里的袋子':val==='edge'?'小顾手机拍的柜台':'木门和斜胶带',findLines[val],val==='cuff'?[44,60]:val==='edge'?[63,78]:[89,31]);return}
 else if(action==='turn'){s.camera=val;pushUnique(s,'turned',val);playClick('paper')}
 else if(action==='compare'){s.yearView=val;pushUnique(s,'views',val)}
 else if(action==='chain'){s.chain||=[];if(s.chain.includes(val)){s.chain=s.chain.filter(k=>k!==val)}else{s.chain.push(val)}}
 else if(action==='undo'){(s.chain||[]).pop()}
 else if(action==='trial'){
   const t={surface:s.surface||'gloss',object:s.object||'button',side:s.side||'L'};s.last=t;s.trials||=[];if(!s.trials.some(x=>x.surface===t.surface&&x.object===t.object&&x.side===t.side))s.trials.push(t);
   msg=t.surface==='gloss'?'纸里'+SIDES[FLIP[t.side]]+'多了一样东西。那只手把'+OBJECTS[t.object][1]+'往你这里推了推。':t.surface==='direct'?'屏幕上只有眼前的柜台。旧相片纹丝没动。':'哑面的纸上还是那袋葱。你拿走东西，画面也没变。';playClick('shutter');
 }
 else if(action==='knock'){s.signal||=[];if(s.signal.length===2){s.signal=[];s.echo=[]}s.signal.push(val);playClick('tap')}
 else if(action==='echo'){s.echo||=[];if(s.echo.length===2)s.echo=[];s.echo.push(val);playClick('tap')}
 else if(action==='clearSignal'){s.signal=[];s.echo=[]}
 else if(action==='mirrorEdge'){s.edge=true;showDetail('reflection','镜子里的人','镜子映出半张脸。耳边别着白月牙，少了一只尖。她举的是一台黑机，底角有个小凹口。',[53,43]);return}
 else if(action==='film'){pushUnique(s,'film',val);showDetail('walk',val==='slate'?'裁掉的画边':'站前的红纸',val==='slate'?'全幅最左边露着一截黑白拍板。方片把它整个裁了出去。':'红纸贴在售票处旁的门上。选片纸背面的抄字是“临时停电”。',val==='slate'?[3,51]:[28,15]);return}
 else if(action==='day'){s.days||=[];if(s.days.includes(val))s.days=s.days.filter(k=>k!==val);else s.days.push(val)}
 else if(action==='wrist'){s.brace=true;showDetail('walk','树荫外的一格','左腕上缠着护具。贴带翘起来的一小角，校队的徐小棠说她还记得。',[55,49]);return}
 else if(action==='expose'){s.frame=Number(val);pushUnique(s,'frames',val)}
 else if(action==='shutter'){if(s.n===3)return;s.n=val==='all'?3:Math.min(3,(s.n||0)+1);playClick('shutter');if(s.n===3){const left=s.present||'button',right=s.past||'clip';(s.benchLog||=[]).push({left,right});msg='第三张吐出来。今天的框是'+OBJECTS[right][1]+'，旧照的框是'+OBJECTS[left][1]+'。'}else msg='第'+s.n+'下。柜台和旧照里的东西还在原处。'}
 else if(action==='newRun'){s.n=0;msg='白框重新对好。这一组从第一张数。'}
 else if(action==='flip'){s.flipped=!s.flipped}
 else if(action==='showThing'){s.shown=val;msg={cuff:'“你没拆那针啊？”她把脸凑近。“手都伸不进去了，衣服给我穿算了。”',bag:'“葱白都钻出来了。”她给我指了个方向。我在袋底摸到一个洞。',red:'“长的给我，短的给你。”她朝我摊开手，问我为什么还没学会打牢一点。',candy:'她在纸上画了两个车票孔，圈住第三站。“这一站我想下来。”'}[val]}
 else if(action==='check'){
   if(chains[id]){if(!okay((s.chain||[]).join()===chains[id].order.join(),chains[id].fail))return}
   else if(id==='photo'&&!okay(['cuff','edge'].every(k=>s.looks?.includes(k)),'我想先认一认左袖，再看那条白边到底是谁家的东西。'))return;
   else if(id==='shelf'&&!okay(s.camera==='red','小顾把背签举给你。“这台要留下？对一下绳子和签吧，我昨天已经挂错过。”'))return;
   else if(id==='order'&&!okay(/^向阳(?:柜)?0*42$/.test(textNorm(s.ticket)),'没查到这袋相纸。纸袋上的柜名要和小票的顺序号一起填。'))return;
   else if(id==='cabinet'&&!okay(textNorm(s.year).replace('年','')==='2022'&&s.views?.includes('old'),'燕子的开柜帖记了准确年份。还可以把照片翻回旧样纸，看看上面有没有柜门。'))return;
   else if(id==='stamp'&&!okay(s.leaf==='green'&&Number(s.offset??2)===0,'印文在接缝上断开了。看看章的颜色，再上下挪挪那一笔。'))return;
   else if(id==='paper'){
    const trials=s.trials||[];const match=trials.some(a=>a.surface==='gloss'&&trials.some(b=>b.surface==='matte'&&b.side===a.side&&b.object===a.object)&&trials.some(b=>b.surface==='gloss'&&b.side!==a.side&&b.object===a.object));
    if(!okay(match,'小顾还想分清到底是纸面还是位置。让同一件东西在同一侧试亮面和哑面，再在亮面换一边。'))return;
   }
   else if(id==='knock'&&!okay(s.signal?.length===2&&s.signal.some(x=>x!=='C')&&s.signal.map(x=>FLIP[x]).join()===s.echo?.join(),'手指隔着玻璃错开了。选两下，至少有一下在边上；她的左手在你的右边。'))return;
   else if(id==='loan'&&!okay(s.signed==='out'&&s.found==='body','纸角的拖痕在领用栏。收回那一栏记的是一件东西，交机人那里没有名字。'))return;
   else if(id==='angle'&&!okay(s.edge,'六寸外面还余一截。把右边的裁线退到底，放大镜条再留图。'))return;
   else if(id==='author'&&!okay(s.outer==='gu'&&s.inner==='qiao'&&s.proof==='pin','桌面全景能认出今天的柜台。原底右边的脸、发卡、以及她拿的机身，可以拿来认六年前的摄影者。'))return;
   else if(id==='crop'&&!okay(['slate','notice'].every(k=>s.film?.includes(k)),'方片外面还有两处东西。试着看最左边和售票窗那一侧。'))return;
   else if(id==='dates'&&!okay([...s.days||[]].sort().join()==='20,21'&&s.shoot==='21','对一下老鲁的贴纸、揭纸时间。贴着红纸的日子可能有两个，实际拍摄只占其中一天。'))return;
   else if(id==='wrist'&&!okay(s.brace&&caseState.read.includes('lane-brace'),'我想把树荫外那只手放大，再亲自去翻一眼徐小棠借护腕的留言。'))return;
   else if(id==='sound'&&!okay((s.audioStart??2)===0&&(s.audioEnd??3)===3,'听的人需要知道是谁在叫麦麦，也需要听到她走到哪里。字幕的起点和终点都还能挪。'))return;
   else if(id==='edit'){
     if(!okay(s.headline==='pause'||(s.headline==='correct'&&s.cover==='blank'),'家里没同意露脸。阿彭等你定一份能交给当事人看的安排。'))return;caseState.editorial=s.headline;
   }
   else if(id==='exposure'&&!okay(s.frame===3&&['1','2','3'].every(k=>s.frames?.includes(k)),'把三张都对着两边看一回，再标出人第一次真正换到里面的一张。'))return;
   else if(id==='bench'){const l=s.benchLog||[];if(!okay(l.some(x=>x.left!==x.right&&x.left!=='empty'&&x.right!=='empty')&&l.some(x=>x.left!==x.right&&[x.left,x.right].includes('empty')),'要知道人站不站都怎样，先试两种不同的东西互换，再做一组一边留空的试片。每组都拍到第三下。'))return}
   else if(id==='align'&&!okay(s.flipped&&Number(s.dx??2)===0&&Number(s.dy??-1)===0,'两枚孔还没套在原来的定位点上。窗内窗外要先翻面，再贴齐。'))return;
   else if(id==='meeting'&&!okay(s.shown,'她把脸贴近了些。先拿一样东西给她看吧。'))return;
   else if(id==='timer'){
     if(!okay(s.finishPaper&&s.timer&&s.stand,'把纸、拨杆和你要站的位置选好，再拍。'))return;
     if(!okay(s.finishPaper==='matte'||s.timer!=='hand'||s.stand!=='out','手按时你够不到快门。要留空，可以拨小钟自拍再退到脚垫。'))return;
     endCase(s.finishPaper==='matte'?'keep':s.stand==='in'?'across':'return');return;
   }
   advance(id);return;
 }
 s.msg=msg;refresh(true);
}
