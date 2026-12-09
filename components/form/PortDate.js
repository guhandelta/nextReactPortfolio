import React from 'react';
import DatePicker from 'react-datepicker';
import { Button, FormGroup, Label } from 'reactstrap';

export default class PortDate extends React.Component {
    constructor(props) {
        super(props);
        const initialValue = props.field && props.field.value ? new Date(props.field.value) : null;
        this.state = {
            dateValue: initialValue,
            isHidden: false,
        };

        this.handleChange = this.handleChange.bind(this);
    }

    setFieldValueAndTouched(date, touched) {
        const { setFieldValue, setFieldTouched } = this.props.form;
        const { name } = this.props.field;

        setFieldValue(name, date, true);
        setFieldTouched(name, touched, true);
    }

    handleChange(date) {
        this.setState({ dateValue: date });
        this.setFieldValueAndTouched(date, true);
    }

    toggleData(date) {
        this.setState({ isHidden: !this.state.isHidden });
        this.setFieldValueAndTouched(date, true);
    }

    render() {
        const {
            canBeDisabled,
            label,
            field,
            form: { touched, errors },
        } = this.props;
        const { isHidden, dateValue } = this.state;

        return (
            <FormGroup>
                <Label>{label}</Label>
                {!isHidden && (
                    <div className="input-control">
                        <DatePicker
                            selected={dateValue}
                            onChange={this.handleChange}
                            peekNextMonth
                            showMonthDropdown
                            showYearDropdown
                            maxDate={new Date()}
                            dropdownMode="select"
                            placeholderText={`Select ${label.toLowerCase()}`}
                        />
                    </div>
                )}
                {canBeDisabled && !isHidden && (
                    <Button type="button" onClick={() => this.toggleData(null)}>
                        Still Working Here.....
                    </Button>
                )}

                {canBeDisabled && isHidden && (
                    <React.Fragment>
                        <br />
                        <span>Still Working Here...</span>{' '}
                        <Button type="button" onClick={() => this.toggleData(dateValue)}>
                            Set End Date
                        </Button>
                    </React.Fragment>
                )}

                {touched[field.name] && errors[field.name] && (
                    <div className="error">{errors[field.name]}</div>
                )}
            </FormGroup>
        );
    }
}
