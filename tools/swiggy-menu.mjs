// Optional, local, read-only Swiggy Food MCP guest client, Node 20+.
// No account access or order tools. Run outside the deployed dist/ folder.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const endpoint = 'https://mcp.swiggy.com/food';
const supported = ['2025-11-25', '2025-06-18', '2025-03-26'];

async function resultMessage(response, id) {
  if (!/text\/event-stream/i.test(response.headers.get('content-type') || '')) {
    return response.json();
  }
  // A tool may emit progress messages before the matching JSON-RPC response.
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  try {
    while (true) {
      const {value, done} = await reader.read();
      buffer += value || '';
      if (done) buffer += '\n\n';
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop();
      for (const event of events) {
        const data = event.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trimStart()).join('\n');
        if (!data) continue;
        const msg = JSON.parse(data);
        if (msg.id === id) return msg;
      }
      if (done) throw Error('No matching response was received.');
    }
  } finally {
    await reader.cancel().catch(()=>{});
  }
}

export async function fetchFood(mode, term, latitude, longitude, send = fetch) {
  const lat = Number(latitude), lon = Number(longitude);
  if (!['search','menu'].includes(mode) || !term?.trim() ||
      !String(latitude ?? '').trim() || !String(longitude ?? '').trim() ||
      !Number.isFinite(lat) || Math.abs(lat)>90 || !Number.isFinite(lon) || Math.abs(lon)>180) {
    throw Error('Usage: node tools/swiggy-menu.mjs search "biryani" LAT LON  OR  node tools/swiggy-menu.mjs menu RESTAURANT_ID LAT LON');
  }
  let version = supported[0], session;
  async function rpc(method, params, id) {
    const headers = {'content-type':'application/json', accept:'application/json, text/event-stream'};
    if (session) headers['Mcp-Session-Id'] = session;
    if (method !== 'initialize') headers['MCP-Protocol-Version'] = version;
    const res = await send(endpoint, {
      method:'POST', redirect:'error', headers, signal:AbortSignal.timeout(20000),
      body:JSON.stringify({jsonrpc:'2.0', id, method, params})
    });
    if (!res.ok) throw Error('Swiggy MCP returned HTTP '+res.status+'. Use an authorised MCP client if guest calls are unavailable.');
    if (method === 'initialize') session = res.headers.get('mcp-session-id');
    if (id === undefined) { await res.body?.cancel(); return; }
    const message = await resultMessage(res,id);
    if (message.id !== id || message.error || !message.result) throw Error('MCP request failed at '+method+'. Check access and parameters.');
    return message.result;
  }
  const init = await rpc('initialize',{protocolVersion:version, capabilities:{},clientInfo:{name:'nhce-campusplus-menu',version:'1.0.0'}},1);
  if (!supported.includes(init.protocolVersion)) throw Error('Unsupported protocol version. Use your authorised MCP client.');
  version = init.protocolVersion;
  await rpc('notifications/initialized', {});
  const lookup = mode === 'search';
  const args = {latitude:lat, longitude:lon, ...(lookup ? {query:term} : {restaurantId:term, page:1})};
  const result = await rpc('tools/call',{name: lookup?'search_restaurants':'get_restaurant_menu',arguments:args},2);
  const data = result.structuredContent?.data;
  if (result.isError || !data || result.structuredContent.success === false) {
    throw Error('No structured menu or search result. Check location, access and the identifier.');
  }
  if (lookup) {
    const rows=(data.restaurants||[]).filter(r=>r.id!=null && r.name);
    if(!rows.length) throw Error('No restaurants returned for that query.');
    return rows.slice(0,10).map(({id,name})=>({id,name}));
  }
  if (!data.restaurant?.name || !Array.isArray(data.categories)) throw Error('No menu categories were returned.');
  // Only keep fields used in the simulator. Omit location, account and address data.
  function compact(rows) {
    return rows.map(c=>({
      title:c.title,
      items:c.items?.map(({name,price,isVeg,inStock,description})=>({name,price,isVeg,inStock,description})),
      subcategories:c.subcategories ? compact(c.subcategories) : undefined
    }));
  }
  return {success:true,data:{restaurant:{name:data.restaurant.name},categories:compact(data.categories)}};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode,term,lat,lon] = process.argv.slice(2);
  try {
    const result = await fetchFood(mode,term,lat,lon);
    if (mode==='search') console.table(result);
    else {
      const file = 'menu-'+Date.now()+'.json';
      await writeFile(file,JSON.stringify(result,null,2),{flag:'wx'});
      console.log('Saved '+file+'. Check price units, then paste the JSON in Demo → Import Swiggy MCP menu.');
    }
  } catch(e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
