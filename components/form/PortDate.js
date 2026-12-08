import React from 'react'
import DatePicker from 'react-datepicker';
import { Button, FormGroup, Label } from 'reactstrap';
// UPGRADE (Next.js 7 -> 16): Removed global CSS import `'react-datepicker/dist/react-datepicker.css'` from this component
// and moved it to `pages/_app.js` (Next.js 9.3+ forbids importing global third-party CSS inside non-`_app` files).

export default class PortDate extends React.Component {
    constructor(props){
       super(props);
       // UPGRADE (react-datepicker 1 -> 9 / React 19): `react-datepicker` v2+ uses native JavaScript `Date` objects
       // instead of `Moment` instances for `selected` and `maxDate`.
       this.state={
           dateValue: new Date(),
            isHidden: false
       };

       this.handleChange = this.handleChange.bind(this);
    }

    setFieldValueAndTouched(date, touched){
        const { setFieldValue, setFieldTouched  } = this.props.form;
        const { name } = this.props.field;   
        
        setFieldValue(name, date, true);
        setFieldTouched(name, touched, true);
    }

    handleChange(date){
        
        this.setState({ dateValue: date });
        
        this.setFieldValueAndTouched(date, true);
    }

    toggleData(date){

        this.setState({ isHidden: !this.state.isHidden });

        this.setFieldValueAndTouched(date, true);
    }

    render() {
        const { canBeDisabled, label, field, form: { touched, errors }} = this.props;
        const { isHidden, dateValue } = this.state;
        return (
                // The Moment Object will be assigned to the DatePicker, whenever some date is clicked => DatePicker will provide that object
            <FormGroup>
                <Label>{label}</Label>
                { !isHidden &&
                    <div className="input-control">
                        {/* UPGRADE (react-datepicker 1 -> 9): Pass native `new Date()` to `maxDate` instead of `Moment()`. */}
                        <DatePicker 
                            selected={dateValue}
                            onChange={this.handleChange}
                            peekNextMonth
                            showMonthDropdown
                            showYearDropdown
                            maxDate={new Date()}
                            dropdownMode="select"
                        />
                    </div>
               }
                { 
                    canBeDisabled && !isHidden && <Button onClick={() => this.toggleData(null)}> Still Working Here..... </Button> //
                    // Send undefined(empty params), to toggleData(), if the End Date is Hidden
                }

                {
                    canBeDisabled && isHidden &&
                    <React.Fragment>
                        <br/>
                        <span> Still Working Here... </span>
                        <Button onClick={() => this.toggleData(dateValue) }> Set End Date </Button>
                    </React.Fragment>
                    // Send the Date specified in DatePicker, to toggleData(), if a date is specified
                }

                {touched[field.name] &&
                errors[field.name] && <div className="error">{errors[field.name]}</div>}
            </FormGroup>
        );
    }
}
