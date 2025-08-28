/* Simple Express dev server to run static site and Vercel-like API routes locally */
const express = require('express');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');

const ROOT = __dirname;
const PUBLIC_DIR = ROOT; // serve project root as static (index.html and subfolders)
const API_DIR = path.join(ROOT, 'api');

const app = express();

// Security headers
app.use(helmet({
  contentSecurityPolicy: false // keep simple; vercel.json sets CSP in prod
}));

// Body parsers (align with serverless default limits)
const maxJson = process.env.MAX_JSON_SIZE || '100kb';
app.use(express.json({ limit: maxJson }));
app.use(express.urlencoded({ extended: true, limit: maxJson }));

// Small logger
app.use((req, _res, next) => { console.log(new Date().toISOString(), req.method, req.url); next(); });

// API route loader: maps /api/foo/bar -> ./api/foo/bar.js (module.exports = async (req,res)=>{})
app.all('/api/*', async (req, res) => {
  try {
    const rel = req.path.replace(/^\/api\//, '');
    const filePath = path.join(API_DIR, rel + '.js');
    if (!filePath.startsWith(API_DIR)) return res.status(400).json({ ok: false, error: 'Bad path' });
    if (!fs.existsSync(filePath)) return res.status(404).json({ ok: false, error: 'Not found' });

    // Bust require cache for hot-reload in dev
    delete require.cache[require.resolve(filePath)];
    const handler = require(filePath);
    if (typeof handler !== 'function') return res.status(500).json({ ok: false, error: 'Invalid handler' });

    // Attach query like Vercel (Express already parsed it on req.query)
    // Ensure res.status/json compatibility is native Express.
    await Promise.resolve(handler(req, res));
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.status(500).json({ ok: false, error: 'API error' });
  }
});

// Static site (index and folders)
app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

// Fallback to index.html for root
app.get('/', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`Dev server running at http://localhost:${port}`);
});
