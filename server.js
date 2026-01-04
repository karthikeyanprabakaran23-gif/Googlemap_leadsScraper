const express = require('express');
const cors = require('cors');
const axios = require('axios');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const API_KEY = 'd184df6abe5a260a15ba5d2bf384279d25fe427c579a9b1b364261205226e782';
const BASE_URL = 'https://serpapi.com/search.json';

// Search Proxy Endpoint
app.get('/api/search', async (req, res) => {
    try {
        const { query, start } = req.query;
        if (!query) {
            return res.status(400).json({ error: 'Query parameter is required' });
        }

        console.log(`Searching for: ${query} (Start: ${start || 0})`);

        const response = await axios.get(BASE_URL, {
            params: {
                engine: 'google_maps',
                q: query,
                api_key: API_KEY,
                type: 'search',
                start: start || 0 // Pagination parameter
            }
        });

        res.json(response.data);

    } catch (error) {
        console.error('API Request Failed:', error.message);
        if (error.response) {
            res.status(error.response.status).json({ error: error.response.data.error || 'External API Error' });
        } else {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
