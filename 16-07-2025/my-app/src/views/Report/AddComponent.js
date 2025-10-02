// AddComponent.js
import React, { Component } from 'react';
import AddReportComponent from './AddReportComponent';

class AddComponent extends Component {
    render() {
        const {
            onAdd,
            onCloseForm,
            showAddForm,
            xmlForm,
            ma_dvcs,
            table,
            primaryKey,
            onSuccess,
            duplicateConfig,
            duplicateCheckUrl,
            defaultExtraFields,
            excludedFields,
            ma_dm,
            xmlVoucher,
            sumFieldMappings,
            mainTable,
            detailTable
        } = this.props;

        return (
            <div>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                    <button onClick={onAdd}>➕ Thêm</button>
                </div>

                {showAddForm && (
                    <AddReportComponent
                        xmlMain={this.props.xmlMain}
                        xmlDetail={this.props.xmlDetail}
                        xmlString={xmlForm}
                        table={table}
                        ma_dvcs={ma_dvcs}
                        onClose={onCloseForm}
                        onSuccess={onSuccess}
                        primaryKey={primaryKey}
                        checkDuplicate={true}
                        duplicateConfig={duplicateConfig}
                        duplicateCheckUrl={duplicateCheckUrl}
                        defaultExtraFields={defaultExtraFields}
                        excludedFields={excludedFields}
                        ma_dm={ma_dm}
                        xmlVoucher={xmlVoucher}
                        mainTable={mainTable}
                        detailTable={detailTable}
                        sumFieldMappings={sumFieldMappings}
                    />
                )}
            </div>
        );
    }
}

export default AddComponent;
