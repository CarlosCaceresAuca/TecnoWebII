import express from 'express';
import cors from 'cors';
import pg from 'pg';
const { Pool } = pg;
import { initGemini, getGeminiModel } from '@aqua/integraciones-ia';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Prometheus Metrics Setup
import client from 'prom-client';
const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics({ register: client.register });

const httpRequestDurationMicroseconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in microseconds',
  labelNames: ['method', 'route', 'code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

app.use((req, res, next) => {
  const end = httpRequestDurationMicroseconds.startTimer();
  res.on('finish', () => {
    end({ route: req.route ? req.route.path : req.path, code: res.statusCode, method: req.method });
  });
  next();
});

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});


// Database Connection (Connect to main CIABP database)
const poolConfig = {
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
};

if (process.env.DB_SSL === 'true') {
    poolConfig.ssl = {
        rejectUnauthorized: false
    };
}

const pool = new Pool(poolConfig);

// Gemini AI Setup
initGemini(process.env.GEMINI_API_KEY);
const model = getGeminiModel();

// Routes

// 1. Public Products (Only with stock)
app.get('/api/public/products', async (req, res) => {
    try {
        const refinedQuery = `
        SELECT p.id, p.nombre, p.descripcion, 
               COALESCE(ph.precio_venta, 0) as precio,
               COALESCE(s.stock, 0) as stock
        FROM producto p
        LEFT JOIN (
            SELECT producto_id, SUM(cantidad_actual) as stock
            FROM sublote
            GROUP BY producto_id
        ) s ON p.id = s.producto_id
        LEFT JOIN (
            SELECT DISTINCT ON (producto_id) producto_id, precio_venta
            FROM precios_historico
            ORDER BY producto_id, fecha DESC
        ) ph ON p.id = ph.producto_id
        WHERE (p.descontinuado IS NULL OR p.descontinuado = false);
    `;

        const { rows } = await pool.query(refinedQuery);
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching products' });
    }
});

// 2. Chat with Belén
app.post('/api/chat', async (req, res) => {
    try {
        const { message, history } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        // Context for Belén
        const context = `
      Eres Belén, la asistente virtual de la Perfumería Aqua de Belén.
      Tu tono es amable, sofisticado y servicial.
      Ayudas a los clientes a encontrar perfumes y productos de belleza.
      Si te preguntan por productos, sugiere consultar la sección de productos de la página.
      Aquí tienes información básica de la tienda:
      - Ubicación: Calle Principal #123
      - Horario: Lunes a Sábado 9am - 8pm
      - Envíos a todo el país.
    `;

        const chat = model.startChat({
            history: history || [
                {
                    role: "user",
                    parts: [{ text: context }]
                },
                {
                    role: "model",
                    parts: [{ text: "Entendido, soy Belén, encantada de ayudar en Aqua de Belén." }]
                }
            ],
        });

        const result = await chat.sendMessage(message);
        const response = await result.response;
        const text = response.text();

        res.json({ reply: text });
    } catch (err) {
        console.error("--- GEMINI ERROR DETAILS ---");
        console.error("Message:", err.message);
        if (err.response) {
            console.error("Status:", err.response.status);
            console.error("Data:", JSON.stringify(err.response.data, null, 2));
        }
        console.error("Full Error:", err);
        console.error("----------------------------");
        res.status(500).json({ error: 'Error processing chat', details: err.message });
    }
});

app.listen(port, () => {
    console.log(`Webcomercial backend listening on port ${port}`);
});
