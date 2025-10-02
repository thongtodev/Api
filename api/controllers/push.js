
'use strict';

const sql = require('mssql');
const admin = require('./firebase');
const dbConfig = require('../db');

//Chuyển toàn bộ cặp key/value trong obj về dạng chuỗi.
const toStringMap = (obj) => {
    const out = {};
    if (!obj || typeof obj !== 'object') return out;
    for (const [k, v] of Object.entries(obj)) out[String(k)] = v == null ? '' : String(v);
    return out;
};

//Tránh việc gửi 1 lần cho nhiều thiết bị
async function sendMulticastChunk(tokens, notification, data) {
    const message = {
        tokens,
        notification,
        data,
        android: { notification: { channelId: 'default', priority: 'high' } },
        apns: { payload: { aps: { sound: 'default' } } },
    };
    return admin.messaging().sendEachForMulticast(message);
}

//Tách nhỏ mảng lớn
function chunk(arr, size = 500) {
    const out = [];
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
}

//Gửi theo danh sách tokens mà client truyền lên
async function notify(req, res) {
    try {
        const { tokens, title, body, data } = req.body || {};
        if (!Array.isArray(tokens) || tokens.length === 0) {
            return res.status(400).json({ error: 'tokens is required (non-empty array)' });
        }
        const notification = { title: title || 'Thông báo', body: body || '' };
        const strData = toStringMap(data);

        const batches = chunk(tokens, 500);
        const results = [];
        for (const tk of batches) {
            results.push(await sendMulticastChunk(tk, notification, strData));
        }
        res.json({ success: true, results });
    } catch (err) {
        console.error('push.notify error:', err);
        res.status(500).json({ error: err.message });
    }
}

//Gửi theo user_id
async function notifyUser(req, res) {
    try {
        const { user_id, title, body, data } = req.body || {};
        if (!user_id) return res.status(400).json({ error: 'user_id is required' });

        const pool = await sql.connect(dbConfig);
        const rs = await pool.request()
            .input('user_id', sql.NVarChar, String(user_id))
            .query(`SELECT device_token FROM dbo.DeviceTokens WHERE user_id = @user_id`);

        const tokens = rs.recordset.map(r => r.device_token).filter(Boolean);
        if (tokens.length === 0) return res.json({ success: false, message: 'No tokens for user' });

        const notification = { title: title || 'Thông báo', body: body || '' };
        const strData = toStringMap(data);

        const batches = chunk(tokens, 500);
        const results = [];
        for (const tk of batches) {
            results.push(await sendMulticastChunk(tk, notification, strData));
        }
        res.json({ success: true, results, totalTokens: tokens.length });
    } catch (err) {
        console.error('push.notifyUser error:', err);
        res.status(500).json({ error: err.message });
    }
}

//tất cả token
async function broadcast(req, res) {
    try {
        const { title, body, data } = req.body || {};
        const pool = await sql.connect(dbConfig);
        const rs = await pool.request().query(`SELECT device_token FROM dbo.DeviceTokens`);
        const tokens = rs.recordset.map(r => r.device_token).filter(Boolean);

        if (tokens.length === 0) return res.json({ success: false, message: 'No tokens' });

        const notification = { title: title || 'Thông báo', body: body || '' };
        const strData = toStringMap(data);

        const batches = chunk(tokens, 500);
        const results = [];
        for (const tk of batches) {
            results.push(await sendMulticastChunk(tk, notification, strData));
        }
        res.json({ success: true, results, totalTokens: tokens.length });
    } catch (err) {
        console.error('push.broadcast error:', err);
        res.status(500).json({ error: err.message });
    }
}

module.exports = {
    notify,
    notifyUser,
    broadcast,
};
