import {readFileSync} from 'node:fs';
import {Pool} from 'pg';
if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL is required to run migrations');
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:1,connectionTimeoutMillis:8000});
try{const sql=readFileSync(new URL('./migrations/001.sql',import.meta.url),'utf8');await pool.query('BEGIN');await pool.query(sql);await pool.query('COMMIT');console.log('Migration 001 applied or already current.')}catch(e){await pool.query('ROLLBACK');throw e}finally{await pool.end()}
