// 📁 controllers/Department.js
'use strict';

const sql = require('mssql');
const config = require('../db');

async function executeProcedure(procName, params, res) {
    try {
        console.log(`🚩 [EXEC] ${procName} - Params:`, params);

        const pool = await sql.connect(config);
        const request = pool.request();

        for (const { name, type, value } of params) {
            request.input(name, type, value);
        }

        const result = await request.execute(procName);

        res.json({
            message: result.recordsets[0][0]?.msg || '',
            warning: result.recordsets[0][0]?.warning || '',
            data: result.recordsets[1] || []
        });
    } catch (err) {
        console.error(`❌ Lỗi khi gọi ${procName}:`, err);
        res.status(500).json({ error: err.message });
    }
}

module.exports = {
    CheckDataDepartment: (req, res) => {
        const { khoa_id, action, user_id } = req.body;

        return executeProcedure('wsp_CheckDataDepartment', [
            { name: 'khoa_id', type: sql.VarChar(50), value: khoa_id },
            { name: 'action', type: sql.VarChar(50), value: action },
            { name: 'user_id', type: sql.Numeric(5, 0), value: user_id },
        ], res);
    },

    CheckDataStudent: (req, res) => {
        const { sinhvien_id, action, user_id } = req.body;

        return executeProcedure('wsp_CheckDataStudent', [
            { name: 'sinhvien_id', type: sql.VarChar(50), value: sinhvien_id },
            { name: 'action', type: sql.VarChar(50), value: action },
            { name: 'user_id', type: sql.Numeric(5, 0), value: user_id },
        ], res);
    },

    CheckDataSubject: (req, res) => {
        const { monhoc_id, action, user_id } = req.body;

        return executeProcedure('wsp_CheckDataSubject', [
            { name: 'monhoc_id', type: sql.VarChar(50), value: monhoc_id },
            { name: 'action', type: sql.VarChar(50), value: action },
            { name: 'user_id', type: sql.Numeric(5, 0), value: user_id },
        ], res);
    },

    CheckS92: (req, res) => {
        const { stt_rec, action, user_id } = req.body;

        return executeProcedure('wsp_CheckDataS92', [
            { name: 'stt_rec', type: sql.VarChar(50), value: stt_rec },
            { name: 'action', type: sql.VarChar(50), value: action },
            { name: 'user_id', type: sql.Numeric(5, 0), value: user_id },
        ], res);
    }
};
