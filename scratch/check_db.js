const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgres://postgres.rprmdqvmrcfvwxkxhxfh:Aqua2134XD.@aws-1-us-west-2.pooler.supabase.com:5432/postgres',
  ssl: {
    rejectUnauthorized: false
  }
});

async function run() {
  await client.connect();
  console.log('Connected to DB');
  
  // List columns of table 'cliente'
  const res = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'cliente'
  `);
  
  console.log('Columns of "cliente":');
  console.log(res.rows);

  // List all tables
  const tables = await client.query(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
  `);
  console.log('Tables:');
  console.log(tables.rows.map(r => r.table_name));

  await client.end();
}

run().catch(console.error);
