import express from 'express';
import { spawn } from 'child_process';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/process-csv', async (req, res) => {
  // spawn the existing processCsv.js so original logic is unchanged.
  const env = Object.assign({}, process.env);
  // Provide a sensible default CSV_INPUT_DIR if not set.
  if (!env.CSV_INPUT_DIR) env.CSV_INPUT_DIR = './data';
  const child = spawn(process.execPath, ['processCsv.js'], { cwd: process.cwd(), env });

  let stdout = '';
  let stderr = '';
  child.stdout.on('data', d => {
    const s = d.toString();
    stdout += s;
    process.stdout.write(`[child stdout] ${s}`);
  });
  child.stderr.on('data', d => {
    const s = d.toString();
    stderr += s;
    process.stderr.write(`[child stderr] ${s}`);
  });

  child.on('close', code => {
    const ok = code === 0;
    res.json({ success: ok, code, stdout: stdout.slice(0,2000), stderr: stderr.slice(0,2000) });
  });

  child.on('error', err => {
    res.status(500).json({ success:false, error: String(err) });
  });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
