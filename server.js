const express = require('express');
const app = express();
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();
const path = require('path');
const fs = require('fs');

const PORT = process.env.API_PORT || 3000;

// 1) Static folders
const ATTACH_ROOT = process.env.ATTACH_ROOT || path.join(__dirname, 'uploads', 'attachments');
fs.mkdirSync(ATTACH_ROOT, { recursive: true });
app.use('/uploads/attachments', express.static(ATTACH_ROOT));

const QR_ROOT = process.env.QR_ROOT || path.join(__dirname, 'uploads', 'qr');
fs.mkdirSync(QR_ROOT, { recursive: true });
app.use('/uploads/qr', express.static(QR_ROOT));

// (tuỳ chọn) mount gốc /uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

console.log('[STATIC] /uploads/attachments →', ATTACH_ROOT);
console.log('[STATIC] /uploads/qr →', QR_ROOT);

// 2) Middlewares
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));

// 3) Health trước 404
app.get('/health', (req, res) => res.send('OK'));

// 4) Routes
let routes = require('./api/routes');
routes(app);

// 5) 404 
app.use((req, res) => {
  res.status(404).send({ url: req.originalUrl + ' not found' });
});

// 6) Listen
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ API listening on http://0.0.0.0:${PORT}`);
});
