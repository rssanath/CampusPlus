'use strict';
const {menu,slots,outlets,fresh,plan}=Campus;
const $=q=>document.querySelector(q),el=id=>document.getElementById(id);
const pop=el('pop'),LS='campusplus-7';
let s=fresh(), view=0, restaurant=0,cat=-1,veg=false,search='',liked=false,limitOnly=false,mode='',notice,walk=-1,tm,running=false;
try{const snap=JSON.parse(localStorage.getItem(LS));if(snap&&Array.isArray(snap.ready))s=snap}catch{}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(s))}catch{}};
const h=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I=(name,n=20)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const money=n=>'₹'+(n/100).toFixed(n%100?2:0), all=()=>menu.concat(s.imports), food=i=>all()[i], slot=()=>slots[s.slot];
const btn=(a,l,c='',label='')=>`<button type="button" class="${c}" data-act="${a}" ${label?'aria-label="'+h(label)+'" title="'+h(label)+'"':''}>${l}</button>`;
const kv=(l,r,c='')=>`<div class="row ${c}"><span>${l}</span><span>${r}</span></div>`;
const tag=(i,t,c='')=>`<span class="tag ${c}">${I(i,16)}${t}</span>`;
const pic=(x,c='')=>x.source?`<div class="fallback ${c}">${I('Utensils',35)}</div>`:`<img src="images/dish${x.id}.webp" alt="${h(x.name)}" class="${c}">`;
const diet=x=>x.veg==null?'':`<i title="${x.veg?'Vegetarian':'Non-vegetarian'}" class="diet ${x.veg?'':'non'}" role="img" aria-label="${x.veg?'Vegetarian':'Non-vegetarian'}"></i>`;
const clock=m=>((Math.floor(m/60)-1)%12+1)+':'+String(m%60).padStart(2,'0')+' PM';
const time=r=>clock(slot().mins-60+s.ready[r]);
const joined=()=>['paid','road','gate','done'].includes(s.status);
const batch=()=>plan(s,s.status!=='blocked');
const navnames=['Student','Restaurant','Dispatch'];
const flag=(text,type='')=>`<div class="note ${type}">${I(type==='warn'?'TriangleAlert':type==='ok'?'CircleCheck':'Info',18)}<div>${text}</div></div>`;
function say(msg){clearTimeout(notice);el('toast').textContent=msg;el('toast').classList.add('show');notice=setTimeout(()=>el('toast').classList.remove('show'),3500)}
function topbar(){
 el('top').innerHTML=`<div class="wrap nav">
 <div class="line brandbox"><button data-act="view:0" class="brand"><img src="mark.svg" alt="">Campus<span>+</span></button><b class="divide"></b>
 ${btn('campus',I('MapPin',18)+'NHCE'+I('ChevronDown',15),'place','Campus and student verification')}</div>
 <nav>${navnames.map((n,i)=>btn('view:'+i,I(['GraduationCap','Store','Route'][i],19)+n,i===view?'on':'')).join('')}</nav>
 <div class="actions">${btn('demo',I('CirclePlay',18)+'<span>Demo</span>'+I('ChevronDown',14),'demo','Demo controls and walkthrough')}${btn('campus','SR','avatar','Student profile')}</div></div>`
}
function hero(){return `<section class="hero"><div class="art"></div><div class="slogan">
 <div class="live"><i></i> ${slot().label} batch open</div>
 <h1>Different meals.<br>One campus drop.</h1>
 <div class="facts"><span>${I('UsersRound',18)}${plan(s,false).population} joined</span><i></i><span>${I('Clock3',17)}Closes at ${slot().cutoff}</span></div></div></section>`}
function filters(){return `<div class="filters">
 <div class="chips">${['All dishes',...outlets].map((v,i)=>btn('cat:'+(i-1),v,cat===i-1?'active':'')).join('')}</div>
 ${btn('veg','<span class="switch '+(veg?'checked':'')+'"></span>Veg only','veg '+(veg?'green':''))}
 </div>`}
function qty(x,small=false){
 if(!s.cart[x.id]&&plan(s).available[x.r]<=0)return '<button class="add full" disabled>Full</button>';
 return s.cart[x.id]?`<div class="qty ${small?'small':''}">${btn('minus:'+x.id,I('Minus',14),'','Remove one '+x.name)}<strong>${s.cart[x.id]}</strong>${btn('plus:'+x.id,I('Plus',14),'','Add one '+x.name)}</div>`:btn('plus:'+x.id,'Add '+I('Plus',16),'add','Add '+x.name)}
