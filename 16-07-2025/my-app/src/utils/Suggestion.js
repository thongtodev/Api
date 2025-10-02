// 📁 utils/Suggestion.js

export async function fetchSuggestions(field, value, callback) {
    if (!value) {
        callback([]);
        return;
    }

    const url = field === 'ma_sinhvien'
        ? `http://localhost:1433/fields/SV?ma_sinhvien=${encodeURIComponent(value)}`
        : `http://localhost:1433/fields/KHOA?ma_khoa=${encodeURIComponent(value)}`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        callback(data);
    } catch (err) {
        console.error('❌ Lỗi lấy dữ liệu gợi ý:', err);
        callback([]);
    }
}

export function handleSelectSuggestion(field, item, setFormDataCallback) {
    if (field === 'ma_sinhvien') {
        setFormDataCallback({
            ma_sinhvien: item.ma_sinhvien,
            ten_sinhvien: item.ten_sinhvien,
            sinhvien_id: item.sinhvien_id,
        });
    } else if (field === 'ma_khoa') {
        setFormDataCallback({
            ma_khoa: item.ma_khoa,
            ten_khoa: item.ten_khoa,
            khoa_id: item.khoa_id,
        });
    }
}
