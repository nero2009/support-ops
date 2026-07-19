import pool from '../db';

export async function listCategories() {
  const { rows } = await pool.query<{ name: string; created_at: string }>(
    `SELECT name, created_at FROM categories ORDER BY name ASC`
  );
  return rows;
}

export async function createCategory(name: string) {
  const { rows } = await pool.query<{ name: string; created_at: string }>(
    `INSERT INTO categories (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING *`,
    [name]
  );
  return rows[0];
}
