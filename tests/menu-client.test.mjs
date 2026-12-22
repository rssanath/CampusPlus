import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchFood} from '../tools/swiggy-menu.mjs';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const example = require('../tools/sample-menu.json');
const {importMenu} = require('../dist/model.js');

function service(result,sse=false) {
  const calls = [];
  async function send(url, request) {
    assert.equal(url,'https://mcp.swiggy.com/food');
    const msg=JSON.parse(request.body);
    calls.push(msg);
    if(msg.method==='initialize')return Response.json({id:1,result:{protocolVersion:'2025-06-18'}},{headers:{'mcp-session-id':'sample'}});
    assert.equal(request.headers['Mcp-Session-Id'],'sample');
    assert.equal(request.headers['MCP-Protocol-Version'],'2025-06-18');
    if(msg.method==='notifications/initialized')return new Response(null,{status:202});
    assert.equal(msg.method,'tools/call');
    const value={jsonrpc:'2.0',id:2,result};
    if (!sse) return Response.json(value);
    return new Response('data: {"method":"progress"}\r\n\r\ndata: '+JSON.stringify(value)+'\r\n\r\n',{headers:{'content-type':'text/event-stream'}});
  }
  return {calls,send};
}

test('guest search issues only a restaurant discovery request',async()=>{
  const {calls,send}=service({structuredContent:{success:true,data:{restaurants:[{name:'Example',id:'demo',address:'not needed'}]}}});
  const rows=await fetchFood('search','rice',12,77,send);
  assert.deepEqual(rows,[{id:'demo',name:'Example'}]);
  assert.equal(calls.length,3);
  assert.equal(calls[2].params.name,'search_restaurants');
});

test('streamed guest menu result feeds the app with only menu data',async()=>{
  const f=structuredClone(example);
  f.structuredContent.data.restaurant.address='private';
  const {calls,send}=service(f,true);
  const result=await fetchFood('menu','example-1',12,77,send);
  assert.equal(calls[2].params.name,'get_restaurant_menu');
  assert.equal(calls[2].params.arguments.restaurantId,'example-1');
  assert.equal(result.data.restaurant.address,undefined);
  assert.equal(importMenu(result,0,100,9).length,2);
});

test('reject unexpected modes, missing coordinates and access errors',async()=>{
  const deny=async()=>new Response(null,{status:401});
  await assert.rejects(fetchFood('order','rice',12,77,deny),/Usage/);
  await assert.rejects(fetchFood('menu','demo',undefined,undefined,deny),/Usage/);
  await assert.rejects(fetchFood('menu','demo',12,77,deny),/401/);
});
