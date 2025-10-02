// 📁 StudentComponent.js
import React from 'react';
import DataComponent from '../API/DataComponent';
import FunctionComponent from '../List/FunctionComponent';
import AddFormComponent from './AddFormComponent';

class StudentComponent extends React.Component {
    state = {
        DataTable: 'v_dmsinhvien',
        table: 'dmsinhvien',
        primaryKey: 'sinhvien_id',
        ma_dvcs: '00017',
        xmlTableConfig: '',
        xmlFormConfig: '',
        data: [],
        loading: true,
        error: null,
        showAddForm: false,
        editData: null,
        showEditForm: false,
        showViewForm: false,
        viewData: null,
    };

    componentDidMount() {
        this.loadXML();
        this.loadData();
    }

    loadXML = () => {
        fetch('/xml/Student.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlTableConfig: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML bảng: ' + err }));

        fetch('/xml/StudentForm.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlFormConfig: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML form: ' + err }));
    };

    loadData = () => {
        const { DataTable, ma_dvcs } = this.state;
        this.setState({ loading: true });

        const apiUrl = `http://localhost:1433/load?table=${DataTable}&ma_dvcs=${ma_dvcs}`;
        fetch(apiUrl)
            .then(res => res.json())
            .then(data => this.setState({ data, loading: false }))
            .catch(err => this.setState({ error: '❌ Lỗi load API: ' + err, loading: false }));
    };

    /**
     * Thử lấy lại 1 bản ghi đầy đủ từ VIEW theo primaryKey:
     * - Ưu tiên: endpoint hỗ trợ lọc: /load?table=view&ma_dvcs=...&<pk>=id
     * - Fallback: tải toàn bộ và .find()
     */
    fetchFullRowById = async (id) => {
        const { DataTable, ma_dvcs, primaryKey } = this.state;

        // 1) thử gọi có filter theo pk (nếu backend hỗ trợ)
        try {
            const urlWithPk = `http://localhost:1433/load?table=${DataTable}&ma_dvcs=${ma_dvcs}&${primaryKey}=${encodeURIComponent(
                id
            )}`;
            const res1 = await fetch(urlWithPk);
            const arr1 = await res1.json();
            if (Array.isArray(arr1) && arr1.length > 0) {
                // nếu trả đúng 1 bản ghi thì dùng luôn
                const exact = arr1.find((r) => String(r[primaryKey]) === String(id));
                if (exact) return exact;
                // nếu không có exact thì lấy phần tử đầu
                return arr1[0];
            }
        } catch (e) {
            // bỏ qua, thử fallback
        }

        // 2) fallback: load all rồi tìm
        try {
            const urlAll = `http://localhost:1433/load?table=${DataTable}&ma_dvcs=${ma_dvcs}`;
            const res2 = await fetch(urlAll);
            const arr2 = await res2.json();
            if (Array.isArray(arr2)) {
                const exact = arr2.find((r) => String(r[primaryKey]) === String(id));
                if (exact) return exact;
            }
        } catch (e) {
            // bỏ qua
        }

        return null; // chịu, trả null để dùng row thô từ form
    };

    /** Sau khi thêm/sửa → lấy full row theo view rồi đưa lên đầu grid */
    handleAddOrUpdateSuccess = async (payload) => {
        const { primaryKey } = this.state;

        if (!payload || !payload.row) {
            // không có payload → reload full
            this.setState(
                { showAddForm: false, showEditForm: false, showViewForm: false, editData: null, viewData: null },
                this.loadData
            );
            return;
        }

        const { row } = payload;
        const id = row[primaryKey];

        // cố gắng hydrate đủ cột từ VIEW
        const fullRow = await this.fetchFullRowById(id);
        const finalRow = fullRow || row; // nếu không lấy được thì dùng row từ form

        this.setState((prev) => {
            const rows = Array.isArray(prev.data) ? [...prev.data] : [];
            const idx = rows.findIndex((r) => String(r[primaryKey]) === String(id));
            if (idx !== -1) rows.splice(idx, 1);
            rows.unshift(finalRow);
            return {
                data: rows,
                showAddForm: false,
                showEditForm: false,
                showViewForm: false,
                editData: null,
                viewData: null,
            };
        });
    };

    handleAdd = () => this.setState({ showAddForm: true });
    handleCloseForm = () => this.setState({ showAddForm: false });

    handleEdit = async (row) => {
        const ok = await this.checkBeforeAction(row, 'Edit');
        if (!ok) return;
        this.setState({ editData: row, showEditForm: true });
    };

    handleCloseEditForm = () => this.setState({ showEditForm: false, editData: null });

    handleView = (row) => {
        this.setState({ viewData: row, showViewForm: true });
    };

    handleCloseViewForm = () => this.setState({ showViewForm: false, viewData: null });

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
                    key_column: 'sinhvien_id',
                    key_value: row.sinhvien_id,
                }),
            });

            if (!res.ok) throw new Error('❌ Xoá thất bại');
            alert('✅ Xoá thành công!');
            this.loadData();
        } catch (err) {
            alert('❌ Lỗi khi xoá: ' + err.message);
        }
    };

    checkBeforeAction = async (row, action) => {
        try {
            const res = await fetch('http://localhost:1433/checkStudent', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sinhvien_id: row.sinhvien_id,
                    action: action,
                    user_id: 1,
                }),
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

    render() {
        const {
            xmlTableConfig,
            xmlFormConfig,
            data,
            loading,
            error,
            showAddForm,
            table,
            ma_dvcs,
            showEditForm,
            editData,
            showViewForm,
            viewData,
            primaryKey,
        } = this.state;

        const renderAddFormComponent = (isEdit = false, isView = false, dataRow = null) => (
            <AddFormComponent
                xmlString={xmlFormConfig}
                table={table}
                ma_dvcs={ma_dvcs}
                onClose={isView ? this.handleCloseViewForm : this.handleCloseEditForm}
                onSuccess={this.handleAddOrUpdateSuccess}   // ⬅️ dùng handler mới
                editData={dataRow}
                isEdit={isEdit}
                isView={isView}
                primaryKey={primaryKey}
                checkDuplicate={true}
                duplicateConfig={{
                    ma_dvcs: ma_dvcs,
                    ma_dm: 'student',
                    field: 'ma_sinhvien',
                }}
                duplicateCheckUrl="http://localhost:1433/checkDup"
                excludedFields={['ma_khoa']}
            />
        );

        return (
            <>
                <h1>Danh mục sinh viên</h1>

                <FunctionComponent
                    xmlForm={xmlFormConfig}
                    onAdd={this.handleAdd}
                    onCloseForm={this.handleCloseForm}
                    onSuccess={this.handleAddOrUpdateSuccess} // ⬅️ để thêm mới cũng hydrate rồi unshift
                    showAddForm={showAddForm}
                    table={table}
                    ma_dvcs={ma_dvcs}
                    primaryKey={primaryKey}
                    duplicateConfig={{
                        ma_dvcs: ma_dvcs,
                        ma_dm: 'student',
                        field: 'ma_sinhvien',
                    }}
                    duplicateCheckUrl="http://localhost:1433/checkDup"
                    defaultExtraFields={{ sinhvien_yn: 1 }}
                    excludedFields={['ma_khoa', 'ten_khoa']}
                    ma_dm="student"
                />

                <DataComponent
                    xmlConfig={xmlTableConfig}
                    data={data}
                    loading={loading}
                    error={error}
                    onEdit={this.handleEdit}
                    onView={this.handleView}
                    onDelete={this.handleDelete}
                />

                {showEditForm && renderAddFormComponent(true, false, editData)}
                {showViewForm && renderAddFormComponent(false, true, viewData)}
            </>
        );
    }
}

export default StudentComponent;
