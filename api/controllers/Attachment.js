// api/controllers/attachments.js
const sql = require('mssql');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const config = require('../db');

// Thư mục gốc để lưu file đính kèm
const ATTACH_ROOT =
    process.env.UPLOAD_ROOT_ATTACH ||
    path.join(__dirname, '../../uploads/attachments');

// chống path traversal và ký tự lạ
function sanitizeName(s) {
    return String(s || '')
        .replace(/[\\/:*?"<>|#%{}\[\]\$!`&+;=@"\s]/g, '_')
        .slice(0, 240);
}

function ensureSubdir(stt_rec) {
    const safe = sanitizeName(stt_rec || 'unknown');
    return {
        absDir: path.join(ATTACH_ROOT, safe),
        urlDir: `/uploads/attachments/${safe}`,
    };
}

// ===== Helpers xoá thư mục =====

// Thư mục rỗng thì xoá (dùng sau khi xoá 1 file)
async function removeDirIfEmpty(stt_rec) {
    const { absDir } = ensureSubdir(stt_rec);
    try {
        const items = await fsp.readdir(absDir);
        if (!items || items.length === 0) {
            await fsp.rmdir(absDir);
        }
    } catch (e) {
        // ENOENT = không tồn tại -> bỏ qua
        if (!e || e.code !== 'ENOENT') throw e;
    }
}

// Xoá cả thư mục (đệ quy) — dùng khi xoá phiếu
async function removeDirForce(stt_rec) {
    const { absDir } = ensureSubdir(stt_rec);
    await fsp.rm(absDir, { recursive: true, force: true });
}

// ===== Multer: upload động theo stt_rec =====
const multer = require('multer');
const storage = multer.diskStorage({
    destination: async (req, file, cb) => {
        try {
            const stt_rec = req.body.stt_rec || req.query.stt_rec;
            if (!stt_rec) return cb(new Error('Missing stt_rec'));
            const { absDir } = ensureSubdir(stt_rec);
            await fsp.mkdir(absDir, { recursive: true });
            cb(null, absDir);
        } catch (e) {
            cb(e);
        }
    },
    filename: (req, file, cb) => {
        const original = file.originalname || 'file';
        const safeName = sanitizeName(original);
        const ts = Date.now(); // tránh trùng
        const out = `${ts}__${safeName}`;
        cb(null, out);
    },
});
const upload = multer({ storage });

/** POST /attachments/upload  (multipart/form-data)
 *  fields: stt_rec, files[]
 */
async function uploadFiles(req, res) {
    try {
        const stt_rec = req.body.stt_rec || req.query.stt_rec;
        if (!stt_rec)
            return res.status(400).json({ ok: false, message: 'Missing stt_rec' });

        const files = req.files || [];
        if (!files.length) return res.json({ ok: true, data: [] });

        const pool = await sql.connect(config);
        const inserted = [];

        for (const f of files) {
            const { urlDir } = ensureSubdir(stt_rec);
            const file_name = f.filename;
            const file_path = `${urlDir}/${file_name}`; // URL để client mở
            const mime_type = f.mimetype || null;
            const size_bytes = f.size || null;

            await pool
                .request()
                .input('stt_rec', sql.NVarChar(36), String(stt_rec))
                .input('file_name', sql.NVarChar(255), file_name)
                .input('file_path', sql.NVarChar(400), file_path)
                .input('mime_type', sql.NVarChar(100), mime_type)
                .input('size_bytes', sql.BigInt, size_bytes)
                .query(`
          INSERT INTO dbo.Attachments(stt_rec, file_name, file_path, mime_type, size_bytes)
          VALUES(@stt_rec, @file_name, @file_path, @mime_type, @size_bytes);
        `);

            inserted.push({ file_name, file_path, mime_type, size: size_bytes });
        }

        return res.json({ ok: true, data: inserted });
    } catch (e) {
        console.error('attachments/upload error:', e);
        return res
            .status(500)
            .json({ ok: false, message: e.message || String(e) });
    }
}

