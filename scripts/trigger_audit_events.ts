import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { sql } from 'drizzle-orm';
import { projects } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

async function main() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL!);
  const db = drizzle(connection);

  console.log('=== Triggering audit events for Gate 4 ===\n');

  // Create a test project for update/delete
  console.log('1. Creating test project...');
  const result = await db.execute(sql`
    INSERT INTO projects (userId, name, description, stack, status)
    VALUES (1, 'Gate4 Test Project', 'For testing PROJECT_UPDATE and PROJECT_DELETE', 'react', 'active')
  `);
  const projectId = (result[0] as any).insertId;
  console.log('Created project ID:', projectId);

  // Update the project
  console.log('\n2. Updating project...');
  await db.execute(sql`
    UPDATE projects SET name = 'Gate4 Test Project - Updated', status = 'archived' WHERE id = ${projectId}
  `);
  console.log('Updated project');

  // Delete the project
  console.log('\n3. Deleting project...');
  await db.execute(sql`DELETE FROM projects WHERE id = ${projectId}`);
  console.log('Deleted project');

  await connection.end();
  console.log('\n=== Done ===');
}

main().catch(console.error);
