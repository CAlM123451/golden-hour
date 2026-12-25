// 急救时间窗 · MCP 版快速评估（高德 MCP Server stdio）
// 用法：AMAP_MAPS_API_KEY=xxx node mcp_quick.js "北京市东城区天安门" 卒中
// 说明：调用高德地图 MCP Server（npx @amap/amap-maps-mcp-server），
//      用 maps_geo / maps_around_search / maps_direction_driving / maps_weather 完成一次可达性评估。
const { spawn } = require('child_process');
const ADDR = process.argv[2] || '北京市东城区天安门';
const DISEASE = process.argv[3] || '卒中';
const KEY = process.env.AMAP_MAPS_API_KEY || '';
if (!KEY) { console.error('请设置环境变量 AMAP_MAPS_API_KEY（高德 Web 服务 Key）'); process.exit(2); }

const D = {
  '卒中': { kw: '卒中中心', win: 270 }, '心梗': { kw: '胸痛中心', win: 120 },
  '创伤': { kw: '创伤中心', win: 60 }, '心脏骤停': { kw: '', win: 4 }
};
const dz = D[DISEASE] || D['卒中'];

const p = spawn('npx', ['-y', '@amap/amap-maps-mcp-server'], { env: { ...process.env, AMAP_MAPS_API_KEY: KEY }, shell: true });
let out = '';
p.stdout.on('data', d => out += d.toString());
let id = 0;
const calls = {};
const call = (name, args) => { const i = ++id; calls[i] = name; p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method: 'tools/call', params: { name, arguments: args } }) + '\n'); return i; };
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  await wait(3000);
  p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 100, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'amap-gh', version: '1.0' } } }) + '\n');
  await wait(1200);
  p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

  const ids = [];
  ids.push(['geo', call('maps_geo', { address: ADDR })]);
  await wait(2500);
  const findLine = (n) => out.split('\n').filter(Boolean).reverse().find(l => l.includes('"id":' + n + ',') || l.includes('"id":' + n + '}') || l.trim().endsWith('"id":' + n + '}'));
  const geoLine = findLine(ids[0][1]);
  const geo = JSON.parse(JSON.parse(geoLine).result.content[0].text).return[0];
  const loc = geo.location;

  ids.push(['around', call('maps_around_search', { keywords: dz.kw || '医院', location: loc, radius: '8000' })]);
  const weatherId = call('maps_weather', { city: geo.city }) ; ids.push(['weather', weatherId]);
  await wait(3500);
  let pois = [];
  const aroundLine = findLine(ids[1][1]);
  if (aroundLine) { try { pois = JSON.parse(JSON.parse(aroundLine).result.content[0].text).pois || []; } catch (e) {} }
  pois = pois.slice(0, 6);

  console.log('起点：' + ADDR + ' → ' + loc + '（' + geo.district + '）');
  console.log('急症：' + DISEASE + '（时间窗 ' + dz.win + ' 分钟，目标：' + (dz.kw || '就近') + '）');
  const rows = [];
  for (const q of pois) {
    const pid = call('maps_search_detail', { id: q.id });
    await wait(900);
    const dl = findLine(pid);
    let detail = q;
    try { detail = JSON.parse(JSON.parse(dl).result.content[0].text); } catch (e) {}
    const loc2 = detail.location || q.location;
    let dur = null, dist = null;
    if (loc2) {
      const rid = call('maps_direction_driving', { origin: loc, destination: loc2 });
      await wait(1500);
      const rl = findLine(rid);
      try { const r = JSON.parse(JSON.parse(rl).result.content[0].text); const path = r.route.paths[0]; dur = +path.duration; dist = +path.distance; } catch (e) {}
    }
    rows.push({ name: q.name, addr: q.address, dur, dist });
  }
  rows.forEach(r => console.log('  - ' + r.name + ' | ' + (r.dur ? Math.round(r.dur / 60) + ' 分钟 / ' + (r.dist / 1000).toFixed(1) + 'km' : '未算出') + ' | ' + (r.addr || '')));
  const inT = rows.filter(r => r.dur && r.dur <= dz.win * 60);
  console.log('时间窗内可达：' + inT.length + ' / ' + rows.length + (inT.length ? '（最快 ' + Math.round(Math.min(...inT.map(r => r.dur)) / 60) + ' 分钟）' : ''));
  const wl = findLine(ids[2][1]);
  if (wl) { try { const w = JSON.parse(JSON.parse(wl).result.content[0].text); console.log('天气：' + w.city + ' ' + w.forecasts[0].dayweather + ' ' + w.forecasts[0].daytemp + '~' + w.forecasts[0].nighttemp + '℃'); } catch (e) {} }
  p.kill(); process.exit(0);
})();
