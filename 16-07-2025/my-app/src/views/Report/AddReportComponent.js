// 📁 AddReportComponent.js
import React, { Component } from 'react';
import '../../styles/AddReportComponent.scss';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import axios from 'axios';
import DetailTableComponent from './DetailTableComponent';
import { NumericFormat } from 'react-number-format';

class AddReportComponent extends Component {
    state = {
        fieldsMain: [],
        fieldsDetail: [],
        fieldsVoucher: [],
        formMain: {},
        formVoucher: {},
        rowsDetail: [],
        suggestions: [],
        activeSuggestField: '',
        activeDetailRowIndex: null,
        isNew: false,
        isViewMode: this.props.isView || false,
        focusedDetail: { rowIndex: null, fieldName: null },
        enterArm: null, // ✅ lưu lần Enter đầu ở ô cuối-dòng cuối
    };

    // ===== Helper cho detail fields =====
    getVisibleEditableDetailFields = () => {
        const { fieldsDetail, formVoucher } = this.state;
        return fieldsDetail
            .filter(f => !(f.hideIfSameCurrency && formVoucher.ma_nt === formVoucher.ma_nt0))
            .filter(f => !f.readonly);
    };

    isLastEditableDetailField = (fieldName) => {
        const ed = this.getVisibleEditableDetailFields();
        if (!ed.length) return false;
        return ed[ed.length - 1].name === fieldName;
    };

    getFirstEditableDetailFieldName = () => {
        const ed = this.getVisibleEditableDetailFields();
        return ed[0]?.name || null;
    };

    rowHasMeaningfulData = (row) => {
        const coreKeys = this.getVisibleEditableDetailFields().map(f => f.name);
        return coreKeys.some(k => {
            const v = row?.[k];
            return v !== undefined && v !== null && String(v).trim() !== '';
        });
    };

    focusDetailCell = (rowIndex, fieldName) => {
        const selector = `[data-role="detail-cell"][data-row="${rowIndex}"][data-field="${fieldName}"]`;
        const el = document.querySelector(selector);
        if (el) {
            setTimeout(() => {
                const target = el.querySelector('input,select') || el;
                if (target && typeof target.focus === 'function') target.focus();
            }, 0);
        }
    };

    // ===== KHÔNG còn phím tắt Ctrl+Enter; bỏ global hotkey =====

    getCssWidth = (field) => {
        const w = Number(field?.width);
        return isFinite(w) && w > 0 ? `${w}px` : 'auto';
    };

    componentDidMount = () => {
        document.addEventListener('click', this.handleGlobalClick);

        let {
            xmlMain, xmlDetail, xmlVoucher, isEdit, isView, editData,
            ma_dm, ma_dvcs, ngay_ct, mainTable, detailTable, viewmainTable, viewdetailTable
        } = this.props;

        if (!ngay_ct && !isEdit && !isView) {
            const today = new Date();
            ngay_ct = today.toISOString().slice(0, 10);
        }

        if (!xmlMain || !xmlDetail) return;

        this.setState({
            fieldsMain: this.parseFields(xmlMain),
            fieldsDetail: this.parseFields(xmlDetail),
            fieldsVoucher: xmlVoucher ? this.parseFields(xmlVoucher) : []
        }, async () => {
            if ((isEdit || isView) && editData) {
                try {
                    const res = await fetch('http://localhost:1433/LoadReportTable', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            main_table: viewmainTable,
                            detail_table: viewdetailTable,
                            stt_rec: editData.stt_rec
                        })
                    });

                    const json = await res.json();
                    const mainData = json?.data?.[0]?.[0] || {};
                    const detailData = json?.data?.[1] || [];

                    const formMain = {};
                    this.state.fieldsMain.forEach(field => {
                        formMain[field.name] = mainData[field.name] ?? '';
                    });

                    const formVoucher = {};
                    this.state.fieldsVoucher.forEach(field => {
                        formVoucher[field.name] = mainData[field.name] ?? '';
                    });

                    const ntList = await this.getCurrencyOptions(ma_dm, ma_dvcs);
                    const [primaryNt] = ntList;

                    formVoucher.ntOptions = ntList.map(x => x.ma_nt);
                    formVoucher.ntOptionsRaw = ntList;

                    // Giữ nguyên ma_nt nếu đã có
                    formVoucher.ma_nt = mainData.ma_nt || '';
                    formVoucher.ma_nt0 = primaryNt?.ma_nt || '';
                    formVoucher.nt_id = mainData.nt_id || primaryNt?.nt_id || '';
                    formVoucher.ty_gia = mainData.ty_gia || primaryNt?.ty_gia || 1;

                    this.setState({
                        formMain,
                        formVoucher,
                        rowsDetail: detailData
                    });

                } catch (err) {
                    console.error('❌ Lỗi khi load dữ liệu View:', err);
                    alert('❌ Không thể load dữ liệu View: ' + err.message);
                }

                return;
            }

