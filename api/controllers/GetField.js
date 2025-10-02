'use strict'

const sql = require('mssql');
const config = require('../db');

module.exports = {
    getSV: async (req, res) => {
        try {
            let { ma_sinhvien } = req.query;

            const pool = await sql.connect(config);
            const request = pool.request();

            let query = 'SELECT ma_sinhvien, sinhvien_id, ten_sinhvien,khoa_id,ma_khoa,ten_khoa FROM v_dmsinhvien';

            if (ma_sinhvien && ma_sinhvien.trim() !== '') {
                ma_sinhvien = `%${ma_sinhvien.trim()}%`;
                request.input('ma_sinhvien', sql.VarChar, ma_sinhvien);
                query += ' WHERE ma_sinhvien LIKE @ma_sinhvien';
            }

            const result = await request.query(query);
            res.json(result.recordset);
        } catch (err) {
            console.error('❌ Lỗi khi truy vấn SV:', err);
            res.status(500).json({ error: err.message });
        }
    },

    getKhoa: async (req, res) => {
        try {
            let { ma_khoa } = req.query;

            const pool = await sql.connect(config);
            const request = pool.request();

            let query = 'SELECT ma_khoa, khoa_id, ten_khoa FROM dmkhoa';

            if (ma_khoa && ma_khoa.trim() !== '') {
                ma_khoa = `%${ma_khoa.trim()}%`;
                request.input('ma_khoa', sql.VarChar, ma_khoa);
                query += ' WHERE ma_khoa LIKE @ma_khoa';
            }

            const result = await request.query(query);
            res.json(result.recordset);
        } catch (err) {
            console.error('❌ Lỗi khi truy vấn KHOA:', err);
            res.status(500).json({ error: err.message });
        }
    },

    getMonhoc: async (req, res) => {
        try {
            let { ma_monhoc } = req.query;

            const pool = await sql.connect(config);
            const request = pool.request();

            let query = 'SELECT ma_monhoc, monhoc_id, ten_monhoc,so_tinchi FROM dmmonhoc';

            if (ma_monhoc && ma_monhoc.trim() !== '') {
                ma_monhoc = `%${ma_monhoc.trim()}%`;
                request.input('ma_monhoc', sql.VarChar, ma_monhoc);
                query += ' WHERE ma_monhoc LIKE @ma_monhoc';
            }

            const result = await request.query(query);
            res.json(result.recordset);
        } catch (err) {
            console.error('❌ Lỗi khi truy vấn KHOA:', err);
            res.status(500).json({ error: err.message });
        }
    },

    getDVCS: async (req, res) => {
        try {
            let { ma_khoa } = req.query;

            const pool = await sql.connect(config);
            const request = pool.request();

            let query = 'SELECT * FROM dmdvcs';

            const result = await request.query(query);
            res.json(result.recordset);
        } catch (err) {
            console.error('❌ Lỗi khi truy vấn dmcs:', err);
            res.status(500).json({ error: err.message });
        }
    }


};
