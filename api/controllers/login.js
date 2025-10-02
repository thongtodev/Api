'use strict';

const sql = require('mssql');
const config = require('../db');

async function queryUsers(username, password, res) {
    try {
        const pool = await sql.connect(config);

        if (!username || !password) {
            return res.status(400).json({ error: 'Vui lòng nhập username và password' });
        }

        const request = pool.request();
        request.input('username', sql.VarChar, username.trim());
        request.input('password', sql.VarChar, password.trim());

        const query = `
            SELECT user_id, user_name, ma_dvcs
            FROM userinfo
            WHERE user_name = @username
              AND mat_khau = @password
        `;

        const result = await request.query(query);

        if (result.recordset.length === 0) {
            return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu' });
        }
        
        const user = result.recordset[0];

        res.json({
            success: true,
            user_id: user.user_id,
            user_name: user.user_name,
            ma_dvcs: user.ma_dvcs
        });

    } catch (err) {
        console.error('❌ Lỗi truy vấn userinfo:', err);
        res.status(500).json({ error: err.message });
    }
}

module.exports = {
    login: (req, res) => {
        const { username, password } = req.body;
        return queryUsers(username, password, res);
    }
};
