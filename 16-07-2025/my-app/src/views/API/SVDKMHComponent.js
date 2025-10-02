import React from 'react';
import FilterComponent from './FilterComponent';
import DataComponent from './DataComponent';

class SVDKMHComponent extends React.Component {
    state = {
        showFilter: true,
        ProcName: 'wsp_SinhVienDangKyMonHoc',
        xmlConfig: '',
        data: []
    };

    componentDidMount() {
        fetch('/xml/SVDKMH.xml')
            .then(res => res.text())
            .then(xml => this.setState({ xmlConfig: xml }))
            .catch(err => console.error('❌ Lỗi load file XML:', err));
    }

    handleFilterClose = () => {
        this.setState({ showFilter: false });
    };
    handleFilterOpen = () => {
        this.setState({ showFilter: true });
    };
    handleFilterSubmit = (data) => {
        this.setState({ data, showFilter: false });
    };

    render() {
        const { ProcName, xmlConfig, showFilter, data } = this.state;

        return (
            <>
                <h1>Sinh viên đăng ký môn học</h1>
                {!showFilter && (
                    <div style={{ marginBottom: '1rem' }}>
                        <button onClick={this.handleFilterOpen}>🔍 Mở bộ lọc</button>
                    </div>
                )}
                {showFilter && (
                    <div className="filter-backdrop" key={`filter-${Date.now()}`}>
                        <div className="filter-overlay">
                            <FilterComponent
                                ProcName={ProcName}
                                xmlConfig={xmlConfig}
                                onClose={this.handleFilterClose}
                                onSubmit={this.handleFilterSubmit}
                            />
                        </div>
                    </div >
                )
                }

                {
                    data.length > 0 && (
                        <DataComponent data={data} xmlConfig={xmlConfig} />
                    )
                }
            </>
        );
    }
}

export default SVDKMHComponent;
