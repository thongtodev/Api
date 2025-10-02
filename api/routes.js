'use strict';

const express = require('express'); // thêm để dùng express.json() tại các route cần body

module.exports = function (app) {
    const studentCtrl = require('./controllers/Student');
    const fieldCtrl = require('./controllers/GetField');
    const loadCtrl = require('./controllers/Load');
    const tableCtrl = require('./controllers/Table');
    const checktrl = require('./controllers/Check');
    const loginCtrl = require('./controllers/login');
    const devicesCtrl = require('./controllers/devices');
    const locationCtrl = require('./controllers/Location');
    const pushCtrl = require('./controllers/push');
    const attachmentsCtrl = require('./controllers/Attachment'); // đảm bảo tên file trùng khớp

    // Students / Fields
    app.route('/students').get(studentCtrl.get);
    app.route('/fields/SV').get(fieldCtrl.getSV);
    app.route('/fields/KHOA').get(fieldCtrl.getKhoa);
    app.route('/fields/MH').get(fieldCtrl.getMonhoc);
    app.route('/fields/DVCS').get(fieldCtrl.getDVCS);

    // Load / Table ops
    app.route('/load').get(loadCtrl.load);
    app.route('/loadAll').get(loadCtrl.loadAll);
    app.route('/generate').post(tableCtrl.GenerateCode);
    app.route('/generateMaqs').post(tableCtrl.GenerateMaqs);
    app.route('/post').post(tableCtrl.PostTable);
    app.route('/update').post(tableCtrl.UpdateTable);
    app.route('/delete').post(tableCtrl.DeleteTable);

    // Checks
    app.route('/checkDepartment').post(checktrl.CheckDataDepartment);
    app.route('/checkStudent').post(checktrl.CheckDataStudent);
    app.route('/checkSubject').post(checktrl.CheckDataSubject);
    app.route('/checkS92').post(checktrl.CheckS92);
    app.route('/checkDup').post(tableCtrl.CheckID);

    // Voucher helpers
    app.route('/getmact').post(tableCtrl.GetMaCt);
    app.route('/defaultVoucher').post(tableCtrl.DefaultVoucher);
    app.route('/reportTable').post(tableCtrl.ReportTable);
    app.route('/LoadReportTable').post(tableCtrl.LoadReportTable);
    app.route('/getDetailSttDong').post(tableCtrl.GetDetailSttDong);

    // Auth / Devices / Push
    app.route('/login').post(loginCtrl.login);
    app.route('/devices/register').post(devicesCtrl.register);
    app.route('/push/notify').post(pushCtrl.notify);
    app.route('/push/notifyUser').post(pushCtrl.notifyUser);
    app.route('/push/broadcast').post(pushCtrl.broadcast);
    app.route('/deviceTokens/register').post(tableCtrl.DeviceTokensRegister);
    app.route('/deviceTokens/remove').post(tableCtrl.DeviceTokensRemove);
    app.route('/deviceTokens/byUser').post(tableCtrl.DeviceTokensByUser);

    // Location (QR-style)
    app.route('/locations/add').post(locationCtrl.add);
    app.route('/locations/verify').post(locationCtrl.verify);
    app.get('/locations/of/:stt_rec', locationCtrl.of);
    app.route('/locations/delete').post(locationCtrl.removeByRec);

    // Attachments (đính kèm)
    // field form-data: "files" (array), kèm "stt_rec"
    app.post('/attachments/upload', attachmentsCtrl.upload.array('files', 20), attachmentsCtrl.uploadFiles);
    app.get('/attachments/list', attachmentsCtrl.listByRec);

    // Xoá 1 file theo id: xoá DB + file, nếu thư mục rỗng thì xoá luôn
    app.post('/attachments/delete', express.json(), attachmentsCtrl.removeOne);

    // Xoá HẲN 1 phiếu theo stt_rec: xoá DB + xoá toàn bộ thư mục uploads/attachments/<stt_rec>
    app.post('/attachments/purge', express.json(), attachmentsCtrl.removeAllByRec);

    // Health
    app.get('/health', (req, res) => res.send('OK'));
};