/** GET /attachments/list?stt_rec=... */
async function listByRec(req, res) {
    try {
        const { stt_rec } = req.query;
        if (!stt_rec)
            return res.status(400).json({ ok: false, message: 'Missing stt_rec' });

        const pool = await sql.connect(config);
        const rs = await pool
            .request()
            .input('stt_rec', sql.NVarChar(36), String(stt_rec))
            .query(`
        SELECT id, stt_rec, file_name, file_path, mime_type, size_bytes AS size, created_at
        FROM dbo.Attachments
        WHERE stt_rec = @stt_rec
        ORDER BY created_at DESC, id DESC
      `);

        return res.json({ ok: true, data: rs.recordset || [] });
    } catch (e) {
        console.error('attachments/list error:', e);
        return res
            .status(500)
            .json({ ok: false, message: e.message || String(e) });
    }
}

/** POST /attachments/delete { id }
 *  Xoá 1 file: xoá DB + file vật lý; nếu thư mục rỗng thì xoá luôn
 */
async function removeOne(req, res) {
    try {
        const { id } = req.body || {};
        if (!id) return res.status(400).json({ ok: false, message: 'Missing id' });

        const pool = await sql.connect(config);

        // lấy info trước
        const rs = await pool
            .request()
            .input('id', sql.Int, Number(id))
            .query(
                `SELECT TOP 1 stt_rec, file_name, file_path FROM dbo.Attachments WHERE id = @id`
            );
        if (!rs.recordset.length)
            return res.json({ ok: false, message: 'Not found' });

        const row = rs.recordset[0];
        const safeRec = sanitizeName(row.stt_rec);

        // xóa DB trước
        await pool
            .request()
            .input('id', sql.Int, Number(id))
            .query(`DELETE FROM dbo.Attachments WHERE id = @id`);

        // xóa file vật lý
        const fileAbs = path.join(ATTACH_ROOT, safeRec, row.file_name);
        try {
            await fsp.unlink(fileAbs);
        } catch (e) {
            // cho qua nếu không tồn tại
            if (!e || e.code !== 'ENOENT') throw e;
        }

        // nếu thư mục trống thì xoá
        await removeDirIfEmpty(safeRec);

        return res.json({ ok: true, deleted: id, file: row.file_name });
    } catch (e) {
        console.error('attachments/delete error:', e);
        return res
            .status(500)
            .json({ ok: false, message: e.message || String(e) });
    }
}

/** POST /attachments/purge { stt_rec }
 *  Xoá HẲN 1 phiếu: xoá toàn bộ DB + xoá luôn cả thư mục uploads/attachments/<stt_rec>
 */
async function removeAllByRec(req, res) {
    try {
        const { stt_rec } = req.body || {};
        if (!stt_rec)
            return res.status(400).json({ ok: false, message: 'Missing stt_rec' });

        const pool = await sql.connect(config);

        // (tuỳ chọn) lấy danh sách trước khi xoá để trả về
        const before = await pool
            .request()
            .input('stt_rec', sql.NVarChar(50), String(stt_rec))
            .query(
                `SELECT id, file_name FROM dbo.Attachments WHERE stt_rec = @stt_rec`
            );

        // Xoá DB
        await pool
            .request()
            .input('stt_rec', sql.NVarChar(50), String(stt_rec))
            .query(`DELETE FROM dbo.Attachments WHERE stt_rec = @stt_rec`);

        // Xoá cả thư mục (đệ quy)
        await removeDirForce(stt_rec);

        return res.json({
            ok: true,
            purged: stt_rec,
            removed_count: before.recordset.length,
            removed_files: before.recordset.map((r) => r.file_name),
        });
    } catch (e) {
        console.error('attachments/purge error:', e);
        return res
            .status(500)
            .json({ ok: false, message: e.message || String(e) });
    }
}

module.exports = {
    upload,
    uploadFiles,
    listByRec,
    removeOne,
    removeAllByRec,
    ATTACH_ROOT,
};
