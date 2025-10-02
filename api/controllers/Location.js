const sql = require('mssql');
const crypto = require('crypto');
const config = require('../db');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;

//Thư mục chứa ảnh QR
const UPLOAD_ROOT = process.env.UPLOAD_ROOT || path.join(__dirname, '../../uploads/qr');

//Xóa vị trí & xóa file QR theo stt_rec
async function removeByRec(req, res) {
    try {
        const { stt_rec } = req.body || {};
        if (!stt_rec) {
            return res.status(400).json({ ok: false, message: 'Missing stt_rec' });
        }

        console.log('UPLOAD_ROOT =', UPLOAD_ROOT);

        const pool = await sql.connect(config);

        // Lấy tất cả qr_url theo stt_rec (phòng nhiều lần lưu)
        const rs = await pool.request()
            .input('stt_rec', sql.NVarChar(36), String(stt_rec))
            .query(`
        SELECT qr_url
        FROM dbo.UserLocations
        WHERE stt_rec = @stt_rec
      `);

        // Xóa DB trước
        const del = await pool.request()
            .input('stt_rec', sql.NVarChar(36), String(stt_rec))
            .query(`DELETE FROM dbo.UserLocations WHERE stt_rec = @stt_rec;`);

        // Thu thập tên file cần xóa
        const fileNames = new Set();
        (rs.recordset || []).forEach(r => {
            const url = r.qr_url || '';
            const name = path.basename(url);
            if (name && name.toLowerCase().endsWith('.png')) fileNames.add(name);
        });

        // Fallback: <stt_rec>.png
        fileNames.add(`${stt_rec}.png`);

        const removedFiles = [];
        const notFound = [];
        const errors = [];

        // Xóa từng file
        for (const name of fileNames) {
            const abs = path.join(UPLOAD_ROOT, name);
            try {
                await fsp.unlink(abs);
                removedFiles.push(name);
            } catch (e) {
                if (e && e.code === 'ENOENT') {
                    notFound.push(name);
                } else {
                    errors.push({ file: name, error: String(e?.message || e) });
                }
            }
        }

        return res.json({
            ok: true,
            deletedRows: del.rowsAffected?.[0] || 0,
            removedFiles,
            notFound,
            errors,
        });
    } catch (e) {
        console.error('locations/delete error:', e);
        return res.status(500).json({ ok: false, message: e.message || String(e) });
    }
}

//Lưu vị trí + sinh ảnh QR + ghi DB
async function add(req, res) {
    try {
        const {
            stt_rec, user_id, latitude, longitude, accuracy_m,
            altitude_m, speed_mps, heading_deg, captured_at, so_ct
        } = req.body || {};

        if (!user_id || typeof latitude !== 'number' || typeof longitude !== 'number') {
            return res.status(400).json({ ok: false, message: 'user_id, latitude, longitude là bắt buộc' });
        }

        const guid = (stt_rec && String(stt_rec).trim()) || crypto.randomUUID();
        const capAt = captured_at ? new Date(captured_at) : new Date();

        // đảm bảo thư mục tồn tại
        await fsp.mkdir(UPLOAD_ROOT, { recursive: true });

        // Sinh QR
        const qrData = JSON.stringify({ stt_rec: guid, so_ct, user_id, latitude, longitude });
        const qrFile = `${guid}.png`;
        const qrPath = path.join(UPLOAD_ROOT, qrFile);
        await QRCode.toFile(qrPath, qrData);

        const qrUrl = `/uploads/qr/${qrFile}`;

        // Lưu DB
        const pool = await sql.connect(config);
        const r = pool.request();
        r.input('stt_rec', sql.NVarChar(36), guid);
        r.input('user_id', sql.NVarChar(64), String(user_id));
        r.input('so_ct', sql.NVarChar(50), so_ct ?? null);
        r.input('lat', sql.Decimal(9, 6), latitude);
        r.input('lng', sql.Decimal(9, 6), longitude);
        r.input('acc', sql.Decimal(9, 2), accuracy_m ?? null);
        r.input('alt', sql.Decimal(9, 2), altitude_m ?? null);
        r.input('spd', sql.Decimal(9, 2), speed_mps ?? null);
        r.input('hdg', sql.Decimal(5, 1), heading_deg ?? null);
        r.input('cap', sql.DateTime2(3), capAt);
        r.input('qr_url', sql.NVarChar(255), qrUrl);

        await r.query(`
      INSERT INTO dbo.UserLocations
        (stt_rec,so_ct,user_id, lat, lng, geo, accuracy_m, altitude_m, speed_mps, heading_deg, captured_at, qr_url)
      VALUES
        (@stt_rec,@so_ct, @user_id, @lat, @lng, geography::Point(@lat, @lng, 4326), @acc, @alt, @spd, @hdg, @cap, @qr_url);
    `);

        return res.json({ ok: true, stt_rec: guid, qr: qrUrl });
    } catch (e) {
        console.error('locations/add error:', e);
        return res.status(500).json({ ok: false, message: e.message || String(e) });
    }
}

