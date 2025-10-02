'use strict';

const sql = require('mssql');
const config = require('../db');

module.exports = {
    register: async (req, res) => {
        try {
            const { user_id, ma_dvcs, device } = req.body || {};
            if (!user_id || !device) {
                return res.status(400).json({ error: 'Thiếu user_id hoặc device' });
            }

            const pool = await sql.connect(config);

            const chk = await pool.request()
                .input('user_id', sql.Int, user_id)
                .input('android_id', sql.NVarChar, device.androidId || null)
                .query(`
                    SELECT id FROM dbo.user_devices
                    WHERE user_id = @user_id AND android_id = @android_id
                `);

            const reqUp = pool.request()
                .input('user_id', sql.Int, user_id)
                .input('ma_dvcs', sql.NVarChar, ma_dvcs || null)
                .input('unique_id', sql.NVarChar, device.uniqueId || null)
                .input('android_id', sql.NVarChar, device.androidId || null)
                .input('device_id', sql.NVarChar, device.deviceId || null)
                .input('brand', sql.NVarChar, device.brand || null)
                .input('model', sql.NVarChar, device.model || null)
                .input('system_name', sql.NVarChar, device.systemName || null)
                .input('system_version', sql.NVarChar, device.systemVersion || null)
                .input('app_version', sql.NVarChar, device.appVersion || null)
                .input('readable_ver', sql.NVarChar, device.readableVersion || null)
                .input('device_name', sql.NVarChar, device.deviceName || null)
                .input('is_emulator', sql.Bit, !!device.isEmulator)
                .input('build_number', sql.NVarChar, device.appBuildNumber || null)
                .input('logged_at', sql.DateTime2, device.loggedAt ? new Date(device.loggedAt) : new Date());

            if (chk.recordset.length > 0) {
                const id = chk.recordset[0].id;
                await reqUp.input('id', sql.Int, id).query(`
                    UPDATE dbo.user_devices SET
                      ma_dvcs = @ma_dvcs,
                      unique_id = @unique_id,
                      device_id = @device_id,
                      brand = @brand,
                      model = @model,
                      system_name = @system_name,
                      system_version = @system_version,
                      app_version = @app_version,
                      readable_version = @readable_ver,
                      device_name = @device_name,
                      is_emulator = @is_emulator,
                      app_build_number = @build_number,
                      logged_at = @logged_at
                    WHERE id = @id
                `);
                return res.json({ success: true, mode: 'updated', id });
            } else {
                const ins = await reqUp.query(`
                    INSERT INTO dbo.user_devices (
                      user_id, ma_dvcs, unique_id, android_id, device_id, brand, model,
                      system_name, system_version, app_version, readable_version,
                      device_name, is_emulator, app_build_number, logged_at
                    )
                    OUTPUT inserted.id
                    VALUES (
                      @user_id, @ma_dvcs, @unique_id, @android_id, @device_id, @brand, @model,
                      @system_name, @system_version, @app_version, @readable_ver,
                      @device_name, @is_emulator, @build_number, @logged_at
                    )
                `);
                return res.json({ success: true, mode: 'inserted', id: ins.recordset[0].id });
            }
        } catch (err) {
            console.error('❌ register device error:', err);
            res.status(500).json({ error: err.message });
        }
    }
};
