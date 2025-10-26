import fs from 'fs';
import readline from 'readline';
import dotenv from 'dotenv';
import { parseCsvLine } from './csvParser.js';
import { buildObjectFromRow, extractDbRecord } from './buildRow.js';
import { Pool } from 'pg';

dotenv.config();

const CSV_DIR = process.env.CSV_INPUT_DIR;
const BATCH_SIZE = Number(process.env.BATCH_SIZE || 1000);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function insertBatch(records) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const values = [];
    const placeholders = [];
    let idx = 1;
    for (const r of records) {
      placeholders.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++})`);
      values.push(r.name, r.age, r.address ? JSON.stringify(r.address) : null, r.additional_info ? JSON.stringify(r.additional_info) : null);
    }
    const sql = `INSERT INTO public.users (name, age, address, additional_info) VALUES ${placeholders.join(', ')}`;
    await client.query(sql, values);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('Batch insert failed:', e);
  } finally {
    client.release();
  }
}

async function printAgeDistribution() {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT age FROM public.users');
    const ages = res.rows.map(r => r.age).filter(a => a !== null && !Number.isNaN(a));
    const total = ages.length || 1;

    let less20 = 0, between20and40 = 0, between40and60 = 0, more60 = 0;
    for (const a of ages) {
      if (a < 20) less20++;
      else if (a >= 20 && a <= 40) between20and40++;
      else if (a > 40 && a <= 60) between40and60++;
      else more60++;
    }

    console.log('Age-Group % Distribution');
    console.log(`< 20\t\t${((less20/total)*100).toFixed(2)}%`);
    console.log(`20 to 40\t${((between20and40/total)*100).toFixed(2)}%`);
    console.log(`40 to 60\t${((between40and60/total)*100).toFixed(2)}%`);
    console.log(`> 60\t\t${((more60/total)*100).toFixed(2)}%`);
  } finally {
    client.release();
  }
}

async function processFile(filePath) {
  console.log('Processing', filePath);
  const input = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input, crlfDelay: Infinity });

  let headers = null;
  let batch = [];
  let totalInserted = 0;
  let lineNo = 0;

  for await (const rawLine of rl) {
    lineNo++;
    const line = rawLine.replace(/\r$/, '');
    if (line.trim() === '') continue;

    const fields = parseCsvLine(line);

    if (!headers) {
      headers = fields.map(h => h.trim());
      continue;
    }

    const obj = buildObjectFromRow(headers, fields);
    let dbRec;
    try {
      dbRec = extractDbRecord(obj);
    } catch (err) {
      console.error(`Skipping line ${lineNo}: ${err.message}`);
      continue;
    }

    batch.push(dbRec);
    if (batch.length >= BATCH_SIZE) {
      await insertBatch(batch);
      totalInserted += batch.length;
      batch = [];
      console.log('Inserted so far:', totalInserted);
    }
  }

  if (batch.length > 0) {
    await insertBatch(batch);
    totalInserted += batch.length;
  }

  console.log('Finished inserting total:', totalInserted);
  await printAgeDistribution();
  await pool.end();
}

async function main() {
  const files = fs.readdirSync(CSV_DIR).filter(f => f.toLowerCase().endsWith('.csv'));
  for (const f of files) {
    await processFile(`${CSV_DIR}\\${f}`);
  }
  console.log('All files processed');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