//So sánh vị trí quét với vị trí đã lưu
async function verify(req, res) {
    try {
        const { stt_rec, latitude, longitude } = req.body || {};
        if (!stt_rec || typeof latitude !== 'number' || typeof longitude !== 'number') {
            return res.status(400).json({ ok: false, message: 'Thiếu stt_rec / latitude / longitude' });
        }

        const pool = await sql.connect(config);
        const r = pool.request();
        r.input('stt_rec', sql.NVarChar(36), stt_rec);
        const rs = await r.query(`
      SELECT TOP 1 so_ct,lat, lng
      FROM dbo.UserLocations
      WHERE stt_rec = @stt_rec
      ORDER BY captured_at DESC
    `);

        if (!rs.recordset.length) {
            return res.status(404).json({ ok: false, message: 'Không tìm thấy vị trí đã lưu' });
        }

        const saved = rs.recordset[0];
        // Haversine — khoảng cách (m)
        const toRad = (deg) => (deg * Math.PI) / 180;
        const R = 6371000; // m
        const dLat = toRad(latitude - saved.lat);
        const dLng = toRad(longitude - saved.lng);
        const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(saved.lat)) * Math.cos(toRad(latitude)) * Math.sin(dLng / 2) ** 2;
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const distance_m = R * c;

        return res.json({
            ok: true,
            so_ct: saved.so_ct,
            distance_m,
            saved: { lat: saved.lat, lng: saved.lng },
            scanned: { lat: latitude, lng: longitude },
        });
    } catch (e) {
        console.error('locations/verify error:', e);
        return res.status(500).json({ ok: false, message: e.message || String(e) });
    }
}

//Lấy qr_url/so_ct mới nhất theo stt_rec
async function of(req, res) {
    try {
        const { stt_rec } = req.params;
        if (!stt_rec) return res.status(400).json({ ok: false, message: 'Missing stt_rec' });

        const pool = await sql.connect(config);
        const r = pool.request();
        r.input('stt_rec', sql.NVarChar(36), String(stt_rec));

        // Lấy bản ghi mới nhất theo stt_rec
        const rs = await r.query(`
      SELECT TOP 1 so_ct, qr_url
      FROM dbo.UserLocations
      WHERE stt_rec = @stt_rec
      ORDER BY captured_at DESC
    `);

        if (!rs.recordset.length) {
            return res.json({ ok: false, message: 'Not found' });
        }
        const row = rs.recordset[0];
        return res.json({ ok: true, data: { so_ct: row.so_ct, qr_url: row.qr_url } });
    } catch (e) {
        console.error('locations/of error:', e);
        return res.status(500).json({ ok: false, message: e.message || String(e) });
    }
}
module.exports = { add, verify, of, removeByRec };
