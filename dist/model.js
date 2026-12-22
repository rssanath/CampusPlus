// Campus+ simulation. All monetary operations use integer paise.
const Campus = (()=>{
 const outlets=['Biryani House','Roll Republic','Campus Café'];
 const slots=[
   {time:'1:00 PM', cutoff:'12:00 PM', counts:[3,6,4],mins:780, label:'Lunch'},
   {time:'1:30 PM', cutoff:'12:30 PM',counts:[5,6,3],mins:810,label:'Lunch'},
   {time:'7:00 PM', cutoff:'6:00 PM',counts:[2,4,5],mins:1140,label:'Dinner'}];
 const menu=[
  ['Veg Dum Biryani',0,65,true,'Fragrant basmati rice, mint, seasonal vegetables and crisp onions.','4.6'],
  ['Paneer Tikka Roll',1,60,true,'Charred paneer, crunchy onions and mint chutney in a flaky wrap.','4.7'],
  ['Crispy Chicken Burger',2,75,false,'Crispy chicken, cheddar and fresh lettuce on a sesame bun.','4.5'],
  ['Margherita Pizza',2,89,true,'Personal pizza with tomato, melted mozzarella and fresh basil.','4.4'],
  ['Chicken Biryani',0,90,false,'Spiced chicken and long-grain rice with golden onions and mint.','4.8'],
  ['Veg Hakka Noodles',1,59,true,'Wok-tossed noodles with vegetables, garlic and spring onions.','4.3'],
  ['Chicken Kathi Roll',1,74,false,'Grilled chicken, peppers and a creamy dressing in a soft wrap.','4.6'],
  ['Rajma Chawal',0,55,true,'North Indian kidney bean curry over steamed basmati rice.','4.4'],
  ['Grilled Veg Sandwich',2,49,true,'Crisp grilled triangles with vegetables, cheese and chutney.','4.5']
 ].map(([name,r,price,veg,desc,rating],id)=>({id,name,r,price:price*100,veg,desc,rating}));
 const singles=[4800,6000,4800], pair=9000;
 function fresh(){return {cart:{0:1},slot:0,cap:80,locked:true,ready:[20,25,25],offers:[0,0,0],capacity:12,
  limits:slots.map(slot=>slot.counts.map(n=>n+6)),status:'open',packed:[],code:'',favs:[],verified:true,imports:[]}}
 // Shared routes must fit one vehicle, respect the readiness window and cost less.
 // Outlets 0 and 1 are neighbours. 2 is on the far side of campus.
 function plan(s,include=true){
  const foods=menu.concat(s.imports);
  const lines=include?Object.entries(s.cart).filter(([i,q])=>foods[i]&&q>0).map(([i,q])=>({...foods[i],q})):[];
  const qty=r=>lines.filter(x=>x.r===r).reduce((a,x)=>a+x.q,0);
  const counts=slots[s.slot].counts.slice(), parcels=counts.map((c,i)=>c+qty(i));
  const available=parcels.map((n,r)=>s.limits[s.slot][r]-n);
  const tickets=counts.map((c,i)=>c+Number(qty(i)>0));
  // An equal split must be fair to both restaurants' original groups.
  const mergedPeople=counts[0]+counts[1]+Number(qty(0)+qty(1)>0);
  const harmsGroup=[0,1].some(r=>pair*tickets[r]>singles[r]*mergedPeople);
  const reason= Math.abs(s.ready[0]-s.ready[1])>10||Math.max(s.ready[0],s.ready[1])>42?'Preparation times don’t line up':
   parcels[0]+parcels[1]>s.capacity?'The two pickups exceed one rider’s capacity':
   pair>=singles[0]+singles[1]?'Separate trips cost less':
   harmsGroup?'An equal split would cost one group more':'';
  const routes=(reason?[[0],[1],[2]]:[[0,1],[2]]).map(ids=>{
    ids.sort((a,b)=>s.ready[a]-s.ready[b]);
    const items=ids.reduce((a,id)=>a+parcels[id],0), ticketsBefore=ids.reduce((a,id)=>a+counts[id],0);
    const mine=ids.some(id=>qty(id)>0),n=ticketsBefore+Number(mine);
    const trips=Math.ceil(items/s.capacity),cost=trips*(ids.length===2?pair:singles[ids[0]]);
    // One share per person on each used route, even if their cart has two shops on it.
    // The first cost % n students get the extra paisa. Our student is the last to join.
    return {ids,items,n,trips,mine,cost,share:Math.floor(cost/n)};
  });
  const food=lines.reduce((t,x)=>t+x.q*x.price,0);
  const units=lines.reduce((t,x)=>t+x.q,0);
  const discount=lines.reduce((t,x)=>t+(tickets[x.r]>=4?Math.min(s.offers[x.r]*100,x.price)*x.q:0),0);
  const fees=units*500, delivery=routes.reduce((a,x)=>a+(x.mine?x.share:0),0);
  const total=food+fees+delivery-discount;
  const cost=routes.reduce((a,x)=>a+x.cost,0), baseline=singles.reduce((a,c,i)=>a+c*Math.ceil(parcels[i]/s.capacity),0);
  const solo=singles.reduce((a,c,i)=>a+(qty(i)>0?Math.floor(c*Math.ceil(parcels[i]/s.capacity)/tickets[i]):0),0);
  const over=s.locked&&total>s.cap*100;
  return {routes,cost,baseline,reason,counts,parcels,available,tickets,lines,food,fees,discount,delivery,total,units,solo,over,
    population:counts.reduce((a,b)=>a+b,0)+Number(units>0),saving:solo-delivery};
 }
 function close(s){
   if(s.status!=='open'||!s.verified) return;
   const p=plan(s);
   if(!p.units||p.available.some(n=>n<0)) return;
   s.status=p.over?'blocked':'pay';
 }
 function importMenu(input,r,scale,start) {
   const raw=input.structuredContent??input;
   if(raw.success===false||input.isError)throw Error('This is an error response.');
   const data=raw.data??raw;
   if(!Array.isArray(data.categories)||!data.restaurant?.name)throw Error('Expected restaurant and categories from get_restaurant_menu.');
   let result=[];
   function walk(cats){
    for(const c of cats){
     if(Array.isArray(c.subcategories))walk(c.subcategories);
     for(const it of c.items||[]){
      let price=Math.round(Number(it.price)*scale);
      if(!it.name||it.inStock===0||it.inStock===false||!Number.isFinite(price)||price<=0||price>200000||result.length>=30) continue;
      result.push({id:start+result.length,r,price,name:String(it.name).slice(0,60),veg:typeof it.isVeg==='boolean'?it.isVeg:null,
        desc:String(it.description||'Menu snapshot').slice(0,240),source:String(data.restaurant.name).slice(0,65)});
     }
    }
   }
   walk(data.categories);
   if(!result.length)throw Error('No priced items found. Check the price units and availability.');
   return result;
 }
 return {outlets,slots,menu,singles,plan,close,fresh,importMenu};
})();
if(typeof module!=='undefined')module.exports=Campus;
