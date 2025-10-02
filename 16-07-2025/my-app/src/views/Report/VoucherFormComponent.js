import React, { Component } from 'react';
import '../../styles/VoucherFormComponent.scss';

class VoucherFormComponent extends Component {
    state = {
        fields: [],
        formData: {}
    };

    componentDidMount = () => {
        const { xmlString } = this.props;
        if (!xmlString) return;

        const parser = new DOMParser();
        const xml = parser.parseFromString(xmlString, 'text/xml');
        const fieldElements = xml.getElementsByTagName('field');

        const fields = Array.from(fieldElements).map(field => {
            const label = field.getElementsByTagName('label')[0]?.textContent || '';
            const name = field.getElementsByTagName('name')[0]?.textContent || '';
            const type = field.getElementsByTagName('type')[0]?.textContent || 'text';
            const required = field.getElementsByTagName('required')[0]?.textContent === 'true';
            const allowSuggest = field.getElementsByTagName('allowSuggest')[0]?.textContent === 'true';
            const related = field.getElementsByTagName('related')[0]?.textContent || '';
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

            return { label, name, type, required, allowSuggest, related, options };
        });

        const formData = {};
        fields.forEach(f => {
            formData[f.name] = '';
        });

        this.setState({ fields, formData });
    };

    handleChange = (e) => {
        const { name, value } = e.target;
        this.setState(prev => ({
            formData: { ...prev.formData, [name]: value }
        }));
    };

    renderField = (field, index) => {
        const { formData } = this.state;

        if (field.type === 'select') {
            return (
                <div className="form-row" key={index}>
                    <label>{field.label}</label>
                    <select
                        name={field.name}
                        value={formData[field.name] || ''}
                        onChange={this.handleChange}
                        required={field.required}
                    >
                        <option value="">-- Chọn --</option>
                        {field.options.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            );
        }

        return (
            <div className="form-row" key={index}>
                <label>{field.label}</label>
                <input
                    type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                    name={field.name}
                    value={formData[field.name] || ''}
                    onChange={this.handleChange}
                    required={field.required}
                />
            </div>
        );
    };

    render() {
        const { fields } = this.state;

        return (
            <div className="voucher-form-container">
                <div className="voucher-form-body">
                    {fields.map(this.renderField)}
                </div>
            </div>
        );
    }
}

export default VoucherFormComponent;
