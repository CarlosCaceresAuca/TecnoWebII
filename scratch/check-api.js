const axios = require('axios');

async function test() {
  try {
    const res = await axios.get('http://localhost:8081/api/v1/productos?size=100');
    console.log('Products from API:', JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error('Error fetching products:', err.message);
  }
}

test();
