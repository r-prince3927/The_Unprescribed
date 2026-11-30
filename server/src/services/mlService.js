import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PREDICT_SCRIPT = path.resolve(__dirname, '../../ml/predict.py');

export function predictWithPython(observation) {
  return new Promise((resolve, reject) => {
    const py = spawn('python3', [PREDICT_SCRIPT], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      py.kill('SIGKILL');
      reject(new Error('Python prediction timed out.'));
    }, 5000);

    py.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    py.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    py.on('error', (err) => {
      clearTimeout(timer);
      reject(new Error(`Unable to start Python predictor: ${err.message}`));
    });

    py.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        return reject(new Error(stderr.trim() || `Python predictor exited with code ${code}`));
      }
      try {
        const parsed = JSON.parse(stdout);
        return resolve(parsed);
      } catch (err) {
        return reject(new Error(`Invalid JSON from Python predictor: ${err.message}`));
      }
    });

    py.stdin.write(JSON.stringify(observation || {}));
    py.stdin.end();
  });
}