function cards(){
 const items=all().filter(x=>(cat<0||x.r===cat)&&(!veg||x.veg===true)&&(!liked||s.favs.includes(x.id))&&(!limitOnly||x.price<=8000)&&[x.name,x.source||outlets[x.r],x.desc].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
 const left=plan(s).available[cat];
 const capacity=cat<0?'':'<div class="snapshot">'+outlets[cat]+' · '+(left>0?left+' more meal'+(left===1?'':'s')+' available':'This kitchen is full')+' for '+slot().time+'.</div>';
 return capacity+(s.imports.length&&items.some(x=>x.source)?'<div class="snapshot">Menu snapshot · Simulated pricing and fulfilment via '+outlets[s.imports[0].r]+'.</div>':'')+(liked||limitOnly?`<div class="options">${liked?btn('liked','Saved '+I('X',14),'mini'):''}${limitOnly?btn('cheap','Up to ₹80 '+I('X',14),'mini'):''}</div>`:'')+(items.length?`<div class="grid">${items.map(x=>`<article class="dish">
 <button class="photo" data-act="dish:${x.id}" aria-label="View ${h(x.name)}">${pic(x)}</button>
 ${btn('like:'+x.id,I('Heart',18),'heart '+(s.favs.includes(x.id)?'filled':''),s.favs.includes(x.id)?'Unsave '+x.name:'Save '+x.name)}
 <div class="dishbody"><div class="dishmeta"><span>${h(x.source||outlets[x.r])}</span>${x.rating?`<b>${I('Star',13)}${x.rating}</b>`:'<b>Import</b>'}</div>
 <button class="dishname" data-act="dish:${x.id}">${diet(x)}${h(x.name)}</button>
 <div class="row price"><strong>${money(x.price)}</strong>${qty(x)}</div></div></article>`).join('')}</div>`:`<div class="empty">${I('Search',32)}<h3>${liked?'No saved dishes here':'No dishes found'}</h3>Try another restaurant or clear your filters.${btn('clear','Show all dishes','secondary')}</div>`)
}
function home(){return `<div class="columns"><div>${hero()}<section class="menu"><div class="row menubar">
 <h2>Campus menu</h2><div class="line tools"><label class="search">${I('Search',18)}<input type="search" id="query" placeholder="Search dishes" aria-label="Search by dish or restaurant" value="${h(search)}"></label>${btn('filters',I('SlidersHorizontal',18),'square '+(liked||limitOnly?'chosen':''),'Menu filters')}</div></div>
 ${filters()}<div id="dishes">${cards()}</div></section></div><aside id="cart">${cart()}</aside></div>`}
function itemLine(x,edit){return `<div class="item">${pic(x,'thumb')}<div class="grow"><b>${h(x.name)}</b><small>${h(x.source||outlets[x.r])}</small>${edit?qty(x,true):`<small>Qty ${x.q}</small>`}</div><b>${money(x.price*x.q)}</b></div>`}
function locationBlock(edit){return `<div class="pickup"><div class="stamp">${I('MapPin',21)}</div><div class="grow"><b>NHCE Main Gate</b><small>Today, ${slot().time}</small></div>${edit?btn('slots','Change','link'):''}</div>`}
function budget(p){return `<div class="budget ${p.over?'over':''}"><div class="row"><button data-act="lock" class="lock" aria-pressed="${s.locked}">${I(s.locked?'LockKeyhole':'LockKeyholeOpen',17)}Price lock</button>
 <div class="line">${s.locked?btn('editcap','₹'+s.cap,'cap'):''}${btn('lock','<span class="switch '+(s.locked?'checked':'')+'"></span>','',s.locked?'Disable price lock':'Enable price lock')}</div></div>
 ${s.locked?`<input data-limit type="range" aria-label="Maximum spend in rupees" min="50" max="${Math.max(250,s.cap,Math.ceil(p.total/1000)*10)}" value="${s.cap}" step="1" style="--pct:${100*(s.cap-50)/(Math.max(250,s.cap,Math.ceil(p.total/1000)*10)-50)}%"><small data-capline>${capText(p)}</small>`:'<small>No price limit. Review the final total before paying.</small>'}</div>`}
function capText(p){return p.over?`${money(p.total-s.cap*100)} over budget. Won’t confirm at this price.`:`Only confirm if your total is ₹${s.cap} or less.`}
function bill(p,editable=false){return `<div class="bill">
 ${kv('Item total',money(p.food))}${p.discount?kv('Restaurant offer','−'+money(p.discount),'green'):''}
 ${kv('Taxes & packaging',money(p.fees))}
 ${kv(btn('math','Shared delivery '+I('Info',15),'under'),`${p.saving>0?'<s>'+money(p.solo)+'</s> ':''}<b>${money(p.delivery)}</b>`,'delivery')}
 ${kv(editable?'Estimated total':'Total',money(p.total),'total')}</div>`}
function cart(){const p=plan(s);return `<section class="panel cartpanel"><div class="row"><h2 class="line">${I('ShoppingBag',23)}Your order</h2>${p.units?btn('empty','Clear','mutedlink'):''}</div>
 ${locationBlock(true)}
 ${p.units?`<div class="items">${p.lines.map(x=>itemLine(x,true)).join('')}</div>
 ${budget(p)}${bill(p,true)}
 ${btn('review','Review batch '+I('ReceiptText',19),'primary wide')}
 <div class="secure">${I('ShieldCheck',16)} Demo checkout · No real charges</div>`:`<div class="empty">${I('ShoppingBasket',42)}<h3>What’s for ${slot().label.toLowerCase()}?</h3>Choose a dish to see your delivery share.${btn('restore','Try the ₹79 example','secondary')}</div>`}</section>
 ${p.units?`<button class="panel insight" data-act="math"><span class="greenIcon">${I('Route',23)}</span><span class="grow"><b>${!p.reason&&p.routes[0].mine?'Two stops, one trip':'Your delivery route'}</b><small>${p.saving>0?'You save '+money(p.saving)+' with shared pickup':'See how we split the cost'}</small></span>${I('ChevronDown',18)}</button>`:''}`}
function mob(){const p=plan(s);el('mobile').innerHTML=view===0&&s.status==='open'&&p.units?btn('basket',`<span>${p.units} item${p.units>1?'s':''} · ${money(p.total)}</span><span>View order ${I('ShoppingBag',19)}</span>`,'primary wide') :''}
function modal(title,body,type='',cls=''){
 mode=type;pop.className=cls;pop.innerHTML=`<div class="row modalhead"><h2 id="title">${title}</h2>${btn('close',I('X',21),'close','Close dialog')}</div>${body}`;
 if(!pop.open)pop.showModal();pop.scrollTop=0;
}
function hide(){mode='';pop.close()}
function math(){
 let p=plan(s);
 modal('Your delivery share',`<p>Each participating student pays one equal share per route they use. Separate dishes on the same route travel together.</p>
 ${p.routes.filter(x=>x.mine).map(x=>`<div class="block"><b>${x.ids.map(i=>outlets[i]).join(' + ')}</b>
 ${kv(money(x.cost)+' ÷ '+x.n+' students',money(x.share),'mathrow')}</div>`).join('')}
 ${p.reason?flag(p.reason+'. The shops need separate trips.','warn'):p.saving>0?flag('The combined pickup saves you '+money(p.saving)+' versus sending separate riders to each shop.','ok'):''}
 <p class="fine">Demo costs. Remainder paise go to the earliest orders. We add ₹5 per dish for taxes and packaging.</p>
 ${btn('back','Got it','primary wide')}`,'math')
}
function review(){
 if(!s.verified)return campus();
 const p=plan(s);
 modal('Review your batch',`<div class="caption">NHCE Main Gate · ${slot().time} pickup</div>
 ${p.lines.map(x=>itemLine(x,false)).join('')}${bill(p)}
 ${flag(s.locked?'Price lock is set to <b>₹'+s.cap+'</b>. We’ll check the final total at '+slot().cutoff+'. If it’s higher, you won’t be charged.':'You’ll review the final price before making a demo payment.',p.over?'warn':'ok')}
 <div class="row scenario"><div><b>Simulate a kitchen delay</b><small>Set Roll Republic to 45 minutes.</small></div>${btn('late','<span class="switch '+(s.ready[1]===45?'checked':'')+'"></span>','','Toggle kitchen delay')}</div>
 ${btn('cutoff','Join batch & run cutoff','primary wide')}<div class="secure">${I('Clock3',16)}Fast-forward to ${slot().cutoff} in this demo</div>`,'review')
}
function campus(){
 modal('Campus profile',`<div class="profile"><div class="avatar">SR</div><h3>Shiv R.</h3>${tag(s.verified?'BadgeCheck':'School',s.verified?'Verified student':'Verification pending')}</div><p><b>New Horizon College of Engineering</b><br>Bellandur, Bengaluru</p>
 ${locationBlock(false)}<p class="fine">This prototype starts with a sample student profile. Verification is simulated and requires no personal information.</p>${s.status==='open'?btn('verify',s.verified?'Reset demo verification':'Verify sample student ID','secondary wide'):''}`,'campus')
}
function showSlots(){modal('Choose a pickup time',`<p>All batches arrive at NHCE Main Gate today.</p>
 ${slots.map((t,i)=>btn('slot:'+i,`${I('Clock3')}<span class="grow"><b>${t.label} · ${t.time}</b><small>Closes ${t.cutoff} · ${t.counts.reduce((a,b)=>a+b)} joined</small></span>${i===s.slot?I('CircleCheck'):''}`,'selectrow '+(i===s.slot?'selected':''))).join('')}`,'slots')}


// Restaurant and dispatch share the same batch as the student.
function lead(title,copy){return `<div class="lead"><div><h1>${title}</h1><p>${copy}</p></div>${tag('Clock3',slot().label+' · '+slot().time,'orange')}</div>`}
function packing(r){
 const p=batch(),options=menu.filter(x=>x.r===r);
 const rows=Array.from({length:p.counts[r]},(_,i)=>({id:'C'+(100*(r+1)+i+1),wave:clock(slot().mins+(i%2+1)*5),d:options[i%options.length].name,qty:1}));
 const mine=p.lines.filter(x=>x.r===r);
 if(mine.length)rows.unshift({id:s.code||'Shiv',wave:slot().time,d:mine.map(x=>x.q+' × '+h(x.name)).join(', '),mine:true});
 return rows
}
function restaurantPage(){
 const r=restaurant,p=batch(),rows=packing(r);
 const locked=s.status!=='open';
 const complete=s.packed.includes(r);
 return lead('Restaurant console','Prepare mixed orders for one campus pickup.')+`
 <div class="tabs">${outlets.map((o,i)=>btn('res:'+i,I('Store',17)+o+' ('+p.tickets[i]+')',i===r?'active':'')).join('')}</div>
 <div class="columns"><section class="panel roomy"><div class="row heading"><h2>${outlets[r]}</h2>${tag(complete?'PackageCheck':'CookingPot',complete?'Packed':joined()?'Preparing':locked?'Cutoff reached':'Preview')}</div>
 <div class="stats">${stat('Orders',p.tickets[r])}${stat('Meals',p.parcels[r])}${stat('Ready by',time(r))}</div>
 <div class="row heading"><h3>Packing list</h3><small>${joined()?'Gate pickup times':'Proposed pickup times'}</small></div>
 ${rows.map(x=>`<div class="packing ${x.mine?'mine':''}"><b>${x.id}</b><span>${x.mine?'':'1 × '}${x.d}</span><small>${x.wave}</small>${I(complete?'PackageCheck':'Package',18)}</div>`).join('')}
 ${joined()&&!complete?btn('pack:'+r,'Mark '+outlets[r]+' packed','primary wide space'):''}</section>
 <aside><section class="panel roomy"><h2>Kitchen settings</h2>
 ${locked?`<p>Preparation times and offers are locked after cutoff.</p>${kv('Prep time',s.ready[r]+' min','setting')}${kv('Offer per meal','₹'+s.offers[r],'setting')}`:
 `<p>Changes update this simulation for all three views.</p><h4>Ready for pickup</h4>
 <div class="tabs compact">${[20,25,45].map(m=>btn('ready:'+m,clock(slot().mins-60+m),s.ready[r]===m?'active':'')).join('')}</div>
 <h4>Kitchen capacity · ${slot().time}</h4>
 <div class="tabs compact">${[0,2,6].map(n=>{const max=p.counts[r]+n;return btn('kmax:'+max,max+' meals',s.limits[s.slot][r]===max?'active':'')}).join('')}</div>
 <p class="fine">${p.parcels[r]} of ${s.limits[s.slot][r]} meals reserved, including carts.</p>
 <h4>Discount on 4+ orders</h4><div class="tabs compact">${[0,2,5].map(m=>btn('offer:'+m,m?'₹'+m+' off':'None',s.offers[r]===m?'active':'')).join('')}</div><p class="fine">Applied to each dish from this shop, even when students choose different meals.</p>`}
 ${flag(s.status==='blocked'?'Shiv’s order was excluded. Counts and delivery shares have been recalculated.':p.reason&&r!==2?'Separate trip. '+p.reason+'.':r===2?'This café takes a different road to the gate.':'Pickup fits the shared route.',p.reason&&r!==2?'warn':'ok')}
 ${btn('view:2','Check dispatch','secondary wide space')}</section></aside></div>`
}
function stat(k,v){return `<div><small>${k}</small><strong>${v}</strong></div>`}
function mapPanel(p){
 const orange='#f4510b',blue='#5870ba',teal='#008a6b';
 const lines=[[p.reason?'M122 99 H302 Q316 99 316 113 V177 H500 Q515 177 515 191 V230 H596':'M122 99 H213 V280 H325 H415 Q430 280 430 265 V230 H596',orange],
 ['M560 70 V134 L596 170 V230',teal]];
 if(p.reason)lines.push(['M325 280 H415 Q430 280 430 265 V230 H596',blue]);
 return `<div class="map"><svg viewBox="0 0 720 365" role="img" aria-label="Illustrative pickup routes to NHCE">
 <defs><pattern id="city" width="122" height="99" patternUnits="userSpaceOnUse"><rect width="122" height="99" fill="#fcfbf7"/><rect x="4" y="4" width="114" height="91" rx="7" fill="#eae9e2"/><path d="M55 0v100M55 46h68" stroke="#fafaf6" stroke-width="4"/></pattern></defs>
 <rect width="720" height="365" fill="url(#city)"/><g fill="#d7eacf"><rect x="374" y="7" rx="20" width="98" height="87"/><rect x="10" y="210" rx="24" width="102" height="82"/><rect x="499" y="303" width="96" height="59" rx="16"/></g>
 <path d="M-10 345L470 20L520 -5 M-5 10L375 205L730 335" stroke="white" stroke-width="18" fill="none"/>
 ${lines.map(([d,c])=>`<path d="${d}" stroke="white" fill="none" stroke-width="11" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>${s.status==='road'?`<circle r="8" fill="${c}" stroke="white" stroke-width="3"><animateMotion dur="6s" repeatCount="indefinite" path="${d}"/></circle>`:''}`).join('')}
 ${[[122,99,'Biryani House',orange],[325,280,'Roll Republic',p.reason?blue:orange],[560,70,'Campus Café',teal],[596,230,'NHCE Gate','#22242c']].map(([x,y,t,c])=>`<g transform="translate(${x} ${y})"><circle r="11" fill="${c}" stroke="white" stroke-width="4"/><rect x="-81" y="-56" width="162" height="36" rx="12" fill="${c==='#22242c'?c:'white'}"/><text text-anchor="middle" y="-32" font-size="19" font-weight="bold" fill="${c==='#22242c'?'white':'#25252c'}">${t}</text></g>`).join('')}</svg>
 <small>Illustrative routes</small></div>`
}
function dispatch(){
 const p=batch(),saved=p.baseline-p.cost,late=s.ready[1]===45;
 return lead('Batch dispatch','NHCE Main Gate · '+(s.status==='open'?'Projected routes':s.status==='blocked'?'Recalculated without Shiv':s.status==='done'?'Completed':s.status==='road'?'In transit':s.status==='gate'?'Delivered':'Route plan'))+
 `<div class="columns"><section class="panel roomy"><div class="row"><h2>Pickup routes</h2>${tag('UsersRound',p.population+' students')}</div><div class="stats">${stat('Separate trips',money(p.baseline))}${stat('Planned cost',money(p.cost))}${stat('Transport saved',money(saved))}</div>
 ${mapPanel(p)}
 ${p.routes.map(x=>`<div class="routeRow"><div class="routeIcon" style="background:${x.ids.length>1||x.ids[0]===0?'#fff1e8;color:#db4b00':x.ids[0]===2?'#e0f7ee;color:#008a6b':'#e8eeff;color:#5870ba'}">${I('Truck')}</div><div class="grow"><b>${x.ids.map(i=>outlets[i]).join(' + ')}</b><small>${x.n} students · ${x.items} meals · ${x.trips} trip${x.trips===1?'':'s'}</small></div><div class="end"><b>${money(x.cost)}</b><small>≈ ${money(x.share)} each</small></div></div>`).join('')}
 </section>
 <aside><section class="panel roomy"><h2>Route conditions</h2>
 <p>Combine nearby pickups when both kitchens are ready within 10 minutes of each other, the load fits and neither group pays extra.</p>
 ${s.status==='open'?`<div class="row scenario"><div><b>Delay Roll Republic</b><small>Ready at ${time(1)}</small></div>${btn('late','<span class="switch '+(late?'checked':'')+'"></span>','','Delay Roll Republic')}</div>
 <h4>Meals per vehicle</h4><div class="tabs compact">${[8,12,16].map(i=>btn('capacity:'+i,i+' meals',i===s.capacity?'active':'')).join('')}</div>`:kv('Vehicle capacity',s.capacity+' meals','setting')}
 ${flag(p.reason? p.reason+'. Send separate riders.':'Biryani House and Roll Republic can share a rider. Campus Café travels separately.',p.reason?'warn':'ok')}
 ${s.status==='blocked'?flag('Price lock held. No charge to Shiv.','warn'):p.units?kv('Shiv’s total',money(p.total),'total'):''}
 ${s.status==='paid'?btn('ship',s.packed.length===3?'Dispatch riders':'Pack remaining & dispatch','primary wide space'):s.status==='road'?btn('arrive','Mark delivered to gate','primary wide space'):btn('view:0',s.status==='gate'?'Open pickup pass':'Student view','primary wide space')}
 </section></aside></div>`
}
function QR(code){
 const q=new QRCode(2,0);q.addData('NHCE-'+code);q.make();let d='';
 for(let i=0;i<25;i++)for(let j=0;j<25;j++)if(q.isDark(i,j))d+=`M${j} ${i}h1v1h-1z`;
 return `<svg class="qr" viewBox="-4 -4 33 33" role="img" aria-label="Pickup QR code NHCE ${code}" shape-rendering="crispEdges"><rect x="-4" y="-4" width="33" height="33" fill="white"/><path d="${d}"/></svg>`
}
function tracking(){
 const p=plan(s),step=['pay','paid','road','gate','done'].indexOf(s.status),stop=step<0;
 let title=stop?'Price lock protected you':['Your batch is ready to confirm','The kitchens are preparing your food','Your order is on the way','Your food is at the gate',slot().label+' collected'][step];
 let detail=stop?`The total reached ${money(p.total)}, above your ₹${s.cap} limit. We removed your order and recalculated everyone else’s share.`:[
 'The order window has closed. Check your final share before paying.',
 'Each restaurant will label your bag with your pickup number.',
 'Follow the demo riders to NHCE Main Gate.',
 'Show this pass at the campus pickup counter.',
 'This pickup pass has been used. Your order is complete.'][step];
 let button=stop?btn('edit','Edit budget or meal','primary wide'): [
 btn('pay','Simulate payment · '+money(p.total),'primary wide'),
 btn('ship','Simulate packing & dispatch','primary wide'),
 btn('arrive','Simulate arrival at gate','primary wide'),
 btn('scan',I('ScanLine')+' Verify pickup','primary wide'),
 btn('new','Start another order','primary wide')][step];
 return lead(title,detail)+`<div class="columns"><section class="panel roomy journey">
 ${stop?`<div class="result">${I('ShieldCheck',54)}<h2>₹0 charged</h2>${kv('Your limit','₹'+s.cap)}${kv('Price at cutoff',money(p.total))}${flag(p.reason?p.reason+'. Separate trips changed the delivery share.':'The total exceeds your cap. You can change your order and try again.','warn')}</div>`:step===3?`<div class="result pass">${tag('MapPin','NHCE Main Gate')}${QR(s.code)}<h2>NHCE-${s.code}</h2><p>Pick up between ${slot().time} and ${clock(slot().mins+5)}<br>Counter ${p.routes.filter(a=>a.mine).map(a=>p.routes.indexOf(a)+1).join(' & ')}</p></div>`:step===4?`<div class="result">${I('CircleCheck',64)}<h2>Enjoy your meal, Shiv!</h2><p>Order NHCE-${s.code} · Collected</p>${flag('Your delivery share was '+money(p.delivery)+'. '+(p.saving>0?'You saved '+money(p.saving)+' compared with separate restaurant trips.':''),'ok')}</div>`:`<div class="row"><h2>${step===0?'Final route':'Pickup at '+slot().time}</h2>${tag('UsersRound',p.population+' students')}</div>${mapPanel(p)}
 ${step===0?flag((s.locked?'Within your ₹'+s.cap+' limit. ':'')+(p.saving>0?'Sharing the route saves you '+money(p.saving)+'.':'Delivery is split within each route.'),'ok'):`<div class="timeline">${['Confirmed','Preparing','On the way','At the gate'].map((x,i)=>`<div class="${i<=step?'finished':''}">${I(i<=step?'CircleCheck':'CircleDot',19)}${x}</div>`).join('')}</div>`}`}
 ${button}
 ${step===0||stop?btn('edit','Back to menu','textbtn wide'):step===1?btn('view:1','View packing list','textbtn wide'):step===2?btn('view:2','View dispatch','textbtn wide'):''}
 </section><aside><section class="panel cartpanel"><div class="row"><h2>${stop?'Declined order':'Your order'}</h2>${joined()?tag('Check','Paid'):''}</div>${locationBlock(false)}${p.lines.map(x=>itemLine(x,false)).join('')}${bill(p)}<div class="secure">${I('ShieldCheck',17)} Demo only · No money moved</div></section></aside></div>`
}
function draw(scroll=false){
 save();topbar();el('page').innerHTML=(view===0?s.status==='open'?home():tracking():view===1?restaurantPage():dispatch())+
 `<footer><span>Swiggy Campus+ · Student concept</span>${btn('demo','Simulated data · Demo controls','mutedlink')}</footer>`;
 mob();if(scroll)window.scrollTo(0,0)
}


function demo(){
 modal('Demo controls',`<p>Switch roles in the header to follow the same orders. This is a one-device simulation with sample menus, student profiles and costs.</p>
 ${btn('tour',I('PlayCircle')+'Play guided demo','primary wide')}
 <p class="fine">The walkthrough resets the current batch. Pause, skip or replay each scene.</p>
 ${btn('restore',I('RotateCcw')+'Reset to ₹79 example','selectrow')}
 ${btn('delaycase',I('ClockAlert')+'Try the ₹82 delay case','selectrow')}
 ${btn('import',I('FileJson')+'Import Swiggy MCP menu','selectrow')}
 <p class="fine">No real orders, verification, rider tracking or payments. No campus partnership is implied.</p>`,'demo')
}
function importBox(){
 modal('Import menu snapshot',`<p>Paste a <b>get_restaurant_menu</b> structured result. Add its dishes to a sample kitchen route for testing. Only paste menu data without account details.</p>
 <label>Simulated kitchen route<select id="dest">${outlets.map((r,i)=>`<option value="${i}">${r}</option>`).join('')}</select></label>
 <label>Input price unit<select id="scale"><option value="100">Rupees (65 = ₹65)</option><option value="1">Paise (6500 = ₹65)</option></select></label>
 <textarea id="json" rows="5" placeholder="Paste menu JSON" aria-label="Menu JSON"></textarea><p id="error" class="error"></p>
 ${btn('read','Add dishes to menu','primary wide')}
 <p class="fine">Resets the demo cart. Data stays in this browser. Use reset to clear the import.</p>`,'import')
}
function reset(){s=fresh();view=restaurant=0;cat=-1;search='';liked=limitOnly=veg=false}
function resetFilters(){cat=-1;liked=limitOnly=veg=false;search=''}
function updateBasket(){
 const q=el('query');if(q){el('dishes').innerHTML=cards();el('cart').innerHTML=cart();mob()}
 if(pop.open&&mode==='basket')basket();
 save()
}
function basket(){modal('Your order',cart(),'basket','basket')}
function editPrice(){modal('Set your price lock',`<p>Your maximum includes food, taxes, packaging and delivery.</p><label>Maximum in rupees<input id="amount" type="number" min="50" max="20000" step="1" value="${s.cap}"></label><p id="error" class="error"></p>${btn('amount','Set limit','primary wide')}`,'amount')}
function scan(){
 modal('Pickup counter',`<p>Simulate a scan or enter the four digits printed below the student’s QR code.</p>
 <label>Pickup number<input id="check" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="4 digits"></label>
 <p id="error" class="error"></p>
 ${btn('confirm','Check code & hand over','primary wide')}${btn('fake',I('ScanQrCode')+'Simulate QR scan','secondary wide space')}`,'scan')
}
function pay(){s.status='paid';s.code=String(1000+Math.floor(Math.random()*9000))}
function resizeCart(id,delta){
 if(s.status!=='open')return;
 if(delta>0&&plan(s).available[food(id).r]<=0){if(mode==='dish')hide();return say('Kitchen full. Try a different pickup time.')}
 if(delta>0&&plan(s).units>=6){if(mode==='dish')hide();return say('Up to six meals in a student order.')}
 s.cart[id]=(s.cart[id]||0)+delta;if(s.cart[id]<=0)delete s.cart[id];
 if(mode==='dish'){hide();say('Added to your order')}
 updateBasket()
}
function emit(a,v){
 const i=Number(v);
 switch(a){
 case 'view':view=i;break;
 case 'close':hide();return;
 case 'back':hide();if(innerWidth<901&&s.status==='open')basket();return;
 case 'basket':return basket();
 case 'demo':return demo();
 case 'tour':walk=0;running=true;scene();return;
 case 'pause':running=!running;controls();return;
 case 'prev':walk=Math.max(0,walk-1);scene();return;
 case 'next':if(walk===scenes.length-1){walk=0}else walk++;scene();return;
 case 'exit':walk=-1;running=false;controls();return;
 case 'import':return importBox();
 case 'read':
  try{const input=JSON.parse(el('json').value);
   const data=Campus.importMenu(input,Number(el('dest').value),Number(el('scale').value),menu.length);
   reset();s.cart={};s.imports=data;cat=data[0].r;search=data[0].source;say('Added '+data.length+' dishes to '+outlets[cat]);
  }catch(e){el('error').textContent=e instanceof SyntaxError?'Paste valid JSON from a menu result.':e.message;return}
  break;
 case 'campus':return campus();
 case 'verify':s.verified=!s.verified;say(s.verified?'Sample profile verified':'Verification reset');break;
 case 'slots':return showSlots();
 case 'slot':if(plan({...s,slot:i}).available.some(n=>n<0)){hide();say('This batch is full for your order. Choose another slot.');return} s.slot=i;say('Pickup changed to '+slot().time);break;
 case 'cat':cat=i;draw();return;
 case 'clear': resetFilters();draw();return;
 case 'veg':veg=!veg;draw();return;
 case 'liked':liked=!liked;hide();draw();return;
 case 'cheap':limitOnly=!limitOnly;hide();draw();return;
 case 'filters':return modal('Menu filters',`${btn('liked',I('Heart')+'Saved dishes'+ (liked?' ✓':''),'selectrow '+(liked?'selected':''))}${btn('cheap',I('Wallet')+'Dish price up to ₹80'+(limitOnly?' ✓':''),'selectrow '+(limitOnly?'selected':''))}${btn('clearall','Clear filters','secondary wide space')}`,'filters');
 case 'clearall':resetFilters();hide();draw();return;
 case 'like':s.favs=s.favs.includes(i)?s.favs.filter(j=>j!==i):s.favs.concat(i);say(s.favs.includes(i)?'Saved to your favourites':'Removed from favourites');updateBasket();return;
 case 'dish':{const x=food(i);return modal(h(x.name),`${pic(x,'large')}<div class="line">${diet(x)}${h(x.source||outlets[x.r])}${x.rating?tag('Star',x.rating):''}</div><p>${h(x.desc)}</p>${plan(s).available[x.r]<=0?flag('Full for this slot. Change the pickup time to try another batch.','warn'):btn('plus:'+i,'Add to order · '+money(x.price),'primary wide')}<p class="fine">Delivery, packaging and tax calculated in your order.</p>`,'dish')}
 case 'plus':return resizeCart(i,1);
 case 'minus':return resizeCart(i,-1);
 case 'empty':s.cart={};updateBasket();return;
 case 'lock':s.locked=!s.locked;updateBasket();return;
 case 'editcap':return editPrice();
 case 'amount':{
 const cap=Number(el('amount').value);if(!Number.isInteger(cap)||cap<50||cap>20000){el('error').textContent='Use a whole number from ₹50 to ₹20,000.';return}
 s.cap=cap;s.locked=true;hide();updateBasket();if(innerWidth<901)basket();return}
 case 'review':return review();
 case 'math':return math();
 case 'late':s.ready[1]=s.ready[1]===45?25:45;draw();if(mode==='review')review();return;
 case 'cutoff':Campus.close(s);break;
 case 'pay':if(s.status!=='pay'||plan(s).over)return;pay();break;
 case 'edit':s.status='open';break;
 case 'res':restaurant=i;draw();return;
 case 'ready':s.ready[restaurant]=i;draw();return;
 case 'offer':s.offers[restaurant]=i;draw();return;
 case 'kmax':if(i<plan(s).parcels[restaurant])return say('Remove meals from the student cart before reducing capacity.');s.limits[s.slot][restaurant]=i;draw();return;
 case 'capacity':s.capacity=i;draw();return;
 case 'pack':if(!s.packed.includes(i))s.packed.push(i);say(outlets[i]+' is ready');draw();return;
 case 'ship':if(s.status!=='paid')return;s.packed=[0,1,2];s.status='road';break;
 case 'arrive':if(s.status!=='road')return;s.status='gate';view=0;break;
 case 'scan':if(s.status==='gate')return scan();return;
 case 'confirm':case 'fake':
  if(s.status!=='gate')return;
  if(a==='confirm'&&el('check').value!==s.code){el('error').textContent='Code does not match. Check the student pass.';return}
  s.status='done';break;
 case 'new':{const fav=s.favs.filter(i=>i<menu.length);reset();s.cart={};s.favs=fav;break}
 case 'restore':reset();break;
 case 'delaycase':reset();s.ready[1]=45;hide();draw(true);review();return;
 default:return;
 }
 hide();draw(true);
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('[data-act]');if(!b)return;
 if(walk>=0&&!el('tour').contains(b)){walk=-1;running=false;controls()}
 emit(...b.dataset.act.split(':'))
});
pop.addEventListener('close',()=>{if(!pop.open)mode=''});
pop.addEventListener('click',e=>{if(e.target===pop){const r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()}});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='query'){search=t.value;el('dishes').innerHTML=cards()}
 if(t.hasAttribute('data-limit')){
 s.cap=Number(t.value);t.style.setProperty('--pct',100*(s.cap-50)/(Number(t.max)-50)+'%');
 const p=plan(s);document.querySelectorAll('.cap').forEach(b=>b.textContent='₹'+s.cap);
 document.querySelectorAll('[data-capline]').forEach(b=>b.textContent=capText(p));
 document.querySelectorAll('.budget').forEach(b=>b.classList.toggle('over',p.over));
 document.querySelectorAll('[data-limit]').forEach(b=>{if(b!==t)b.value=t.value;b.style.setProperty('--pct',t.style.getPropertyValue('--pct'))});save();
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&mode==='scan')emit('confirm');
 if(e.key==='Enter'&&mode==='amount')emit('amount');
 if(e.key==='Escape'&&walk>=0){walk=-1;controls()}
});
const scenes=[
 ['Students choose independently','Shiv picks a biryani. Other students choose rolls and café meals for the same 1 PM pickup.',0,'open'],
 ['One campus, separate menus','Six students chose Roll Republic. Shiv’s order brings Biryani House to four. Each kitchen packs separately.',1,'open'],
 ['Two nearby kitchens can share','The two trips cost ₹108 separately. A combined trip costs ₹90 for ten students. The café travels separately.',2,'open'],
 ['What if a kitchen runs late?','A late pickup at Roll Republic forces two trips. Shiv’s delivery share rises from ₹9 to ₹12.',2,'open',true],
 ['An ₹80 spending limit','At ₹82 the order drops out without a charge. The other students’ prices are recalculated.',0,'blocked',true],
 ['Replay with both kitchens on time','The same ₹70 meal including taxes and packaging now comes to ₹79. Shiv can pay his own share.',0,'pay'],
 ['The kitchen sees a packing list','Every meal carries a pickup number. No friend collects money for the whole group.',1,'paid'],
 ['Follow the shared trip','One rider collects ten labelled meals across two kitchens. The café has a separate route to NHCE.',2,'road'],
 ['One pass per student','Shiv shows his QR code at the gate during his pickup window. The counter checks the code.',0,'gate'],
 ['Pickup complete','The pass is now spent. All prices, students, travel times and payments in this example are simulated.',0,'done']
];
function scene(){
 hide();reset();
 const [,,v,st,late]=scenes[walk];view=v;s.status=st;if(late)s.ready[1]=45;
 if(walk===1)restaurant=1;
 if(joined())s.code='4318';if(walk>=7)s.packed=[0,1,2];
 draw(true);controls()
}
function controls(){
 clearTimeout(tm);document.body.classList.toggle('touring',walk>=0);
 if(walk<0){el('tour').innerHTML='';return}
 if(walk===scenes.length-1)running=false;
 const [title,caption]=scenes[walk];
 el('tour').innerHTML=`<div class="wrap"><div class="tourcopy"><b>${walk+1} / ${scenes.length} &nbsp; ${title}</b><div>${caption}</div></div><div class="tourbtn">${btn('prev',I('SkipBack',18),'','Previous scene')}${walk===scenes.length-1?btn('next',I('RotateCcw'),'','Replay'):btn('pause',I(running?'Pause':'Play'),'','Play or pause')+btn('next',I('SkipForward',18),'','Next scene')}${btn('exit',I('X'),'','Exit walkthrough')}</div></div>`
 if(running)tm=setTimeout(()=>emit('next'),8500)
}
draw()

