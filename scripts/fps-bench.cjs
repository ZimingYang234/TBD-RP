// Phase 47: compares the frames per second of two builds in the Bosque, without the 60 FPS limit and with a processor 6 times slower.
// node scripts/fps-bench.cjs <folder before> <folder after>   (both built; needs playwright-core and Chrome; Q=low,medium,high picks the qualities)
const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench47-'));
const servers = [];
function up(tree, name, port) {
  const d = path.join(tmp, name);
  for (const p of ['server/dist', 'server/maps', 'client/dist']) fs.cpSync(path.join(tree, p), path.join(d, p), { recursive: true });
  fs.cpSync(path.join(tree, 'server/package.json'), path.join(d, 'server/package.json'));
  if (!fs.existsSync(path.join(d, 'node_modules'))) fs.symlinkSync(path.join(tree, 'node_modules'), path.join(d, 'node_modules'), 'junction');
  const run = () => spawn(process.execPath, [path.join(d, 'server/dist/index.js')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  return { d, port, run, child: null };
}
(async () => {
  const [, , oldTree, newTree] = process.argv;
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), headless: true, args: ['--disable-gpu-vsync', '--disable-frame-rate-limit', ...(process.env.ARGS || '').split(' ').filter(Boolean)] });
  const gp = await b.newPage();
  console.log('GPU:', await gp.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const e = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER) : 'none'; }));
  await gp.close();
  for (const [tree, name, port, runs] of [[oldTree, 'before', 3311, ['low', 'medium', 'high']], [newTree, 'after', 3312, ['low', 'medium', 'high']]]) {
    const s = up(tree, name, port);
    s.child = s.run(); servers.push(s); await wait(3000);
    const p0 = await b.newPage(); await p0.goto(`http://localhost:${port}/`);
    await p0.fill('#player-name-input', 'Bench'); await p0.click('#create-room-btn'); await p0.click('#start-game-btn'); await wait(2500);
    const session = await p0.evaluate(() => sessionStorage.getItem('tbd_rpg_session_v1'));
    await p0.close(); await wait(4000); s.child.kill(); await wait(1000);
    // The server saves every 2.5 s, and on Windows stopping it skips the last save
    const file = path.join(s.d, 'server/data/rooms.json');
    const rooms = JSON.parse(fs.readFileSync(file, 'utf8'));
    rooms[0].regionId = rooms[0].players[0].regionId = 'valderroble-bosque'; rooms[0].players[0].x = 36; rooms[0].players[0].y = 21;
    fs.writeFileSync(file, JSON.stringify(rooms)); s.child = s.run(); await wait(3000);
    for (const q of (process.env.Q || runs.join()).split(',')) for (const slow of [1, 6]) {
      const p = await b.newPage({ viewport: { width: 1366, height: 680 } });
      await p.addInitScript(([q, s]) => { sessionStorage.setItem('tbd_rpg_session_v1', s); localStorage.setItem('tbd_rpg_quality_v1', q); localStorage.setItem('tbd_auto_quality_done', '1'); localStorage.setItem('tbd_tutorial_done', '1'); localStorage.setItem('tbd_pace_v1', '0'); }, [q, session]);
      await p.goto(`http://localhost:${port}/?debug=1`);
      await p.waitForFunction(() => /Mapa +valder/.test(document.querySelector('.perf-overlay')?.textContent ?? ''), null, { timeout: 60000 });
      if (slow > 1) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow });
      await wait(1500);
      const got = [];
      for (let i = 0; i < 4; i++) { await wait(700); got.push(await p.evaluate(() => document.querySelector('.perf-overlay').textContent)); }
      const n = (t, k) => Number(new RegExp(k + ' +([0-9.]+)').exec(t)[1]);
      const avg = (k) => (got.reduce((a, t) => a + n(t, k), 0) / got.length).toFixed(1);
      console.log(`${name} ${q} cpu/${slow}: FPS ${avg('FPS')} frame ${avg('Cuadro')}ms work ${avg('Trabajo')}ms draws ${avg('Dibujos')} load ${/Mapa.*/.exec(got[0])[0].replace(/ +/g, ' ')} ${/Render.*/.exec(got[0])[0].replace(/ +/g, ' ')}`);
      await p.close();
    }
  }
  await b.close();
})().catch((e) => console.error('FAILED', e.message)).finally(() => { for (const s of servers) s.child.kill(); setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} process.exit(); }, 1000); });