            await this.fetchVoucherData(ma_dm, ma_dvcs, ngay_ct, mainTable);

            const formMainDefaults = {};
            this.state.fieldsMain.forEach(field => {
                if (field.default !== undefined && field.default !== '') {
                    formMainDefaults[field.name] = field.default;
                }
            });

            this.setState({
                formMain: {
                    status: 2,
                    ngay_dangki: ngay_ct,
                    ...formMainDefaults,
                }
            });

            if (!isEdit && !isView) {
                this.setState({ rowsDetail: [] }, () => {
                    this.handleAddDetailRow(() => {
                        // focus ô đầu dòng đầu
                        const firstField = this.getFirstEditableDetailFieldName();
                        if (firstField) {
                            this.focusDetailCell(0, firstField);
                            this.setState({ focusedDetail: { rowIndex: 0, fieldName: firstField } });
                        }
                    });
                });
            }
        });
    };

    // Cập nhật tổng từ detail lên main
    updateMainTotals = (fieldMain = null) => {
        const { sumFieldMappings = [] } = this.props;
        const { rowsDetail } = this.state;

        const updatedTotals = {};

        sumFieldMappings.forEach(({ detailField, mainField }) => {
            if (!fieldMain || mainField === fieldMain) {
                const sum = rowsDetail.reduce((acc, row) => {
                    const val = parseFloat(row[detailField]);
                    return acc + (isNaN(val) ? 0 : val);
                }, 0);
                updatedTotals[mainField] = sum;
            }
        });

        this.setState(prev => ({
            formMain: {
                ...prev.formMain,
                ...updatedTotals
            }
        }));
    };

    componentWillUnmount() {
        document.removeEventListener('click', this.handleGlobalClick);
    }

    handleGlobalClick = (e) => {
        if (!e.target.closest('.suggestion-list')) {
            this.setState({
                suggestions: [],
                activeSuggestField: '',
                activeDetailRowIndex: null
            });
        }
    };

    //Tạo stt_rec
    selfGeneratedGuid = () =>
        'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });

    //Lấy thông tin chứng từ mặc định + danh sách tiền tệ
    fetchVoucherData = async (ma_dm, ma_dvcs, ngay_ct, mainTable) => {
        try {
            const resMaCt = await fetch('http://localhost:1433/getmact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ma_dm, ma_dvcs })
            });

            const json = await resMaCt.json();
            const ma_ct = json.data?.[0]?.[0]?.ma_ct;
            const qs_id = json.data?.[0]?.[0]?.qs_id;
            const ntList = json.data?.[1] || [];

            if (!ma_ct || !qs_id) {
                console.error('Không lấy được ma_ct hoặc qs_id từ getmact');
                return;
            }

            const generatedMaQs = await this.generateMaQs(mainTable, qs_id);

            const resVoucher = await fetch('http://localhost:1433/defaultvoucher', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ma_dvcs, ma_ct, ngay_ct })
            });

            const dataVoucher = await resVoucher.json();
            const first = dataVoucher?.[0];

            const updatedVoucher = {
                ma_qs: first?.ma_qs || ma_ct,
                so_ct: generatedMaQs,
                ma_nt: ntList[1]?.ma_nt,
                ma_nt0: ntList[1]?.ma_nt,
                nt_id: ntList[1]?.nt_id,
                ty_gia: ntList[1]?.ty_gia,
                ntOptions: ntList.map(x => x.ma_nt),
                ntOptionsRaw: ntList,
                ngay_ct: ngay_ct,
                qs_id: first?.qs_id || qs_id,
                so_seri: first?.so_seri || ''
            };

            this.setState({ formVoucher: updatedVoucher });
        } catch (err) {
            console.error('❌ Lỗi fetchVoucherData:', err);
        }
    };

    //Lấy số chứng từ
    generateMaQs = async (table_name, qs_id) => {
        try {
            const res = await fetch('http://localhost:1433/generateMaqs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ table_name, qs_id })
            });

            const json = await res.json();
            return json?.data?.[0]?.[0]?.so_ct || '';
        } catch (err) {
            console.error('❌ Lỗi gọi generateMaqs:', err);
            return '';
        }
    };

    //Parse XML fields
    parseFields = (xmlString) => {
        const parser = new DOMParser();
        const xml = parser.parseFromString(xmlString, 'text/xml');
        const fieldElements = xml.getElementsByTagName('field');

        const { formVoucher = {} } = this.state;
        const ma_nt = formVoucher.ma_nt;
        const ma_nt0 = formVoucher.ma_nt0;

        return Array.from(fieldElements)
            .map(field => {
                const name = field.getElementsByTagName('name')[0]?.textContent;
                const type = field.getElementsByTagName('type')[0]?.textContent || 'text';
                const readonly = field.getElementsByTagName('readonly')[0]?.textContent === 'true';
                const required = field.getElementsByTagName('required')[0]?.textContent === 'true';
                const width = parseInt(field.getElementsByTagName('width')[0]?.textContent || '100');
                const mask = field.getElementsByTagName('mask')[0]?.textContent || '';
                const defaultValRaw = field.getElementsByTagName('default')[0]?.textContent;
                const suggestUrl = field.getElementsByTagName('suggestUrl')[0]?.textContent || '';
                const suggestMappingRaw = field.getElementsByTagName('suggestMapping')[0]?.textContent || '';
                const suggestMapping = {};
                const suggestDisplayFieldsRaw = field.getElementsByTagName('suggestDisplayFields')[0]?.textContent || '';
                const suggestDisplayFields = suggestDisplayFieldsRaw.split(',').map(s => s.trim());

                suggestMappingRaw.split(',').forEach(pair => {
                    const [toField, fromField] = pair.split(':').map(s => s.trim());
                    if (toField && fromField) {
                        suggestMapping[toField] = fromField;
                    }
                });

                const rawLabel = field.getElementsByTagName('label')[0]?.textContent ||
                    field.getElementsByTagName('header')[0]?.textContent || '';

                const hideIfSameCurrency = rawLabel.includes('[ma_nt]');

                let label = rawLabel;

                if (ma_nt !== ma_nt0) {
                    label = label.replace('[ma_nt]', ma_nt);
                    label = label.replace('[ma_nt0]', ma_nt0);
                } else {
                    label = label.replace('[ma_nt]', '[ma_nt]');
                    label = label.replace('[ma_nt0]', '');
                }

                const options = [];
                if (type === 'select') {
                    const optionNodes = field.getElementsByTagName('option');
                    for (let i = 0; i < optionNodes.length; i++) {
                        const opt = optionNodes[i];
                        if (opt) {
                            options.push({
                                value: opt.getAttribute('value'),
                                label: opt.textContent
                            });
                        }
                    }
                }

                let defaultValue = '';
                if (defaultValRaw !== undefined) {
                    defaultValue = isNaN(defaultValRaw) ? defaultValRaw : Number(defaultValRaw);
                } else if (mask.toLowerCase() === 'numeric') {
                    defaultValue = 0;
                }

                return {
                    label,
                    name,
                    type,
                    readonly,
                    required,
                    options,
                    width,
                    mask,
                    default: defaultValue,
                    onchange: field.getElementsByTagName('onchange')[0]?.textContent,
                    hideIfSameCurrency,
                    suggestUrl,
                    suggestMapping,
                    suggestDisplayFields
                };
            })
            .filter(field => field.width !== 0);
    };

    // ===== Detail handlers =====
    handleAddDetailRow = (cb) => {
        const { fieldsDetail, rowsDetail } = this.state;
        const newRow = {};

        fieldsDetail.forEach(field => {
            newRow[field.name] = field.default !== undefined ? field.default : '';
        });

        newRow.stt_dong = rowsDetail.length + 1;

        this.setState({ rowsDetail: [...rowsDetail, newRow] }, () => {
            this.updateMainTotals();
            if (typeof cb === 'function') cb();
        });
    };

    handleRemoveDetailRow = (index) => {
        const { rowsDetail } = this.state;
        if (rowsDetail.length <= 1) return;

        const updatedRows = [...rowsDetail];
        updatedRows.splice(index, 1);

        const reIndexedRows = updatedRows.map((row, i) => ({
            ...row,
            stt_dong: i + 1
        }));

        this.setState({ rowsDetail: reIndexedRows }, () => {
            this.updateMainTotals();
        });
    };

    handleDetailChange = (rowIndex, fieldName, value, onchange) => {
        const rowsDetail = [...this.state.rowsDetail];
        rowsDetail[rowIndex][fieldName] = value;

        this.setState({ rowsDetail, focusedDetail: { rowIndex, fieldName }, enterArm: null }, () => {
            if (onchange) {
                const handlers = onchange.split(',').map(fn => fn.trim());
                handlers.forEach(fn => {
                    const match = fn.match(/^(\w+)\((.*?)\)$/);
                    if (match) {
                        const method = match[1];
                        const argStr = match[2];
                        const args = argStr
                            ? argStr.split(',').map(s => s.trim().replace(/^['"]|['"]$/g, ''))
                            : [];

                        if (typeof this[method] === 'function') {
                            this[method](...args, rowIndex);
                        }
                    } else if (typeof this[fn] === 'function') {
                        this[fn](rowIndex);
                    }
                });
            }
        });
    };

    // ✅ Chỉ thêm dòng khi nhấn Enter 2 lần ở ô CUỐI của DÒNG CUỐI
    handleDetailCellKeyDown = (e, rowIndex, fieldName) => {
        this.setState({ focusedDetail: { rowIndex, fieldName } });

        if (e.key !== 'Enter') return;

        const isLastField = this.isLastEditableDetailField(fieldName);
        const isLastRow = rowIndex === this.state.rowsDetail.length - 1;
        if (!(isLastField && isLastRow)) return; // không xử lý Enter ở ô khác

        e.preventDefault(); // chặn submit form

        const { enterArm } = this.state;

        if (enterArm && enterArm.rowIndex === rowIndex && enterArm.fieldName === fieldName) {
            const nextIndex = this.state.rowsDetail.length;
            this.handleAddDetailRow(() => {
                const firstField = this.getFirstEditableDetailFieldName();
                if (firstField) this.focusDetailCell(nextIndex, firstField);
                this.setState({
                    focusedDetail: { rowIndex: nextIndex, fieldName: firstField },
                    enterArm: null
                });
            });
        } else {
            this.setState({ enterArm: { rowIndex, fieldName } });
        }
    };

    // Danh sách tiền tệ
    getCurrencyOptions = async (ma_dm, ma_dvcs) => {
        try {
            const res = await fetch('http://localhost:1433/getmact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ma_dm, ma_dvcs })
            });

            const json = await res.json();
            return json.data?.[1] || [];
        } catch (err) {
            console.error('❌ Lỗi getCurrencyOptions:', err);
            return [];
        }
    };

    handleVoucherChange = (fieldName, value) => {
        let updatedFields = { [fieldName]: value };

        if (fieldName === 'ma_nt' && this.state.formVoucher.ntOptionsRaw) {
            const matched = this.state.formVoucher.ntOptionsRaw.find(x => x.ma_nt === value);
            if (matched) {
                updatedFields.ty_gia = matched.ty_gia;
                updatedFields.nt_id = matched.nt_id;
            }
        }

        this.setState(prev => ({
            formVoucher: {
                ...prev.formVoucher,
                ...updatedFields
            }
        }));
    };

    handleMainChange = (fieldName, value) => {
        this.setState(prev => ({
            formMain: {
                ...prev.formMain,
                [fieldName]: value
            }
        }));
    };

    fetchSuggestions = async (fieldName, value, rowIndex = null) => {
        if (!value) {
            return this.setState({ suggestions: [], activeSuggestField: '', activeDetailRowIndex: null });
        }

        const field = this.state.fieldsMain.find(f => f.name === fieldName)
            || this.state.fieldsVoucher.find(f => f.name === fieldName)
            || this.state.fieldsDetail.find(f => f.name === fieldName);

        if (!field?.suggestUrl) return;

        const encodedVal = encodeURIComponent(value);
        const suggestUrl = `http://localhost:1433${field.suggestUrl}${encodedVal}`;

        try {
            const res = await fetch(suggestUrl);
            const data = await res.json();
            this.setState({
                suggestions: data,
                activeSuggestField: fieldName,
                activeDetailRowIndex: rowIndex
            });
        } catch (err) {
            console.error('❌ Lỗi lấy gợi ý:', err);
            this.setState({ suggestions: [], activeSuggestField: '', activeDetailRowIndex: null });
        }
    };

    handleSelectSuggestion = (fieldName, item) => {
        const field = this.state.fieldsMain.find(f => f.name === fieldName)
            || this.state.fieldsVoucher.find(f => f.name === fieldName)
            || this.state.fieldsDetail.find(f => f.name === fieldName);

        if (!field || !field.suggestMapping) return;

        const updates = {};
        Object.entries(field.suggestMapping).forEach(([toField, fromField]) => {
            updates[toField] = item[fromField];
        });

        const { activeDetailRowIndex } = this.state;

        if (activeDetailRowIndex != null) {
            const rowsDetail = [...this.state.rowsDetail];
            Object.assign(rowsDetail[activeDetailRowIndex], updates);

            this.setState({
                rowsDetail,
                suggestions: [],
                activeSuggestField: '',
                activeDetailRowIndex: null
            });
        } else {
            this.setState(prev => ({
                formMain: { ...prev.formMain, ...updates },
                suggestions: [],
                activeSuggestField: '',
                activeDetailRowIndex: null
            }));
        }
    };

    handleClose = () => {
        this.props.onClose && this.props.onClose();
    };

    handleOutsideClick = (e) => {
        if (e.target.classList.contains('form-overlay')) {
            this.handleClose();
        }
    };

    formatDate = (value) => {
        if (!value) return '';
        const date = new Date(value);
        if (isNaN(date)) return '';
        return date.toISOString().slice(0, 10);
    };

    renderNumericInput = ({ value, onChange, disabled, required }) => {
        return (
            <NumericFormat
                value={value || ''}
                thousandSeparator=","
                decimalSeparator="."
                allowNegative={false}
                onValueChange={(values) => {
                    const val = values.value;
                    onChange(val);
                }}
                disabled={disabled}
                className={`compact-input ${required && !value?.toString().trim() ? 'required-error' : ''}`}
            />
        );
    };

    renderField = (field, index, value, onChange, readOnlyOverride = false, rowIndex = null) => {
        const { ntOptions } = this.state.formVoucher;


        if (field.name === 'ma_nt' && ntOptions) {
            return (
                <div className="form-row compact" key={index} style={{ width: '100%' }}>
                    <label>{field.label}</label>
                    <select
                        name={field.name}
                        disabled={this.state.isViewMode}
                        value={value}
                        onChange={e => onChange && onChange(field.name, e.target.value)}
                        className="compact-input"
                    >
                        {ntOptions.map(nt => (
                            <option key={nt} value={nt}>{nt}</option>
                        ))}
                    </select>
                </div>
            );
        }

        if (field.type === 'select') {
            return (
                <div className="form-row compact" key={field.name} style={{ width: '100%' }}>
                    <label>{field.label}</label>
                    <select
                        name={field.name}
                        disabled={field.readonly || readOnlyOverride || this.state.isViewMode}
                        value={value}
                        onChange={e => onChange && onChange(field.name, e.target.value)}
                        className="compact-input"
                    >
                        {field.options.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            );
        }

        if (field.mask && field.mask.toLowerCase() === 'numeric') {
            return (
                <div className="form-row compact" key={index} style={{ position: 'relative', width: '100%' }}>
                    <label>{field.label}</label>
                    <NumericFormat
                        value={value || ''}
                        thousandSeparator=","
                        decimalSeparator="."
                        allowNegative={false}
                        onValueChange={(values) => {
                            const val = values.value;
                            onChange && onChange(field.name, val);
                        }}
                        disabled={field.readonly || readOnlyOverride}
                        className={`compact-input ${field.required && !value?.toString().trim() ? 'required-error' : ''}`}
                    />
                </div>
            );
        }

        return (
            <div className="form-row compact" key={index} style={{ position: 'relative', width: '100%' }}>
                <label>{field.label}</label>
                <input
                    type={field.type}
                    name={field.name}
                    readOnly={field.readonly || readOnlyOverride}
                    value={field.type === 'date' ? this.formatDate(value) : value || ''}
                    onChange={e => {
                        const val = e.target.value;
                        onChange && onChange(field.name, val);
                        if (field.suggestUrl) {
                            this.fetchSuggestions(field.name, val, rowIndex);
                        }
                    }}
                    className={`compact-input ${field.required && !value?.toString().trim() ? 'required-error' : ''}`}
                    autoComplete="off"
                />
                {field.suggestUrl &&
                    this.state.activeSuggestField === field.name &&
                    this.state.suggestions.length > 0 &&
                    (this.state.activeDetailRowIndex === null || this.state.activeDetailRowIndex === rowIndex) && (
                        <ul className="suggestion-list">
                            {this.state.suggestions.map((item, i) => {
                                const displayKeys = field.suggestDisplayFields?.length
                                    ? field.suggestDisplayFields
                                    : Object.values(field.suggestMapping || {});
                                const displayText = displayKeys.map(k => item[k]).filter(Boolean).join(' - ');
                                return (
                                    <li
                                        key={i}
                                        onClick={() => this.handleSelectSuggestion(field.name, item, rowIndex)}
                                    >
                                        {displayText}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
            </div>
        );
    };

    handleSubmit = async (e) => {
        e.preventDefault();

        const {
            excludedFields = [],
            onClose,
            onSuccess,
            ma_dvcs,
            isEdit,
            editData,
        } = this.props;

        const { formMain, rowsDetail, formVoucher, fieldsMain, fieldsDetail, fieldsVoucher } = this.state;
        const stt_rec = isEdit ? editData?.stt_rec : this.selfGeneratedGuid();

        const {
            qs_id,
            ngay_ct,
            ma_qs,
            nt_id,
            ty_gia,
            so_ct,
        } = formVoucher;

        // Check required
        const missingMainFields = fieldsMain.filter(f => f.required && !formMain[f.name]?.toString().trim());
        if (missingMainFields.length > 0) {
            alert("❌ Vui lòng nhập đầy đủ các trường chính: " +
                missingMainFields.map(f => f.label || f.name).join(', '));
            return;
        }

        const missingVoucherFields = fieldsVoucher.filter(f => f.required && !formVoucher[f.name]?.toString().trim());
        if (missingVoucherFields.length > 0) {
            alert("❌ Vui lòng nhập đầy đủ thông tin phiếu: " +
                missingVoucherFields.map(f => f.label || f.name).join(', '));
            return;
        }

        for (let i = 0; i < rowsDetail.length; i++) {
            const row = rowsDetail[i];
            const missingDetailFields = fieldsDetail.filter(f => f.required && !row[f.name]?.toString().trim());
            if (missingDetailFields.length > 0) {
                alert(`❌ Dòng ${i + 1} thiếu thông tin bắt buộc: ` +
                    missingDetailFields.map(f => f.label || f.name).join(', '));
                return;
            }
        }

        try {
            // Main
            const formMainData = {
                ...formMain,
                stt_rec,
                so_ct,
                so_ct_order: so_ct,
                qs_id,
                ngay_ct,
                ma_ct: ma_qs,
                nt_id,
                ty_gia,
                status: 2,
                datetime0: new Date().toISOString(),
                datetime2: new Date().toISOString(),
                user_id0: 1,
                user_id2: 1,
                ma_dvcs
            };

            this.state.fieldsMain.forEach(field => {
                if (formMainData[field.name] === undefined) {
                    formMainData[field.name] = '';
                }
            });

            const filteredMainData = Object.fromEntries(
                Object.entries(formMainData).filter(([key]) => !excludedFields.includes(key))
            );

            if (isEdit) {
                await fetch('http://localhost:1433/update', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        table: this.props.mainTable,
                        key_column: 'stt_rec',
                        key_value: stt_rec,
                        fields: filteredMainData
                    })
                });
            } else {
                const columnsMain = Object.keys(filteredMainData).join(',');
                const valuesMain = Object.values(filteredMainData)
                    .map(val => `N'${String(val ?? '').replace(/'/g, "''")}'`)
                    .join(',');

                await fetch('http://localhost:1433/post', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        table: this.props.mainTable,
                        columns: columnsMain,
                        values: valuesMain
                    })
                });
            }

            // Detail: lấy các dòng cũ
            const oldDetailRes = await fetch('http://localhost:1433/getDetailSttDong', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ detail_table: this.props.detailTable, stt_rec })
            });

            const oldDetailData = await oldDetailRes.json();

            const rawRows = Array.isArray(oldDetailData?.data?.[0])
                ? oldDetailData.data[0]
                : [];

            const oldSttDongs = rawRows.map(row => Number(row.stt_dong));

            const newSttDongs = [];

            for (const row of rowsDetail) {
                const rowData = {
                    ...row,
                    stt_rec
                };

                this.state.fieldsDetail.forEach(field => {
                    if (rowData[field.name] === undefined) {
                        rowData[field.name] = '';
                    }
                });

                const filteredDetailData = Object.fromEntries(
                    Object.entries(rowData).filter(([key]) => !excludedFields.includes(key))
                );

                newSttDongs.push(Number(row.stt_dong));

                if (oldSttDongs.includes(Number(row.stt_dong))) {
                    await fetch('http://localhost:1433/update', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            table: this.props.detailTable,
                            key_column: 'stt_rec,stt_dong',
                            key_value: `${stt_rec},${row.stt_dong}`,
                            fields: filteredDetailData
                        })
                    });
                } else {
                    const columnsDetail = Object.keys(filteredDetailData).join(',');
                    const valuesDetail = Object.values(filteredDetailData)
                        .map(val => `N'${String(val ?? '').replace(/'/g, "''")}'`)
                        .join(',');

                    await fetch('http://localhost:1433/post', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            table: this.props.detailTable,
                            columns: columnsDetail,
                            values: valuesDetail
                        })
                    });
                }
            }

            const deletedSttDongs = oldSttDongs.filter(old => !newSttDongs.includes(old));
            for (const stt_dong of deletedSttDongs) {
                await fetch('http://localhost:1433/delete', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        table: this.props.detailTable,
                        where: { stt_rec, stt_dong }
                    })
                });
            }

            alert('✅ Lưu thành công!');

            const newRecordForPin = { stt_rec };

            onClose && onClose();
            onSuccess && onSuccess(newRecordForPin);

        } catch (err) {
            console.error('❌ Lỗi khi lưu:', err);
            alert('❌ Lỗi khi lưu: ' + err.message);
        }
    };

    // Tính tiền
    roundNumber = (value, decimals = 0) => {
        const factor = Math.pow(10, decimals);
        return Math.round(value * factor) / factor;
    };

    calculateTotal = (rowIndex) => {
        const rowsDetail = [...this.state.rowsDetail];
        const row = rowsDetail[rowIndex];

        const { formVoucher } = this.state;
        const {
            ma_nt = '',
            ty_gia = 1,
            ma_nt0,
        } = formVoucher;

        const m_ma_nt0 = 'VND';
        const m_round_gia = 2;
        const m_round_tien_nt = 0;
        const m_round_tien = 0;

        const don_gia_nt = parseFloat(row.don_gia_nt) || 0;
        const so_tinchi = parseFloat(row.so_tinchi) || 0;

        let don_gia = this.roundNumber(don_gia_nt * ty_gia, m_round_gia);
        let tt_nt = this.roundNumber(don_gia_nt * so_tinchi, m_round_tien_nt);
        let tt = this.roundNumber(tt_nt * ty_gia, m_round_tien);

        if (ma_nt.trim().toUpperCase() === m_ma_nt0.trim()) {
            tt = tt_nt;
            don_gia = don_gia_nt;
        }

        row.don_gia = don_gia;
        row.tt = tt;
        row.tt_nt = tt_nt;

        this.setState({ rowsDetail }, () => {
            this.updateMainTotals();
        });
    };

    isNumericField = (field) =>
        field?.mask && String(field.mask).toLowerCase() === 'numeric';

    isNumericByName = (name, list) => {
        const f = list.find(x => x.name === name);
        return f ? this.isNumericField(f) : false;
    };

    renderDetailCell = (field, row, rowIndex) => {
        const readOnly = field.readonly || this.state.isViewMode;
        const val = row[field.name];

        const commonAttrs = {
            'data-role': 'detail-cell',
            'data-row': rowIndex,
            'data-field': field.name,
        };

        if (this.isNumericField(field)) {
            return (
                <div {...commonAttrs}>
                    <NumericFormat
                        value={val ?? ''}
                        thousandSeparator=","
                        decimalSeparator="."
                        allowNegative={false}
                        onValueChange={(values) => {
                            if (!readOnly) {
                                this.handleDetailChange(rowIndex, field.name, values.value, field.onchange);
                            }
                        }}
                        disabled={readOnly}
                        onKeyDown={(e) => this.handleDetailCellKeyDown(e, rowIndex, field.name)}
                        className={`compact-input ${field.required && !val?.toString().trim() ? 'required-error' : ''}`}
                    />
                </div>
            );
        }

        return (
            <div {...commonAttrs}>
                <input
                    type={field.type || 'text'}
                    value={val ?? ''}
                    readOnly={readOnly}
                    onChange={(e) => {
                        if (!readOnly) {
                            const v = e.target.value;
                            this.handleDetailChange(rowIndex, field.name, v, field.onchange);
                            if (field.suggestUrl) {
                                this.fetchSuggestions(field.name, v, rowIndex);
                            }
                        }
                    }}
                    onKeyDown={(e) => this.handleDetailCellKeyDown(e, rowIndex, field.name)}
                    className={`compact-input ${field.required && !val?.toString().trim() ? 'required-error' : ''}`}
                    autoComplete="off"
                />
                {field.suggestUrl &&
                    this.state.activeSuggestField === field.name &&
                    this.state.activeDetailRowIndex === rowIndex &&
                    this.state.suggestions.length > 0 && (
                        <ul className="suggestion-list">
                            {this.state.suggestions.map((item, i) => {
                                const displayKeys = field.suggestDisplayFields?.length
                                    ? field.suggestDisplayFields
                                    : Object.values(field.suggestMapping || {});
                                const displayText = displayKeys.map(k => item[k]).filter(Boolean).join(' - ');
                                return (
                                    <li key={i} onClick={() => this.handleSelectSuggestion(field.name, item)}>
                                        {displayText}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
            </div>
        );
    };

    render() {
        const { fieldsMain, fieldsDetail, fieldsVoucher, rowsDetail, formMain, formVoucher } = this.state;

        const visibleFieldsMain = fieldsMain.filter(field =>
            !(field.hideIfSameCurrency && formVoucher.ma_nt === formVoucher.ma_nt0)
        );

        const visibleFieldsDetail = fieldsDetail.filter(field =>
            !(field.hideIfSameCurrency && formVoucher.ma_nt === formVoucher.ma_nt0)
        );

        return (
            <div className="form-overlay" onClick={this.handleOutsideClick}>
                <div className="add-form-container" onClick={(e) => e.stopPropagation()}>
                    <div className="form-header">
                        <button onClick={this.handleClose}>✖</button>
                    </div>

                    <div className="add-form-body with-side-by-side">
                        <div className="main-form">
                            {visibleFieldsMain.map(field => (
                                <div className="field-wrap" key={field.name} style={{ width: this.getCssWidth(field) }}>
                                    {this.renderField(field, field.name, formMain[field.name], this.handleMainChange, this.state.isViewMode)}
                                </div>
                            ))}
                        </div>

                        <div className="side-form">
                            {fieldsVoucher.map(field => (
                                <div className="field-wrap" key={field.name} style={{ width: this.getCssWidth(field) }}>
                                    {this.renderField(field, field.name, formVoucher[field.name], this.handleVoucherChange, this.state.isViewMode)}
                                </div>
                            ))}
                        </div>
                    </div>

                    {!this.state.isViewMode && (
                        <div className="detail-controls">
                            <button className="add-detail-btn" onClick={() => this.handleAddDetailRow()}>➕ Thêm</button>
                            <span className="hint">Gợi ý: Ở ô cuối dòng cuối, nhấn <b>Enter</b> 2 lần để thêm dòng.</span>
                        </div>
                    )}

                    <div className="detail-table-wrapper">
                        <table className="detail-table">
                            <thead>
                                <tr>
                                    <th style={{ width: 48 }}></th>
                                    {visibleFieldsDetail.map((field, index) => (
                                        <th key={index}>{field.label}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rowsDetail.map((row, rowIndex) => (
                                    <tr key={rowIndex}>
                                        <td>
                                            <button
                                                onClick={() => this.handleRemoveDetailRow(rowIndex)}
                                                disabled={rowsDetail.length <= 1 || this.state.isViewMode}
                                                title="Xóa dòng"
                                            >
                                                ❌
                                            </button>
                                        </td>
                                        {visibleFieldsDetail.map((field, colIndex) => (
                                            <td key={colIndex} style={{ position: 'relative' }}>
                                                {this.renderDetailCell(field, row, rowIndex)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="add-form-actions">
                        {!this.state.isViewMode ? (
                            <>
                                <button className="save-btn" onClick={this.handleSubmit}>💾 Lưu</button>
                                <button className="cancel-btn" onClick={this.handleClose}>❌ Thoát</button>
                            </>
                        ) : (
                            <>
                                <button className="cancel-btn" onClick={this.handleClose}>❌ Thoát</button>
                            </>
                        )}
                    </div>
                </div>
            </div>
        );
    }
}

export default AddReportComponent;
