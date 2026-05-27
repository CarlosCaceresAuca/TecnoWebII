const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgres://postgres.rprmdqvmrcfvwxkxhxfh:Aqua2134XD.@aws-1-us-west-2.pooler.supabase.com:5432/postgres',
  ssl: { rejectUnauthorized: false }
});

async function run() {
  await client.connect();
  console.log('Connected to DB');
  
  // Get active connections info
  const res = await client.query(`
    SELECT count(*), state, usename, client_addr 
    FROM pg_stat_activity 
    GROUP BY state, usename, client_addr
  `);
  
  console.log('Active Connections Grouped:');
  console.log(res.rows);

  const res2 = await client.query(`
    SELECT pid, state, query, backend_start, client_addr 
    FROM pg_stat_activity 
    ORDER BY backend_start DESC 
    LIMIT 20
  `);
  
  console.log('\nRecent connections/queries:');
  for (const row of res2.rows) {
    console.log(`PID: ${row.pid} | State: ${row.state} | Start: ${row.backend_start} | IP: ${row.client_addr} | Query: ${row.query.substring(0, 80)}`);
  }

  await client.end();
}

run().catch(console.error);
