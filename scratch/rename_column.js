const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgres://postgres.rprmdqvmrcfvwxkxhxfh:Aqua2134XD.@aws-1-us-west-2.pooler.supabase.com:5432/postgres',
  ssl: { rejectUnauthorized: false }
});

async function run() {
  await client.connect();
  console.log('Connected to DB');
  
  // Rename column NIT_CI to nit_ci in table cliente
  console.log('Renaming NIT_CI to nit_ci in table cliente...');
  await client.query('ALTER TABLE cliente RENAME COLUMN "NIT_CI" TO nit_ci');
  console.log('Column renamed successfully!');

  // Verify the new columns
  const res = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'cliente'
    ORDER BY column_name
  `);
  
  console.log('\nUpdated table cliente columns:');
  console.log(res.rows);

  await client.end();
}

run().catch(console.error);
