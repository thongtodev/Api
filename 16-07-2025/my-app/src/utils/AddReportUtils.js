// 📁 utils/AddReportUtils.js

export const parseFields = (xmlString) => {
    const parser = new DOMParser();
    const xml = parser.parseFromString(xmlString, 'text/xml');
    const fieldElements = xml.getElementsByTagName('field');

    return Array.from(fieldElements)
        .map(field => {
            const label = field.getElementsByTagName('label')[0]?.textContent || field.getElementsByTagName('header')[0]?.textContent;
            const name = field.getElementsByTagName('name')[0]?.textContent;
            const type = field.getElementsByTagName('type')[0]?.textContent || 'text';
            const readonly = field.getElementsByTagName('readonly')[0]?.textContent === 'true';
            const width = parseInt(field.getElementsByTagName('width')[0]?.textContent || '100');
            const mask = field.getElementsByTagName('mask')[0]?.textContent || '';
            const defaultValRaw = field.getElementsByTagName('default')[0]?.textContent;

            let options = [];
            if (type === 'select') {
                const optionNodes = field.getElementsByTagName('option');
                options = Array.from(optionNodes).map(opt => ({
                    value: opt.getAttribute('value'),
                    label: opt.textContent
                }));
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
                options,
                width,
                mask,
                default: defaultValue
            };
        })
        .filter(field => field.width !== 0);
};

export const generateGuid = () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });

export const fetchVoucherData = async (ma_dm, ma_dvcs, ngay_ct, mainTable) => {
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
            return {};
        }

        const generatedMaQs = await generateMaQs(mainTable, qs_id);

        const resVoucher = await fetch('http://localhost:1433/defaultvoucher', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ma_dvcs, ma_ct, ngay_ct })
        });

        const dataVoucher = await resVoucher.json();
        const first = dataVoucher?.[0];

        return {
            ma_qs: first?.ma_qs || ma_ct,
            so_ct: generatedMaQs,
            ma_nt: ntList[0]?.ma_nt,
            nt_id: ntList[0]?.nt_id,
            ty_gia: ntList[0]?.ty_gia,
            ntOptions: ntList.map(x => x.ma_nt),
            ntOptionsRaw: ntList,
            ngay_ct,
            qs_id: first?.qs_id || qs_id,
            so_seri: first?.so_seri || ''
        };
    } catch (err) {
        console.error('❌ Lỗi fetchVoucherData:', err);
        return {};
    }
};

export const generateMaQs = async (table_name, qs_id) => {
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

export const getSuggestionUrl = (field, value) => {
    const base = 'http://localhost:1433/fields';
    switch (field) {
        case 'ma_sinhvien': return `${base}/SV?ma_sinhvien=${encodeURIComponent(value)}`;
        case 'ma_khoa': return `${base}/KHOA?ma_khoa=${encodeURIComponent(value)}`;
        case 'ma_monhoc': return `${base}/MH?ma_monhoc=${encodeURIComponent(value)}`;
        default: return '';
    }
};

export const handleSuggestions = (field, item) => {
    switch (field) {
        case 'ma_sinhvien':
            return {
                ma_sinhvien: item.ma_sinhvien,
                ten_sinhvien: item.ten_sinhvien,
                sinhvien_id: item.sinhvien_id
            };
        case 'ma_khoa':
            return {
                ma_khoa: item.ma_khoa,
                ten_khoa: item.ten_khoa,
                khoa_id: item.khoa_id
            };
        case 'ma_monhoc':
            return {
                ma_monhoc: item.ma_monhoc,
                ten_monhoc: item.ten_monhoc,
                monhoc_id: item.monhoc_id
            };
        default:
            return {};
    }
};

export const renderField = (field, value, onChange, fetchSuggestions, onSelectSuggestion, state) => {
    const { activeSuggestField, activeDetailRowIndex, suggestions } = state || {};

    if (field.name === 'ma_nt' && state?.formVoucher?.ntOptions) {
        return (
            <div className="form-row" key={field.name}>
                <label>{field.label}</label>
                <select name={field.name} value={value} onChange={e => onChange(e.target.value)}>
                    {state.formVoucher.ntOptions.map(nt => (
                        <option key={nt} value={nt}>{nt}</option>
                    ))}
                </select>
            </div>
        );
    }

    if (field.type === 'select') {
        return (
            <div className="form-row" key={field.name}>
                <label>{field.label}</label>
                <select
                    name={field.name}
                    disabled={field.readonly}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                >
                    {field.options.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
            </div>
        );
    }

    return (
        <div className="form-row" key={field.name} style={{ position: 'relative' }}>
            <label>{field.label}</label>
            <input
                type={field.type || 'text'}
                name={field.name}
                readOnly={field.readonly}
                value={value}
                onChange={e => {
                    onChange(e.target.value);
                    if (fetchSuggestions && ['ma_sinhvien', 'ma_khoa'].includes(field.name)) {
                        fetchSuggestions(field.name, e.target.value);
                    }
                }}
            />
            {['ma_sinhvien', 'ma_khoa'].includes(field.name) &&
                activeSuggestField === field.name &&
                activeDetailRowIndex === null &&
                suggestions?.length > 0 && (
                    <ul className="suggestion-list">
                        {suggestions.map((item, i) => (
                            <li key={i} onClick={() => onSelectSuggestion(field.name, item)}>
                                {field.name === 'ma_sinhvien' && `${item.ma_sinhvien} - ${item.ten_sinhvien}`}
                                {field.name === 'ma_khoa' && `${item.ma_khoa} - ${item.ten_khoa}`}
                            </li>
                        ))}
                    </ul>
                )}
        </div>
    );
};
