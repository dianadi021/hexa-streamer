const test = require('node:test');
const assert = require('node:assert');
const { once } = require('node:events');
const { spawn } = require('node:child_process');
const { stopProcess } = require('../src/stop-process');

test('proses normal berhenti dengan SIGTERM', async () => {
    const child = spawn('sleep', ['30']);
    await once(child, 'spawn');
    await stopProcess(child, 2000);
    assert.strictEqual(child.signalCode, 'SIGTERM');
});

test('proses yang mengabaikan SIGTERM dihentikan dengan SIGKILL', async () => {
    const child = spawn('sh', ['-c', 'trap "" TERM; echo siap; while :; do sleep 0.1; done']);
    await once(child.stdout, 'data');
    await stopProcess(child, 200);
    assert.strictEqual(child.signalCode, 'SIGKILL');
});

test('proses yang sudah berhenti tidak membuat fungsi menggantung', async () => {
    const child = spawn('true');
    await once(child, 'exit');
    await stopProcess(child, 200);
    assert.strictEqual(child.exitCode, 0);
});
