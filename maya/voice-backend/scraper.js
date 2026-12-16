import { PlaywrightCrawler, Dataset } from 'crawlee';
import { createServer } from 'http';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_ANON_KEY || '';
const supabase = supabaseUrl ? createClient(supabaseUrl, supabaseKey) : null;

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

const server = createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    if (req.method === 'POST' && req.url === '/scrape') {
        let body = '';
        req.on('data', chunk => body += chunk.toString());

        req.on('end', async () => {
            try {
                const { url } = JSON.parse(body);
                if (!url) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing url parameter' }));
                    return;
                }

                console.log(`Starting crawl for: ${url}`);
                const extractedData = [];

                const crawler = new PlaywrightCrawler({
                    requestHandler: async ({ page, request, log }) => {
                        log.info(`Processing ${request.url}...`);
                        const title = await page.title();
                        const textContent = await page.evaluate(() => {
                            const elements = document.querySelectorAll('h1, h2, h3, p');
                            return Array.from(elements).map(el => el.textContent).join('\n');
                        });

                        const data = {
                            url: request.loadedUrl,
                            title,
                            content: textContent.substring(0, 5000)
                        };
                        
                        extractedData.push(data);
                        await Dataset.pushData(data);
                    },
                    maxRequestsPerCrawl: 1,
                });

                await crawler.run([url]);
                
                const dataToSave = extractedData[0];

                if (supabase && process.env.GEMINI_API_KEY) {
                    // Generate embeddings via Gemini
                    const embedResponse = await ai.models.embedContent({
                        model: 'text-embedding-004',
                        contents: dataToSave.content
                    });
                    
                    const embedding = embedResponse.embeddings[0].values;

                    // Insert into Supabase pgvector
                    const { error } = await supabase.from('documents').insert({
                        url: dataToSave.url,
                        title: dataToSave.title,
                        content: dataToSave.content,
                        embedding: embedding
                    });

                    if (error) console.error("Supabase insert error:", error);
                }

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true, data: dataToSave }));
            } catch (error) {
                console.error(error);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: error.message }));
            }
        });
    } else {
        res.writeHead(404);
        res.end();
    }
});

const PORT = process.env.PORT || 3005;
server.listen(PORT, () => {
    console.log(`Crawlee Scraper Service running on port ${PORT}`);
});
