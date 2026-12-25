/**
 * Hentikan child process: SIGTERM dulu, lalu SIGKILL bila belum berhenti dalam `graceMs`.
 * `child.killed` tidak dipakai karena bernilai true begitu sinyal terkirim, bukan saat proses berhenti.
 */
function stopProcess(child, graceMs = 3000) {
    if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
    return new Promise((resolve) => {
        const forceKill = setTimeout(() => child.kill('SIGKILL'), graceMs);
        child.once('exit', () => {
            clearTimeout(forceKill);
            resolve();
        });
        child.kill('SIGTERM');
    });
}

module.exports = { stopProcess };
