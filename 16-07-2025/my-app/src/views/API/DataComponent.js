import React, { useMemo, useCallback } from 'react';
import { XMLParser } from 'fast-xml-parser';
import { AgGridReact } from 'ag-grid-react';
import '../../styles/DataComponent.scss';
import { ModuleRegistry, AllCommunityModule } from 'ag-grid-community';
ModuleRegistry.registerModules([AllCommunityModule]);

const isNumericValue = (val) => {
    if (val === null || val === undefined) return false;
    const s = String(val).trim();
    if (s === '') return false;
    const norm = s.replace(/\s/g, '').replace(/\./g, '').replace(/,/g, '.');
    return !isNaN(Number(norm));
};

const isNumericField = (mask, name) => {
    const m = (mask || '').toLowerCase();
    return m.includes('numeric') ||
        /^so_|^tien_|_id$|_amount$|_qty$|_so$/.test(name);
};

const isDateMask = (mask) => (mask || '').toLowerCase().includes('date');

const numberFormatter = (value) => {
    if (!isNumericValue(value)) return value ?? '';
    const norm = String(value).replace(/\s/g, '').replace(/\./g, '').replace(/,/g, '.');
    const n = Number(norm);
    if (isNaN(n)) return value ?? '';
    return n.toLocaleString('vi-VN');
};

const dateTimeFormatter = (value) => {
    if (value === null || value === undefined || value === '') return '';
    const d = new Date(value);
    if (isNaN(d)) return String(value);
    const pad = (n) => String(n).padStart(2, '0');
    const date = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    return `${date} ${time}`;
};

const DataComponent = ({ data, xmlConfig, onView, onEdit, onDelete }) => {
    const fields = useMemo(() => {
        if (!xmlConfig) return [];
        try {
            const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
            const parsed = parser.parse(xmlConfig);
            const raw = parsed?.Grid?.field;
            if (!raw) return [];
            const arr = Array.isArray(raw) ? raw : [raw];

            return arr
                .filter(f => f.name === 'actions' || parseInt(f.width || '0', 10) > 0)
                .map(f => ({
                    name: f.name,
                    header: f.header || f.name,
                    width: parseInt(f.width || '120', 10),
                    mask: f.mask || '',
                    readonly: !!f.readonly
                }));
        } catch (e) {
            console.error('❌ Lỗi parse XML:', e);
            return [];
        }
    }, [xmlConfig]);

    const hasActions = useMemo(() => fields.some(f => f.name === 'actions'), [fields]);
    const actionField = useMemo(() => fields.find(f => f.name === 'actions'), [fields]);

    const columnDefs = useMemo(() => {
        const cols = [];
        if (hasActions && actionField) {
            cols.push({
                headerName: actionField.header || 'Actions',
                field: 'actions',
                width: actionField.width,
                pinned: 'left',
                sortable: false,
                filter: false,
                lockPinned: true,
                cellRenderer: (p) => {
                    const row = p.data;
                    return (
                        <div className="dc-actions">
                            {onView && <button className="dc-btn" onClick={() => onView(row)} title="Xem">👁️</button>}
                            {onEdit && <button className="dc-btn" onClick={() => onEdit(row)} title="Sửa">✏️</button>}
                            {onDelete && <button className="dc-btn dc-btn-danger" onClick={() => onDelete(row)} title="Xoá">🗑️</button>}
                        </div>
                    );
                }
            });
        }

        fields
            .filter(f => f.name !== 'actions')
            .forEach(f => {
                const numeric = isNumericField(f.mask, f.name);
                const datey = isDateMask(f.mask);
                cols.push({
                    field: f.name,
                    headerName: f.header,
                    width: f.width || (numeric ? 120 : 160),
                    editable: !f.readonly,
                    sortable: true,
                    filter: true,
                    cellClass: numeric ? 'align-right' : 'align-left',
                    valueFormatter: (params) => {
                        const v = params.value;
                        if (numeric) return numberFormatter(v);
                        if (datey) return dateTimeFormatter(v);
                        return v ?? '';
                    },
                });
            });

        return cols;
    }, [fields, hasActions, actionField, onView, onEdit, onDelete]);

    const defaultColDef = useMemo(() => ({
        resizable: true,
        sortable: true,
        filter: true,
    }), []);

    const getRowId = useCallback((params) => {
        return params.data?.stt_rec ?? `r${params.rowIndex}`;
    }, []);

    return (
        <div className="grid-full-bleed grid-viewport">
            <div className="ag-theme-alpine">
                <AgGridReact
                    rowData={Array.isArray(data) ? data : []}
                    columnDefs={columnDefs}
                    defaultColDef={defaultColDef}
                    onGridReady={(params) => {
                        const fit = () => {
                            params.api.sizeColumnsToFit();
                        };
                        fit();
                        window.addEventListener('resize', fit);
                        params.api.addEventListener('gridDestroyed', () => {
                            window.removeEventListener('resize', fit);
                        });
                    }}
                    animateRows={false}
                    rowHeight={34}
                    pagination={true}
                    paginationAutoPageSize={true}
                    stopEditingWhenCellsLoseFocus={true}
                />
            </div>
        </div>
    );

};

export default DataComponent;
