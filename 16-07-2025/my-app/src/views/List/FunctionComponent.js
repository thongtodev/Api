// FunctionComponent.js
import React, { Component } from 'react';
import AddFormComponent from './AddFormComponent';

class FunctionComponent extends Component {
    render() {
        const {
            onAdd,
            onDelete,
            onEdit,
            onView,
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
            ma_dm
        } = this.props;

        return (
            <div>
                <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                    <button onClick={onAdd}>➕ Thêm</button>
                </div>

                {showAddForm && (
                    <AddFormComponent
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
                    />
                )}
            </div>
        );
    }
}

export default FunctionComponent;
