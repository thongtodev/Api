// 📁 HDDKMHComponent.js
import React from 'react';
import DataComponent from '../API/DataComponent';
import AddComponent from './AddComponent';
import AddReportComponent from './AddReportComponent';

class HDDKMHComponent extends React.Component {
    state = {
        DataTable: 'v_ph92',
        table: 'ph92',
        detailTable: 'ct92',
        ma_dvcs: '00017',
        xmlTableConfig: '',
        xmlMain: '',
        xmlDetail: '',
        data: [],
        loading: true,
        error: null,
        showAddForm: false,
        editData: null,
        showEditForm: false,
        showViewForm: false,
        viewData: null,
        xmlVoucher: '',
        pinTopSttRec: null,
    };

    componentDidMount() {
        this.loadXML();
        this.loadData();
    }

    loadXML = () => {
        fetch('/xml/HoaDonDangKyMonHoc.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlTableConfig: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML bảng: ' + err }));

        fetch('/xml/HDDKMHDetail.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlDetail: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML detail: ' + err }));

        fetch('/xml/HDDKMHMain.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlMain: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML bảng: ' + err }));

        fetch('/xml/voucher.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlVoucher: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML voucher: ' + err }));
    };

    loadData = () => {
        const { DataTable, ma_dvcs, pinTopSttRec } = this.state;
        this.setState({ loading: true });

        const apiUrl = `http://localhost:1433/loadAll?table=${DataTable}&ma_dvcs=${ma_dvcs}`;
        fetch(apiUrl)
            .then(res => res.json())
            .then(data => {
                let arranged = Array.isArray(data) ? [...data] : [];

                if (pinTopSttRec) {
                    const idx = arranged.findIndex(r => r.stt_rec === pinTopSttRec);
                    if (idx > 0) {
                        const [item] = arranged.splice(idx, 1);
                        arranged = [item, ...arranged];
                    }
                }

                this.setState({ data: arranged, loading: false });
            })
            .catch(err => this.setState({ error: '❌ Lỗi load API: ' + err, loading: false }));
    };


    //Add
    handleAdd = () => {
        this.setState({ showAddForm: true });
    };

    handleCloseForm = () => {
        this.setState({ showAddForm: false });
    };

    //View
    handleView = (row) => {
        console.log('🔍 Xem dòng:', row);
        this.setState({ viewData: row, showViewForm: true });
    };

    handleCloseViewForm = () => this.setState({ showViewForm: false, viewData: null });

    //Delete
    handleDelete = async (row) => {
        const ok = await this.checkBeforeAction(row, 'Delete');
        if (!ok) return;

        if (!window.confirm('❓ Bạn có chắc chắn muốn xoá không?')) return;

        try {
            const res = await fetch('http://localhost:1433/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    table: this.state.table,
                    key_column: 'stt_rec',
                    key_value: row.stt_rec
                })
            });


            if (!res.ok) throw new Error('❌ Xoá thất bại');
            alert('✅ Xoá thành công!');


            const res1 = await fetch('http://localhost:1433/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    table: this.state.detailTable,
                    key_column: 'stt_rec',
                    key_value: row.stt_rec
                })
            });
            if (!res1.ok) throw new Error('❌ Xoá thất bại');
            alert('✅ Xoá thành công!');
            this.loadData();
        } catch (err) {
            alert('❌ Lỗi khi xoá: ' + err.message);
        }
    };

    checkBeforeAction = async (row, action) => {
        try {
            const res = await fetch('http://localhost:1433/checkS92', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    stt_rec: row.stt_rec,
                    action: action,
                    user_id: 1
                })
            });

            const result = await res.json();
            if (result.message) {
                alert('⚠️ ' + result.message);
                return false;
            }

            return true;
        } catch (err) {
            alert('❌ Lỗi kiểm tra dữ liệu: ' + err.message);
            return false;
        }
    };

    //Edit
    handleEdit = async (row) => {
        const ok = await this.checkBeforeAction(row, 'Edit');
        if (!ok) return;

        this.setState({ editData: row, showEditForm: true });
    };

    handleCloseEditForm = () => this.setState({ showEditForm: false, editData: null });



    render() {
        const {
            xmlTableConfig, xmlFormConfig, data, loading, error,
            showAddForm, table, ma_dvcs, showEditForm, editData,
            showViewForm, viewData, xmlMain, xmlDetail, xmlVoucher
        } = this.state;

        console.log('📦 Data:', data);
        const renderAddReportComponent = (isEdit = false, isView = false, data = null) => (
            <AddReportComponent
                title='Chi tiết'
                xmlMain={xmlMain}
                xmlDetail={xmlDetail}
                xmlVoucher={xmlVoucher}
                table={table}
                ma_dvcs={ma_dvcs}
                onClose={isView ? this.handleCloseViewForm : this.handleCloseEditForm}
                onSuccess={(record) => {
                    this.setState(
                        { pinTopSttRec: record?.stt_rec || this.state.pinTopSttRec },
                        () => this.loadData()
                    );
                }}

                editData={data}
                isEdit={isEdit}
                isView={isView}
                excludedFields={['ma_khoa', 'ten_khoa', 'ten_sinhvien', 'ma_sinhvien', 'ten_monhoc', 'ma_monhoc']}
                ma_dm='HoaDonDangKiMonHoc'
                mainTable="ph92"
                detailTable="ct92"
                viewmainTable="v_ph92"
                viewdetailTable="v_ct92"
                sumFieldMappings={[
                    { detailField: 'so_tinchi', mainField: 't_so_tc' },
                    { detailField: 'tt_nt', mainField: 't_tien_nt' },
                    { detailField: 'tt', mainField: 't_tien' }
                ]}
            />
        );

        return (
            <>
                <h1>Hóa đơn đăng ký môn học</h1>
                <AddComponent
                    title='Chi tiết'
                    onAdd={this.handleAdd}
                    onCloseForm={this.handleCloseForm}
                    onSuccess={(record) => {
                        this.setState(
                            { pinTopSttRec: record?.stt_rec || this.state.pinTopSttRec },
                            () => this.loadData()
                        );
                    }}

                    showAddForm={showAddForm}
                    table={table}
                    ma_dvcs={ma_dvcs}
                    excludedFields={['ma_khoa', 'ten_khoa', 'ten_sinhvien', 'ma_sinhvien', 'ten_monhoc', 'ma_monhoc']}
                    ma_dm='HoaDonDangKiMonHoc'
                    xmlMain={xmlMain}
                    xmlDetail={xmlDetail}
                    xmlVoucher={xmlVoucher}
                    mainTable="ph92"
                    detailTable="ct92"
                    sumFieldMappings={[
                        { detailField: 'so_tinchi', mainField: 't_so_tc' },
                        { detailField: 'tt_nt', mainField: 't_tien_nt' },
                        { detailField: 'tt', mainField: 't_tien' }
                    ]}
                />
                <DataComponent
                    xmlConfig={xmlTableConfig}
                    data={data}
                    onEdit={this.handleEdit}
                    onView={this.handleView}
                    onDelete={this.handleDelete}
                />

                {showEditForm && renderAddReportComponent(true, false, editData)}
                {showViewForm && renderAddReportComponent(false, true, viewData)}

            </>
        );
    }
}

export default HDDKMHComponent;
