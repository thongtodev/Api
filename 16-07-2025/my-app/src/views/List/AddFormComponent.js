// 📁 AddFormComponent.js
import React, { Component } from 'react';
import '../../styles/AddFormComponent.scss';

class AddFormComponent extends Component {
    constructor(props) {
        super(props);
        this.state = {
            fields: [],
            formData: {},
            suggestions: [],
            activeSuggestField: ''
        };
    }

    selfGeneratedGuid = () =>
        'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });

    removeDiacritics = str => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    componentDidMount = async () => {
        const { xmlString, isEdit, isView, editData } = this.props;
        if (!xmlString) return;

        const parser = new DOMParser();
        const xml = parser.parseFromString(xmlString, 'text/xml');
        const fieldElements = xml.getElementsByTagName('field');

        const fields = Array.from(fieldElements).map(field => {
            const label = field.getElementsByTagName('label')[0]?.textContent || '';
            const name = field.getElementsByTagName('name')[0]?.textContent || '';
            const type = field.getElementsByTagName('type')[0]?.textContent || 'text';
            const readonly = field.getElementsByTagName('readonly')[0]?.textContent === 'true';
            const required = field.getElementsByTagName('required')[0]?.textContent === 'true';
            const defaultValue = field.getElementsByTagName('default')[0]?.textContent || '';
            const allowSuggest = field.getElementsByTagName('allowSuggest')[0]?.textContent === 'true';
            const autoGenerate = field.getElementsByTagName('autoGenerate')[0]?.textContent === 'true';
            const options = [];

            if (type === 'select') {
                const optionNodes = field.getElementsByTagName('option');
                for (let i = 0; i < optionNodes.length; i++) {
                    options.push({
                        value: optionNodes[i].getAttribute('value'),
                        label: optionNodes[i].textContent
                    });
                }
            }

            return { label, name, type, readonly, required, defaultValue, options, allowSuggest, autoGenerate };
        });

        const formData = {};
        for (const field of fields) {
            const isAuto = field.autoGenerate && !isEdit && !isView;
            if (isAuto) {
                try {
                    const res = await fetch('http://localhost:1433/generate', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ma_dm: this.props.ma_dm, field_name: field.name })
                    });
                    const json = await res.json();
                    const nestedData = json.data;

                    if (Array.isArray(nestedData) && Array.isArray(nestedData[0])) {
                        formData[field.name] = nestedData[0][0]?.[field.name] || '';
                    }
                } catch (err) {
                    console.error(`❌ Lỗi lấy mã tự sinh cho ${field.name}:`, err);
                    formData[field.name] = '';
                }
            } else {
                formData[field.name] = (isEdit || isView) && editData ? editData[field.name] : field.defaultValue || '';
            }
        }

        this.setState({ fields, formData });
    };

    fetchSuggestions = async (field, value) => {
        if (!value) return this.setState({ suggestions: [], activeSuggestField: '' });

        let url = '';
        if (field === 'ma_sinhvien') {
            url = `http://localhost:1433/fields/SV?ma_sinhvien=${encodeURIComponent(value)}`;
        } else if (field === 'ma_khoa') {
            url = `http://localhost:1433/fields/KHOA?ma_khoa=${encodeURIComponent(value)}`;
        }

        try {
            const res = await fetch(url);
            const data = await res.json();
            this.setState({ suggestions: data, activeSuggestField: field });
        } catch (err) {
            console.error('❌ Lỗi lấy gợi ý:', err);
            this.setState({ suggestions: [], activeSuggestField: '' });
        }
    };

    handleSelectSuggestion = (field, item) => {
        const updates = {};
        if (field === 'ma_sinhvien') {
            updates.ma_sinhvien = item.ma_sinhvien;
            updates.ten_sinhvien = item.ten_sinhvien;
            updates.sinhvien_id = item.sinhvien_id;
        } else if (field === 'ma_khoa') {
            updates.ma_khoa = item.ma_khoa;
            updates.ten_khoa = item.ten_khoa;
            updates.khoa_id = item.khoa_id;
        }

        this.setState(prev => ({
            formData: { ...prev.formData, ...updates },
            suggestions: [],
            activeSuggestField: ''
        }));
    };

    handleChange = e => {
        const { name, value } = e.target;
        const fieldConfig = this.state.fields.find(f => f.name === name);

        this.setState(prev => ({
            formData: { ...prev.formData, [name]: value },
            activeSuggestField: name
        }));

        if (
            ['ma_khoa', 'ma_sinhvien'].includes(name) &&
            fieldConfig?.allowSuggest
        ) {
            this.fetchSuggestions(name, value);
        } else {
            this.setState({ suggestions: [], activeSuggestField: '' });
        }
    };

    checkDup = async ({ ma_dvcs, ma_dm, value, value_old }) => {
        const apiurl = this.props.duplicateCheckUrl;
        try {
            const res = await fetch(apiurl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ma_dvcs, ma_dm, value, value_old })
            });

            const result = await res.json();
            return result?.data?.[0]?.[0]?.val === 1;
        } catch (err) {
            console.error('❌ Lỗi kiểm tra mã trùng:', err);
            return true;
        }
    };

    handleSubmit = async e => {
        e.preventDefault();
        const { fields, formData } = this.state;
        const {
            excludedFields = [],
            table,
            onClose,
            onSuccess,
            isEdit,
            editData,
            ma_dvcs,
            primaryKey,
            checkDuplicate,
            duplicateConfig,
            defaultExtraFields = {}
        } = this.props;

        for (let field of fields) {
            if (field.required && String(formData[field.name] ?? '').trim() === '') {
                alert(`⚠️ Trường "${field.label}" không được để trống.`);
                return;
            }
        }

        const maField = fields.find(f => f.label?.toLowerCase().includes('mã'))?.name;
        const tenField = fields.find(f => f.label?.toLowerCase().includes('tên'))?.name;
        const search = this.removeDiacritics(
            `${String(formData[maField] ?? '')} ${String(formData[tenField] ?? '')}`.trim()
        );

        if (isEdit) {
            const key_column = primaryKey;
            const key_value = editData[key_column];
            const { [key_column]: _, ...updateFields } = formData;

            const validFieldNames = fields.map(f => f.name);
            Object.keys(updateFields).forEach(key => {
                if (!validFieldNames.includes(key)) delete updateFields[key];
            });
            excludedFields.forEach(f => delete updateFields[f]);
            updateFields.datetime2 = new Date().toISOString();
            updateFields.search = search;

            if (checkDuplicate && duplicateConfig) {
                const { ma_dm, field } = duplicateConfig;
                const newValue = formData[field]?.trim();
                const oldValue = editData[field]?.trim();

                const trung = await this.checkDup({ ma_dvcs, ma_dm, value: newValue, value_old: oldValue });
                if (trung) {
                    alert('⚠️ Mã đã bị trùng hoặc lồng nhau.');
                    return;
                }
            }

            try {
                const res = await fetch('http://localhost:1433/update', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ table, key_column, key_value, fields: updateFields })
                });

                if (!res.ok) throw new Error('Sửa thất bại');
                alert('✅ Sửa thành công!');

                const updatedRow = { ...editData, ...updateFields, [primaryKey]: key_value };
                Object.keys(formData).forEach(k => {
                    if (updatedRow[k] === undefined) updatedRow[k] = formData[k];
                });
                if (typeof onSuccess === 'function') {
                    onSuccess({ action: 'update', row: updatedRow });
                }

                onClose();
            } catch (err) {
                alert('❌ Lỗi khi sửa: ' + err.message);
            }
        } else {
            if (checkDuplicate && duplicateConfig) {
                const { ma_dm, field } = duplicateConfig;
                const trung = await this.checkDup({ ma_dvcs, ma_dm, value: formData[field]?.trim(), value_old: '' });
                if (trung) {
                    alert('⚠️ Mã đã có hoặc bị lồng nhau.');
                    return;
                }
            }

            const guid = this.selfGeneratedGuid();

            const extraFields = {
                [primaryKey]: guid,
                ma_dvcs,
                datetime0: new Date().toISOString(),
                datetime2: new Date().toISOString(),
                user_id0: 1,
                user_id2: 1,
                search,
                ...defaultExtraFields
            };

            const combinedData = { ...formData, ...extraFields };
            excludedFields.forEach(f => delete combinedData[f]);

            const columns = Object.keys(combinedData).join(',');
            const values = Object.values(combinedData)
                .map(val => {
                    if (typeof val === 'string' && val.startsWith("N'")) return val;
                    const safeVal = String(val ?? '').replace(/'/g, "''");
                    return `N'${safeVal}'`;
                })
                .join(',');

            try {
                const res = await fetch('http://localhost:1433/post', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ table, columns, values })
                });

                if (!res.ok) throw new Error('Gọi API thất bại');
                alert('✅ Lưu thành công!');

                const createdRow = { ...combinedData };
                if (typeof onSuccess === 'function') {
                    onSuccess({ action: 'create', row: createdRow });
                }

                onClose();
            } catch (err) {
                alert('❌ Lỗi khi lưu: ' + err.message);
            }
        }
    };

    render() {
        const { fields, formData, suggestions, activeSuggestField } = this.state;
        const { onClose, isView } = this.props;

        return (
            <div className="form-overlay">
                <div className="add-form-container">
                    <form onSubmit={this.handleSubmit} autoComplete="off">
                        <div className="add-form-body">
                            {fields.map((field, index) => {
                                if (field.type === 'hidden') return null;

                                const showSuggestions =
                                    ['ma_khoa', 'ma_sinhvien'].includes(field.name) &&
                                    activeSuggestField === field.name &&
                                    suggestions.length > 0;

                                return (
                                    <div className="form-row" key={index}>
                                        <label>{field.label}</label>
                                        {field.type === 'select' ? (
                                            <select
                                                name={field.name}
                                                value={formData[field.name] || ''}
                                                onChange={this.handleChange}
                                                onKeyDown={isView ? e => e.preventDefault() : undefined}
                                                onMouseDown={isView ? e => e.preventDefault() : undefined}
                                            >
                                                {field.options.map(opt => (
                                                    <option key={opt.value} value={opt.value}>
                                                        {opt.label}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <div className="input-with-suggestions">
                                                <input
                                                    type={field.type}
                                                    name={field.name}
                                                    value={formData[field.name] || ''}
                                                    onChange={this.handleChange}
                                                    readOnly={field.readonly || isView}
                                                    autoComplete="off"
                                                    className={
                                                        field.required && !formData[field.name]?.toString().trim()
                                                            ? 'input-error'
                                                            : ''
                                                    }
                                                />
                                                {showSuggestions && (
                                                    <ul className="suggestion-list">
                                                        {suggestions.map((item, idx) => (
                                                            <li key={idx} onClick={() => this.handleSelectSuggestion(field.name, item)}>
                                                                {item[field.name]} - {item.ten_khoa || item.ten_sinhvien}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="add-form-actions">
                            {!isView && <button type="submit" className="save-btn">💾 Lưu</button>}
                            <button type="button" className="cancel-btn" onClick={onClose}>❌ Đóng</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }
}

export default AddFormComponent;
