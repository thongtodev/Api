// 📁 PTTComponent.js
import React from 'react';
import DataComponent from '../API/DataComponent';
import AddComponent from './AddComponent';
import AddReportComponent from './AddReportComponent';

class PTTComponent extends React.Component {
    state = {
        DataTable: 'v_ph29',
        table: 'ph29',
        detailTable: 'ct29',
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
        pinTopSttRec: null, // 👈 stt_rec cần ghim lên đầu sau khi load
    };

    componentDidMount() {
        this.loadXML();
        this.loadData();
    }

    loadXML = () => {
        fetch('/xml/PhieuThuTien.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlTableConfig: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML bảng: ' + err }));

        fetch('/xml/PhieuThuTienDetail.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlDetail: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML detail: ' + err }));

        fetch('/xml/PhieuThuTienMain.xml')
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

                // 👇 Đưa record có stt_rec = pinTopSttRec lên đầu (nếu có)
                if (pinTopSttRec) {
                    const idx = arranged.findIndex(r => r.stt_rec === pinTopSttRec);
                    if (idx > 0) {
                        const [item] = arranged.splice(idx, 1);
                        arranged = [item, ...arranged];
                    }
                }

                // Nếu muốn chỉ ghim 1 lần, reset cờ ở đây:
                this.setState({ data: arranged, loading: false /*, pinTopSttRec: null*/ });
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

            if (!res.ok) throw new Error('❌ Xoá thất bại bảng chính');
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
            if (!res1.ok) throw new Error('❌ Xoá thất bại bảng phụ');
            alert('✅ Xoá thành công!');
            this.loadData();
        } catch (err) {
            alert('❌ Lỗi khi xoá: ' + err.message);
        }
    };

    //Edit
    handleEdit = async (row) => {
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
                xmlMain={xmlMain}
                xmlDetail={xmlDetail}
                xmlVoucher={xmlVoucher}
                table={table}
                ma_dvcs={ma_dvcs}
                onClose={isView ? this.handleCloseViewForm : this.handleCloseEditForm}
                // 👇 Nhận { stt_rec } từ form → set pinTopSttRec → loadData()
                onSuccess={(record) => {
                    this.setState(
                        { pinTopSttRec: record?.stt_rec || this.state.pinTopSttRec, showEditForm: false },
                        () => this.loadData()
                    );
                }}
                editData={data}
                isEdit={isEdit}
                isView={isView}
                excludedFields={['ma_khoa', 'ten_khoa', 'ten_sinhvien', 'ma_sinhvien', 'ten_monhoc', 'ma_monhoc']}
                ma_dm='PhieuThuTien'
                mainTable="ph29"
                detailTable="ct29"
                viewmainTable="v_ph29"
                viewdetailTable="v_ct29"
                sumFieldMappings={[
                    { detailField: 'tt_thu_nt', mainField: 't_tien_thu_nt' },
                    { detailField: 'tt_thu', mainField: 't_tien_thu' }
                ]}
            />
        );

        return (
            <>
                <h1>Phiếu thu tiền</h1>
                <AddComponent
                    onAdd={this.handleAdd}
                    onCloseForm={this.handleCloseForm}
                    // 👇 Nhận { stt_rec } khi thêm mới → set pinTopSttRec → loadData()
                    onSuccess={(record) => {
                        this.setState(
                            { pinTopSttRec: record?.stt_rec || this.state.pinTopSttRec, showAddForm: false },
                            () => this.loadData()
                        );
                    }}
                    showAddForm={showAddForm}
                    table={table}
                    ma_dvcs={ma_dvcs}
                    excludedFields={['ma_khoa', 'ten_khoa', 'ten_sinhvien', 'ma_sinhvien']}
                    ma_dm='PhieuThuTien'
                    xmlMain={xmlMain}
                    xmlDetail={xmlDetail}
                    xmlVoucher={xmlVoucher}
                    mainTable="ph29"
                    detailTable="ct29"
                    sumFieldMappings={[
                        { detailField: 'tt_thu_nt', mainField: 't_tien_thu_nt' },
                        { detailField: 'tt_thu', mainField: 't_tien_thu' }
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

export default PTTComponent;
