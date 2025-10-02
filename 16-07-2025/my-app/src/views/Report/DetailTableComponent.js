import React, { useEffect, useState } from 'react';

const DetailTableComponent = ({
    initialFieldsDetail,
    initialRowsDetail,
    activeSuggestField,
    activeDetailRowIndex,
    suggestions,
    onFetchSuggestions,
    onSelectSuggestion,
    onRowsUpdate // optional callback
}) => {
    const [fieldsDetail, setFieldsDetail] = useState([]);
    const [rowsDetail, setRowsDetail] = useState([]);

    useEffect(() => {
        setFieldsDetail(initialFieldsDetail || []);
        setRowsDetail(initialRowsDetail && initialRowsDetail.length > 0 ? initialRowsDetail : [createEmptyRow(initialFieldsDetail || [])]);
    }, [initialFieldsDetail, initialRowsDetail]);

    const createEmptyRow = (fields) => {
        const newRow = {};
        fields.forEach(field => {
            newRow[field.name] = field.default !== undefined ? field.default : '';
        });
        newRow.stt_dong = rowsDetail.length + 1;
        return newRow;
    };

    const handleAddRow = () => {
        const newRow = createEmptyRow(fieldsDetail);
        const updated = [...rowsDetail, newRow];
        setRowsDetail(updated);
        onRowsUpdate && onRowsUpdate(updated);
    };

    const handleRemoveRow = (index) => {
        if (rowsDetail.length <= 1) return;
        const updated = rowsDetail.filter((_, i) => i !== index)
            .map((row, i) => ({ ...row, stt_dong: i + 1 }));
        setRowsDetail(updated);
        onRowsUpdate && onRowsUpdate(updated);
    };

    const handleChange = (rowIndex, fieldName, value) => {
        const updated = [...rowsDetail];
        updated[rowIndex][fieldName] = value;
        setRowsDetail(updated);
        onRowsUpdate && onRowsUpdate(updated);
        if (fieldName === 'ma_monhoc') {
            onFetchSuggestions && onFetchSuggestions(fieldName, value, rowIndex);
        }
    };

    return (
        <>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                <button onClick={handleAddRow}>➕ Thêm</button>
            </div>

            <h2>Chi tiết môn học</h2>
            <div className="detail-table-wrapper">
                <table className="detail-table">
                    <thead>
                        <tr>
                            <th></th>
                            {fieldsDetail.map((field, index) => (
                                <th key={index}>{field.label}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rowsDetail.map((row, rowIndex) => (
                            <tr key={rowIndex}>
                                <td>
                                    <button
                                        onClick={() => handleRemoveRow(rowIndex)}
                                        disabled={rowsDetail.length <= 1}
                                    >
                                        ❌
                                    </button>
                                </td>
                                {fieldsDetail.map((field, colIndex) => (
                                    <td key={colIndex} style={{ position: 'relative' }}>
                                        <input
                                            type={field.type || 'text'}
                                            value={row[field.name]}
                                            readOnly={field.readonly}
                                            onChange={(e) =>
                                                handleChange(rowIndex, field.name, e.target.value)
                                            }
                                        />
                                        {field.name === 'ma_monhoc' &&
                                            activeSuggestField === 'ma_monhoc' &&
                                            activeDetailRowIndex === rowIndex &&
                                            suggestions.length > 0 && (
                                                <ul className="suggestion-list">
                                                    {suggestions.map((item, i) => (
                                                        <li
                                                            key={i}
                                                            onClick={() => onSelectSuggestion('ma_monhoc', item)}
                                                        >
                                                            {item.ma_monhoc} - {item.ten_monhoc}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
};

export default DetailTableComponent;
