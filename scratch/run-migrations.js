process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const { Client } = require('pg');

const client = new Client({
  connectionString: "postgresql://postgres.rprmdqvmrcfvwxkxhxfh:Aqua2134XD.@aws-1-us-west-2.pooler.supabase.com:5432/postgres?sslmode=require"
});

async function main() {
  await client.connect();
  console.log("Conectado exitosamente a Supabase PostgreSQL.");

  // Verificar si la columna ya existe
  const checkRes = await client.query(`
    SELECT column_name 
    FROM information_schema.columns 
    WHERE table_name='sublote' AND column_name='marca';
  `);

  if (checkRes.rows.length > 0) {
    console.log("La columna 'marca' ya existe en la tabla 'sublote'.");
  } else {
    console.log("Agregando la columna 'marca' a la tabla 'sublote'...");
    await client.query(`
      ALTER TABLE sublote ADD COLUMN marca VARCHAR(255);
    `);
    console.log("Columna 'marca' agregada exitosamente.");
  }

  await client.end();
}

main().catch(err => {
  console.error("Error ejecutando la migración:", err);
  process.exit(1);
});
