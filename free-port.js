// FREE PORT 3000: stops an old SafeLearn server that is still running in the background.
// Run it with:  npm run free-port      then start fresh with:  npm start
// It only stops Node.js programs (the server). Anything else on port 3000 is left alone.
const { execSync } = require('child_process');
const PORT = 3000;
const isWindows = process.platform === 'win32';

// Ask the computer which programs are listening on port 3000
function pidsOnPort() {
  try {
    if (isWindows) {
      const lines = execSync('netstat -ano -p tcp', { encoding: 'utf8' }).split('\n');
      const pids = lines
        .filter(line => line.includes(`:${PORT} `) && line.includes('LISTENING'))
        .map(line => line.trim().split(/\s+/).pop());
      return [...new Set(pids)].filter(pid => pid && pid !== '0');
    }
    return execSync(`lsof -ti tcp:${PORT} -sTCP:LISTEN`, { encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch {
    return []; // the command found nothing
  }
}

// Find the program's name from its process id (PID)
function programName(pid) {
  try {
    if (isWindows) {
      const row = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, { encoding: 'utf8' });
      return row.split(',')[0].replace(/"/g, '').trim();
    }
    return execSync(`ps -p ${pid} -o comm=`, { encoding: 'utf8' }).trim();
  } catch {
    return 'unknown';
  }
}

const pids = pidsOnPort();
if (pids.length === 0) {
  console.log(`Port ${PORT} is free. Start the server with: npm start`);
} else {
  for (const pid of pids) {
    const name = programName(pid);
    if (!/node/i.test(name)) {
      console.log(`Port ${PORT} is used by "${name}" (PID ${pid}), which isn't the SafeLearn server. Left it alone.`);
      continue;
    }
    execSync(isWindows ? `taskkill /PID ${pid} /F` : `kill -9 ${pid}`);
    console.log(`Stopped the old server (${name}, PID ${pid}).`);
  }
  console.log('Now start fresh with: npm start');
}
