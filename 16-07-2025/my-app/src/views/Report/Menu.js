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

class Menu extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            visible: true,
        };
    }

    handleAvatarClick = () => {
        const { Path } = this.props;
        this.setState({ visible: false }, () => {
            this.props.navigate(Path);
        });
    };

    render() {
        const { avatar } = this.props;
        const { visible } = this.state;

        if (!visible) return null;

        return (
            <div className="dropdown-container">
                <img
                    src={avatar}
                    alt="Avatar"
                    className="avatar"
                    onClick={this.handleAvatarClick}
                />
            </div>
        );
    }
}

export default withRouter(Menu);
