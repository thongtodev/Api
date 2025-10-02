// 📁 SubjectComponent.js
import React from 'react';
import DataComponent from '../API/DataComponent';
import FunctionComponent from '../List/FunctionComponent';
import AddFormComponent from './AddFormComponent';

class SubjectComponent extends React.Component {
    state = {
        DataTable: 'v_dmmonhoc',
        table: 'dmmonhoc',
        primaryKey: 'monhoc_id',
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
        fetch('/xml/Subject.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlTableConfig: xml }))
            .catch(err => this.setState({ error: '❌ Lỗi load XML bảng: ' + err }));

        fetch('/xml/SubjectForm.xml')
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

    /** Lấy lại bản ghi đầy đủ từ VIEW theo primaryKey (ưu tiên filter theo PK, fallback load all) */
    fetchFullRowById = async (id) => {
        const { DataTable, ma_dvcs, primaryKey } = this.state;

        // 1) Thử gọi có filter theo PK (nếu backend hỗ trợ)
        try {
            const url = `http://localhost:1433/load?table=${DataTable}&ma_dvcs=${ma_dvcs}&${primaryKey}=${encodeURIComponent(id)}`;
            const res = await fetch(url);
            const arr = await res.json();
            if (Array.isArray(arr) && arr.length > 0) {
                const exact = arr.find(r => String(r[primaryKey]) === String(id));
                return exact || arr[0];
            }
        } catch (e) {
            // bỏ qua, thử fallback
        }

        // 2) Fallback: tải all rồi .find()
        try {
            const urlAll = `http://localhost:1433/load?table=${DataTable}&ma_dvcs=${ma_dvcs}`;
            const res2 = await fetch(urlAll);
            const arr2 = await res2.json();
            if (Array.isArray(arr2)) {
                const exact = arr2.find(r => String(r[primaryKey]) === String(id));
                if (exact) return exact;
            }
        } catch (e) {
            // bỏ qua
        }

        return null;
    };

    handleAddOrUpdateSuccess = async (payload) => {
        const { primaryKey } = this.state;

        if (!payload || !payload.row) {
            this.setState(
                { showAddForm: false, showEditForm: false, showViewForm: false, editData: null, viewData: null },
                this.loadData
            );
            return;
        }

        const { row } = payload;
        const id = row[primaryKey];

        const fullRow = await this.fetchFullRowById(id);
        const finalRow = fullRow || row;

        this.setState(prev => {
            const rows = Array.isArray(prev.data) ? [...prev.data] : [];
            const idx = rows.findIndex(r => String(r[primaryKey]) === String(id));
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
                    key_column: 'monhoc_id',
                    key_value: row.monhoc_id
                })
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
            const res = await fetch('http://localhost:1433/checkSubject', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    monhoc_id: row.monhoc_id,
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

    render() {
        const {
            xmlTableConfig, xmlFormConfig, data, loading, error,
            showAddForm, table, ma_dvcs, showEditForm, editData,
            showViewForm, viewData, primaryKey
        } = this.state;

        const renderAddFormComponent = (isEdit = false, isView = false, dataRow = null) => (
            <AddFormComponent
                xmlString={xmlFormConfig}
                table={table}
                ma_dvcs={ma_dvcs}
                onClose={isView ? this.handleCloseViewForm : this.handleCloseEditForm}
                onSuccess={this.handleAddOrUpdateSuccess}
                editData={dataRow}
                isEdit={isEdit}
                isView={isView}
                primaryKey={primaryKey}
                checkDuplicate={true}
                duplicateConfig={{
                    ma_dvcs: ma_dvcs,
                    ma_dm: 'subject',
                    field: 'ma_monhoc'
                }}
                duplicateCheckUrl="http://localhost:1433/checkDup"
                excludedFields={['ma_khoa', 'ten_khoa']}
            />
        );

        return (
            <>
                <h1>Danh mục môn học</h1>

                <FunctionComponent
                    xmlForm={xmlFormConfig}
                    onAdd={this.handleAdd}
                    onCloseForm={this.handleCloseForm}
                    onSuccess={this.handleAddOrUpdateSuccess}
                    showAddForm={showAddForm}
                    table={table}
                    ma_dvcs={ma_dvcs}
                    primaryKey={primaryKey}
                    duplicateConfig={{
                        ma_dvcs: ma_dvcs,
                        ma_dm: 'subject',
                        field: 'ma_monhoc'
                    }}
                    duplicateCheckUrl="http://localhost:1433/checkDup"
                    excludedFields={['ma_khoa', 'ten_khoa']}
                    ma_dm="subject"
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

export default SubjectComponent;
