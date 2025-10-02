import React from 'react';
import '../../styles/FilterComponent.scss';
import DataComponent from './DataComponent';

class FilterComponent extends React.Component {
    state = {
        nam_hoc: '2025',
        hoc_ky: '1',
        ma_sinhvien: '',
        ma_khoa: '',
        ds_ma_dvcs: '00017',
        suggestionsSV: [],
        suggestionsKHOA: [],
        data: [],
        selectedDVCS: ['00017'],
        dvcsOptions: [],
        showDVCSList: false
    };

    handleChange = (field, value) => {
        const cleanedValue = value.toUpperCase();
        this.setState({ [field]: cleanedValue }, () => {
            if (field === 'ma_sinhvien' || field === 'ma_khoa') {
                this.fetchSuggestions(field, cleanedValue);
            }
        });
    };

    fetchSuggestions = async (field, value) => {
        if (!value) {
            this.setState({ suggestionsSV: [], suggestionsKHOA: [] });
            return;
        }

        const url = field === 'ma_sinhvien'
            ? `http://localhost:1433/fields/SV?ma_sinhvien=${encodeURIComponent(value)}`
            : `http://localhost:1433/fields/KHOA?ma_khoa=${encodeURIComponent(value)}`;

        try {
            const res = await fetch(url);
            const data = await res.json();

            if (field === 'ma_sinhvien') {
                this.setState({ suggestionsSV: data });
            } else {
                this.setState({ suggestionsKHOA: data });
            }
        } catch (err) {
            console.error('❌ Lỗi lấy dữ liệu gợi ý:', err);
        }
    };

    handleSelectSuggestion = (field, item) => {
        if (field === 'ma_sinhvien') {
            this.setState({
                ma_sinhvien: item.ma_sinhvien,
                ten_sinhvien: item.ten_sinhvien,
                suggestionsSV: []
            });
        } else if (field === 'ma_khoa') {
            this.setState({
                ma_khoa: item.ma_khoa,
                ten_khoa: item.ten_khoa,
                suggestionsKHOA: []
            });
        }
    };

    handleSubmit = (event) => {
        event.preventDefault();
        const { nam_hoc, hoc_ky, ma_sinhvien, ma_khoa, ds_ma_dvcs } = this.state;
        const { ProcName, onSubmit } = this.props;

        const query = `nam_hoc=${encodeURIComponent(nam_hoc)}&hoc_ky=${encodeURIComponent(hoc_ky)}&ma_sinhvien=${encodeURIComponent(ma_sinhvien)}&ma_khoa=${encodeURIComponent(ma_khoa)}&ds_ma_dvcs=${encodeURIComponent(ds_ma_dvcs)}`;
        const apiUrl = `http://localhost:1433/students?proc=${ProcName}&${query}`;

        fetch(apiUrl)
            .then(res => res.json())
            .then(data => {
                console.log('✅ Dữ liệu trả về:', data);
                if (onSubmit) onSubmit(data); // 🔁 Gửi dữ liệu về cha
            })
            .catch(err => {
                console.error('❌ Lỗi khi gọi API:', err);
                if (onSubmit) onSubmit([]); // Trả về mảng rỗng nếu lỗi
            });
    };


    toggleDVCSList = async () => {
        if (this.state.showDVCSList) {
            this.setState({ showDVCSList: false });
        } else {
            try {
                const res = await fetch(`http://localhost:1433/fields/DVCS`);
                const data = await res.json();
                this.setState({ dvcsOptions: data, showDVCSList: true });
            } catch (err) {
                console.error('❌ Lỗi khi lấy danh sách DVCS:', err);
            }
        }
    };

    toggleDVCS = (ma_dvcs) => {
        this.setState((prevState) => {
            const selected = prevState.selectedDVCS.includes(ma_dvcs)
                ? prevState.selectedDVCS.filter(code => code !== ma_dvcs)
                : [...prevState.selectedDVCS, ma_dvcs];

            return {
                selectedDVCS: selected,
                ds_ma_dvcs: selected.join(',')
            };
        });
    };

    render() {
        const {
            nam_hoc, hoc_ky, ma_sinhvien, ten_sinhvien,
            ma_khoa, ten_khoa, ds_ma_dvcs,
            suggestionsSV, suggestionsKHOA, data,
            dvcsOptions, showDVCSList, selectedDVCS
        } = this.state;

        const { xmlConfig } = this.props;

        return (
            <>
                <form onSubmit={this.handleSubmit} className="filter-form">
                    <div>
                        <label>Năm học</label>
                        <select value={nam_hoc} onChange={e => this.handleChange('nam_hoc', e.target.value)} className="border-text-input">
                            {[...Array(10)].map((_, i) => {
                                const year = new Date().getFullYear() - i;
                                return <option key={year} value={year}>{year}</option>;
                            })}
                        </select>
                    </div>

                    <div>
                        <label>Học kỳ</label>
                        <select value={hoc_ky} onChange={e => this.handleChange('hoc_ky', e.target.value)} className="border-text-input">
                            <option value="1">Học kỳ 1</option>
                            <option value="2">Học kỳ 2</option>
                            <option value="3">Học kỳ Hè</option>
                        </select>
                    </div>

                    <div style={{ position: 'relative' }}>
                        <label>Mã sinh viên</label>
                        <input type="text" value={ma_sinhvien} onChange={e => this.handleChange('ma_sinhvien', e.target.value)} className="border-text-input" autoComplete="off" />
                        {suggestionsSV.length > 0 && (
                            <ul className="suggestion-list">
                                {suggestionsSV.map((item, idx) => (
                                    <li key={idx} onClick={() => this.handleSelectSuggestion('ma_sinhvien', item)}>
                                        {item.ma_sinhvien} - {item.ten_sinhvien}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div style={{ position: 'relative' }}>
                        <label>Mã khoa</label>
                        <input type="text" value={ma_khoa} onChange={e => this.handleChange('ma_khoa', e.target.value)} className="border-text-input" autoComplete="off" />
                        {suggestionsKHOA.length > 0 && (
                            <ul className="suggestion-list">
                                {suggestionsKHOA.map((item, idx) => (
                                    <li key={idx} onClick={() => this.handleSelectSuggestion('ma_khoa', item)}>
                                        {item.ma_khoa} - {item.ten_khoa}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div>
                        <label>Mã DVCS</label>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <input
                                type="text"
                                value={selectedDVCS.join(',')}
                                readOnly
                                className="border-text-input"
                            />
                            <button type="button" onClick={this.toggleDVCSList}>Chọn</button>
                        </div>

                        {showDVCSList && (
                            <div className="dvcs-dropdown">
                                <div style={{ textAlign: 'right' }}>
                                    <button type="button" onClick={() => this.setState({ showDVCSList: false })}>Đóng</button>
                                </div>
                                <ul className="dvcs-list">
                                    {dvcsOptions.map((dvcs, idx) => {
                                        const checked = selectedDVCS.includes(dvcs.ma_dvcs);
                                        return (
                                            <li key={idx}>
                                                <label>
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => this.toggleDVCS(dvcs.ma_dvcs)}
                                                    />
                                                    {dvcs.ma_dvcs} - {dvcs.ten_dvcs}
                                                </label>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}
                    </div>

                    <div>
                        <button type="submit">OK</button>
                    </div>
                </form>

                {data.length > 0 && (
                    <DataComponent data={data} xmlConfig={xmlConfig} />
                )}
            </>
        );
    }
}

export default FilterComponent;
