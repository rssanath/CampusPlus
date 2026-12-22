const test = require('node:test');
const assert = require('node:assert/strict');
const {fresh, plan, close, importMenu, menu, slots, singles} = require('../dist/model.js');
const fixture = require('../tools/sample-menu.json');

test('13 existing students plus Shiv, two routes, one ₹79 meal', () => {
  const s = fresh(), p = plan(s);
  assert.equal(p.population, 14);
  assert.deepEqual(p.tickets, [4,6,4]);
  assert.equal(p.routes.length, 2);
  assert.equal(p.routes[0].n, 10);
  assert.equal(p.food + p.fees, 7000);
  assert.equal(p.delivery, 900);
  assert.equal(p.saving, 300);
  assert.equal(p.total, 7900);
  assert.equal(p.baseline, 15600);
  assert.equal(p.cost, 13800);
  close(s);
  assert.equal(s.status,'pay');
});

test('the late shop raises the share to ₹12, then excludes the protected order', () => {
  const s = fresh();
  s.ready[1]=45;
  const p=plan(s);
  assert.equal(p.total,8200);
  assert.equal(p.delivery,1200);
  assert.equal(p.routes.length,3);
  assert.match(p.reason,/times/);
  close(s);
  assert.equal(s.status,'blocked');
  const revised = plan(s,false);
  assert.equal(revised.population,13);
  assert.equal(revised.total,0);
  assert.equal(revised.routes[0].share,1600);
  assert.deepEqual(revised.parcels,[3,6,4]);
});

test('the cap is inclusive and turning it off permits review', () => {
  for(const [cap,locked,status] of [[79,true,'pay'],[78,true,'blocked'],[50,false,'pay']]){
    const s={...fresh(),cap,locked};
    close(s);
    assert.equal(s.status,status);
  }
});

test('empty or unverified orders stay open and closed orders stay closed', () => {
  for(const props of [{verified:false},{cart:{}},{status:'done'}]){
    const s={...fresh(),...props};
    close(s);
    assert.equal(s.status,props.status||'open');
  }
});

test('the vehicle capacity can force two pickups apart', () => {
  const s = fresh();
  s.capacity=8;
  assert.match(plan(s).reason,/capacity/);
  assert.equal(plan(s).total,8200);
  s.cart={1:6};
  assert.equal(plan(s).routes[1].trips,2);
});

test('restaurant capacity is independent for each time slot', () => {
  const s=fresh();
  s.limits[0][0]=3;
  close(s);
  assert.equal(s.status,'open');
  assert.equal(plan(s,false).available[0],0);
  s.slot=1;
  assert.equal(plan(s).available[0],5);
  close(s);
  assert.equal(s.status,'pay');
});

test('one delivery share for two shops on the same route', () => {
  const p=plan({...fresh(),slot:1,capacity:16,cart:{0:1,1:1}});
  assert.equal(p.routes[0].items,13);
  assert.equal(p.routes[0].n,12);
  assert.equal(p.delivery,750);
  assert.equal(p.total,14250);
});

test('a student using both routes pays for both', () => {
  const p=plan({...fresh(),cart:{0:1,2:1}});
  assert.equal(p.delivery,1860);
  assert.equal(p.population,14);
});

test('fairness check protects the roll shop when it would pay more', () => {
  const p=plan({...fresh(),cart:{1:1}});
  assert.match(p.reason,/cost one group more/);
  assert.equal(p.delivery,857);
  assert.equal(p.saving,0);
});

test('mixed order offer depends on distinct orders at that kitchen', () => {
  const s=fresh();
  s.offers[0]=2;
  assert.equal(plan(s).total,7700);
  s.slot=2;
  s.cart={0:1,4:1};
  assert.equal(plan(s).discount,0);
});

test('across slots, loads and delays, planning conserves meals and never increases cost', () => {
  for(let slot=0;slot<slots.length;slot++)
    for(const capacity of [8,12,16])
      for(const t of [20,25,45])
        for(let a=0;a<=6;a++)
          for(let b=0;b<=6-a;b++)
            for(let c=0;c<=6-a-b;c++){
              const s={...fresh(),slot,capacity,ready:[20,t,25],cart:{0:a,1:b,2:c}};
              const p=plan(s);
              assert.ok(p.cost<=p.baseline && p.saving>=0);
              assert.equal(p.routes.reduce((n,r)=>n+r.items,0),p.population+(p.units? p.units-1:0));
              assert.equal(p.routes.reduce((n,r)=>n+r.cost,0),p.cost);
              for(const r of p.routes){
                assert.ok(r.items<=capacity*r.trips);
                assert.equal(r.share*r.n+r.cost%r.n,r.cost);
                if(r.ids.length>1)for(const id of r.ids)assert.ok(r.cost*p.tickets[id]<=singles[id]*r.n);
              }
            }
});

test('menu import handles nested dishes, units and unavailable items', () => {
  const rows=importMenu(fixture,1,100,menu.length);
  assert.deepEqual(rows.map(x=>x.name),['Lemon Rice','Chapati & Dal']);
  assert.equal(rows[0].price,5900);
  assert.equal(importMenu(fixture.structuredContent,0,1,menu.length)[1].price,65);
  const s={...fresh(),cart:{[menu.length]:1},imports:rows};
  assert.equal(plan(s).food,5900);
  assert.equal(plan(s).tickets[1],7);
});

test('invalid snapshots are rejected', () => {
  for(const bad of [{},{isError:true},{success:false},{restaurant:{name:'X'},categories:[]}]){
    assert.throws(()=>importMenu(bad,0,100,menu.length));
  }
});
