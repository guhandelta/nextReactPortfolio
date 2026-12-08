import { Container } from "reactstrap";
import PropTypes  from "prop-types";

const BasePage = (props) => {

    // UPGRADE (React 16 -> 19): Provide default `className = ''` via destructuring (avoids `base-page undefined` and React 19 defaultProps deprecation).
    const { className = '', title } = props;

    return(
        <div className={`base-page ${className}`}>
            <Container>
                {/* UPGRADE (React 16 -> 19): Fixed invalid HTML attribute `class` to React `className`. */}
                { title && <div className="page-header"><h1 className="page-header-title">{title}</h1></div> }
                { props.children }
            </Container>
        </div>
    )
}

BasePage.propTypes = {
    // UPGRADE (React 16 -> 19): Made `className` optional to match pages (e.g., `owner.js`, `secret.js`) that omit it.
    className: PropTypes.string
}

export default BasePage;