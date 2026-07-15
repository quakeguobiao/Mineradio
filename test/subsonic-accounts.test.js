const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

async function waitFor(url) {
  for (let i = 0; i < 50; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) return response.json();
    } catch (e) {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Mineradio test server did not start');
}

async function json(url, options) {
  const response = await fetch(url, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || `HTTP ${response.status}`);
  return body;
}

(async () => {
  const fakeSubsonic = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ 'subsonic-response': { status: 'ok', version: '1.16.1' } }));
  });
  const subsonicPort = await listen(fakeSubsonic);
  const portProbe = http.createServer();
  const mineradioPort = await listen(portProbe);
  await new Promise(resolve => portProbe.close(resolve));
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mineradio-subsonic-test-'));
  const configPath = path.join(tempDir, 'subsonic.json');
  fs.writeFileSync(configPath, JSON.stringify({
    baseUrl: `http://127.0.0.1:${subsonicPort}`,
    username: 'tester',
    password: 'secret',
  }));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, PORT: String(mineradioPort), HOST: '127.0.0.1', MINERADIO_SUBSONIC_CONFIG: configPath },
    stdio: 'ignore',
  });
  const base = `http://127.0.0.1:${mineradioPort}/api/subsonic`;
  try {
    const initial = await waitFor(`${base}/accounts`);
    assert.strictEqual(initial.accounts.length, 1);
    const added = await json(`${base}/accounts`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: 'second', name: 'Second', baseUrl: `http://127.0.0.1:${subsonicPort}`, username: 'tester', password: 'secret' }),
    });
    assert.strictEqual(added.accounts.length, 2);
    assert.strictEqual(added.activeId, 'second');
    const activated = await json(`${base}/accounts/activate`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: initial.activeId }),
    });
    assert.strictEqual(activated.activeId, initial.activeId);
    const removed = await json(`${base}/accounts?id=second`, { method: 'DELETE' });
    assert.strictEqual(removed.accounts.length, 1);
    console.log('Subsonic account add, switch, and delete: OK');
  } finally {
    child.kill();
    await new Promise(resolve => fakeSubsonic.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
