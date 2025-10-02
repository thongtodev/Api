'use strict';

const sql = require('mssql');
const config = require('../db');

// Query có lọc status
async function queryWithStatus(tableName, ma_dvcs, res) {
    try {
        console.log(`📥 [GET] /load | table: ${tableName} | ma_dvcs: ${ma_dvcs} | status = 1`);

        const pool = await sql.connect(config);
        const query = `SELECT * FROM [${tableName}] WHERE status = 1 AND ma_dvcs = @ma_dvcs`;

        const result = await pool
            .request()
            .input('ma_dvcs', sql.VarChar, ma_dvcs)
            .query(query);

        res.json(result.recordset);
    } catch (err) {
        console.error('❌ Lỗi truy vấn có lọc status:', err);
        res.status(500).json({ error: err.message });
    }
}

// Query không lọc status
async function queryAll(tableName, ma_dvcs, res) {
    try {
        console.log(`📥 [GET] /loadAll | table: ${tableName} | ma_dvcs: ${ma_dvcs} | tất cả bản ghi`);

        const pool = await sql.connect(config);
        const query = `SELECT * FROM [${tableName}] WHERE ma_dvcs = @ma_dvcs ORDER BY so_ct`;

        const result = await pool
            .request()
            .input('ma_dvcs', sql.VarChar, ma_dvcs)
            .query(query);

        res.json(result.recordset);
    } catch (err) {
        console.error('❌ Lỗi truy vấn không lọc status:', err);
        res.status(500).json({ error: err.message });
    }
}

module.exports = {
    load: (req, res) => {
        const { table, ma_dvcs } = req.query;
        if (!table || !ma_dvcs)
            return res.status(400).json({ error: 'Thiếu "table" hoặc "ma_dvcs"' });

        return queryWithStatus(table, ma_dvcs, res);
    },

    loadAll: (req, res) => {
        const { table, ma_dvcs } = req.query;
        if (!table || !ma_dvcs)
            return res.status(400).json({ error: 'Thiếu "table" hoặc "ma_dvcs"' });

        return queryAll(table, ma_dvcs, res);
    }
};
