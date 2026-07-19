import pool from '../db';

export async function checkDatabaseConnection() {
  await pool.query('SELECT 1');
}
