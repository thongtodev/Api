'use strict';

const sql = require('mssql');
const config = require('../db');

// Hàm dùng chung để gọi stored procedure
async function executeProcedure(procName, params, res) {
    try {
        console.log(`🚩 [GET] Gọi thủ tục ${procName}. Tham số:`, params);

        const pool = await sql.connect(config);
        const request = pool.request();

        // Duyệt qua các param và thêm vào request
        for (const { name, type, value } of params) {
            request.input(name, type, value);
        }


        const query = `EXEC [${procName}] ${params.map(p => `@${p.name}`).join(', ')}`;
        console.log(query)
        const result = await request.query(query);

        res.json(result.recordset);
    } catch (err) {
        console.error(`❌ Lỗi khi gọi thủ tục ${procName}:`, err);
        res.status(500).json({ error: err.message });
    }
}

module.exports = {

    get: (req, res) => {
        const { proc, nam_hoc, hoc_ky, ma_sinhvien, ma_khoa, ds_ma_dvcs } = req.query;

        return executeProcedure(proc, [
            { name: 'nam_hoc', type: sql.Int, value: parseInt(nam_hoc) },
            { name: 'hoc_ky', type: sql.Int, value: parseInt(hoc_ky) },
            { name: 'ma_sinhvien', type: sql.VarChar, value: ma_sinhvien },
            { name: 'ma_khoa', type: sql.VarChar, value: ma_khoa },
            { name: 'ds_ma_dvcs', type: sql.VarChar, value: ds_ma_dvcs },
        ], res);
    }
};
