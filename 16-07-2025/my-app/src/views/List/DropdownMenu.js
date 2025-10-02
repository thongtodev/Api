import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../styles/DropDown.scss';

// Wrapper để dùng navigate
function withRouter(Component) {
    return function Wrapper(props) {
        const navigate = useNavigate();
        return <Component {...props} navigate={navigate} />;
    };
}

class DropdownMenu extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            open: false,
            visible: true,
        };
        this.menuRef = React.createRef();
        this.handleClickOutside = this.handleClickOutside.bind(this);
    }

    componentDidMount() {
        document.addEventListener('mousedown', this.handleClickOutside);
    }

    componentWillUnmount() {
        document.removeEventListener('mousedown', this.handleClickOutside);
    }

    handleClickOutside(event) {
        if (this.menuRef.current && !this.menuRef.current.contains(event.target)) {
            this.setState({ open: false });
        }
    }

    handleNavigate = (path) => {
        this.setState({ open: false, visible: false }, () => {
            this.props.navigate(path);
        });
    };

    render() {
        const { avatar, items } = this.props;
        const { open, visible } = this.state;

        if (!visible) return null;

        return (
            <div ref={this.menuRef} className="dropdown-container">
                <img
                    src={avatar}
                    alt="Avatar"
                    className="avatar"
                    onClick={() => this.setState({ open: !open })}
                />
                {open && (
                    <div className="dropdown-menu">
                        {items.map((item, index) => (
                            <div
                                key={index}
                                className="dropdown-item"
                                onClick={() => this.handleNavigate(item.path)}
                            >
                                {item.label}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    }
}

export default withRouter(DropdownMenu);
