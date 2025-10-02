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
        // ✅ Nếu proc trả về nhiều SELECT, sử dụng recordsets
        res.json({
            success: true,
            data: result.recordsets
        });
    } catch (err) {
        console.error(`❌ Lỗi khi gọi ${procName}:`, err);
        res.status(500).json({ error: err.message });
    }
}


module.exports = {
    PostTable: (req, res) => {
        const { table, columns, values } = req.body;

        return executeProcedure('PostTable', [
            { name: 'TableName', type: sql.NVarChar, value: table },
            { name: 'Columns', type: sql.NVarChar, value: columns },
            { name: 'Values', type: sql.NVarChar, value: values },
        ], res);
    },

    UpdateTable: (req, res) => {
        const { table, key_column, key_value, fields } = req.body;


        const updateFields = Object.entries(fields)
            .map(([key, val]) => {
                if (typeof val === 'string') {
                    return `${key} = N'${val.replace(/'/g, "''")}'`;
                } else if (val === null) {
                    return `${key} = NULL`;
                } else {
                    return `${key} = ${val}`;
                }
            })
            .join(', ');

        return executeProcedure('UpdateTable', [
            { name: 'table_name', type: sql.NVarChar, value: table },
            { name: 'key_column', type: sql.NVarChar, value: key_column },
            { name: 'key_value', type: sql.NVarChar, value: key_value },
            { name: 'update_fields', type: sql.NVarChar, value: updateFields },
        ], res);
    },

    DeleteTable: (req, res) => {
        const { table, key_column, key_value } = req.body;

        // Gọi thủ tục
        return executeProcedure('DeleteTable', [
            { name: 'table', type: sql.NVarChar, value: table },
            { name: 'keyColumn', type: sql.NVarChar, value: key_column },
            { name: 'keyValue', type: sql.NVarChar, value: key_value },
        ], res);
    },

    CheckID: (req, res) => {
        const { ma_dvcs, ma_dm, value, value_old } = req.body;
        return executeProcedure('wsp_ChkIdListExists', [
            { name: 'ma_dvcs', type: sql.NVarChar, value: ma_dvcs },
            { name: 'ma_dm', type: sql.NVarChar, value: ma_dm },
            { name: 'value', type: sql.NVarChar, value: value },
            { name: 'value_old', type: sql.NVarChar, value: value_old },
        ], res);
    },

    GenerateCode: (req, res) => {
        const { ma_dm, field_name } = req.body;
        return executeProcedure('wsp_GenerateAutoCode', [
            { name: 'ma_dm', type: sql.NVarChar, value: ma_dm },
            { name: 'field_name', type: sql.NVarChar, value: field_name },
        ], res);
    },

    GenerateMaqs: (req, res) => {
        const { table_name, qs_id } = req.body;
        return executeProcedure('wsp_GenerateMaQs', [
            { name: 'table_name', type: sql.NVarChar, value: table_name },
            { name: 'qs_id', type: sql.NVarChar, value: qs_id },
        ], res);
    },

    GetMaCt: (req, res) => {
        const { ma_dm, ma_dvcs } = req.body;
        return executeProcedure('wsp_GetMaCt', [
            { name: 'ma_dm', type: sql.NVarChar, value: ma_dm },
            { name: 'ma_dvcs', type: sql.NVarChar, value: ma_dvcs },
        ], res);
    },

    DefaultVoucher: (req, res) => {
        const { ma_dvcs, ma_ct, ngay_ct } = req.body;
        return executeProcedure('wsp_MacDinhQuyenSo', [
            { name: 'ma_dvcs', type: sql.NVarChar, value: ma_dvcs },
            { name: 'ma_ct', type: sql.NVarChar, value: ma_ct },
            { name: 'ngay_ct', type: sql.SmallDateTime, value: ngay_ct },
        ], res);
    },

    ReportTable: (req, res) => {
        const { stt_rec } = req.body;
        return executeProcedure('wsp_PostS92', [
            { name: 'stt_rec', type: sql.NVarChar, value: stt_rec }
        ], res);
    },

    LoadReportTable: (req, res) => {
        const { main_table, detail_table, stt_rec } = req.body;
        return executeProcedure('sp_LoadReportTable', [
            { name: 'main_table', type: sql.NVarChar, value: main_table },
            { name: 'detail_table', type: sql.NVarChar, value: detail_table },
            { name: 'stt_rec', type: sql.NVarChar, value: stt_rec }
        ], res);
    },

    GetDetailSttDong: (req, res) => {
        const { detail_table, stt_rec } = req.body;
        return executeProcedure('GetDetailSttDong', [
            { name: 'detail_table', type: sql.NVarChar, value: detail_table },
            { name: 'stt_rec', type: sql.NVarChar, value: stt_rec }
        ], res);
    },

    DeviceTokensRegister: (req, res) => {
        const { user_id, device_token, platform } = req.body || {};
        return executeProcedure('DeviceTokens_Upsert', [
            { name: 'user_id', type: sql.NVarChar, value: user_id || null },
            { name: 'device_token', type: sql.NVarChar, value: device_token },
            { name: 'platform', type: sql.NVarChar, value: platform || null },
        ], res);
    },

    DeviceTokensRemove: (req, res) => {
        const { device_token } = req.body || {};
        return executeProcedure('DeviceTokens_Delete', [
            { name: 'device_token', type: sql.NVarChar, value: device_token },
        ], res);
    },

    DeviceTokensByUser: (req, res) => {
        const { user_id } = req.body || {};
        return executeProcedure('DeviceTokens_ByUser', [
            { name: 'user_id', type: sql.NVarChar, value: user_id },
        ], res);
    },
};
