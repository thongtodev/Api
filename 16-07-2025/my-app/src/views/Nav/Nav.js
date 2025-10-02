import React from 'react';
import './Nav.scss';
import AuthContext from '../LogIn/AuthContext';
import withNavigation from '../LogIn/withNavigation';
import { NavLink } from 'react-router-dom';
import LogoutIcon from '@mui/icons-material/Logout'; // ⬅️ thêm icon

class Nav extends React.Component {
    static contextType = AuthContext;

    handleLogout = () => {
        const { logout } = this.context;
        logout();
        this.props.navigate('/login', { replace: true });
    };

    render() {
        const { user } = this.context;

        return (
            <div className="topnav">
                <div className="left">
                    <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
                        Home
                    </NavLink>
                    <NavLink to="/Report" className={({ isActive }) => (isActive ? 'active' : '')}>
                        Report
                    </NavLink>
                    <NavLink to="/List" className={({ isActive }) => (isActive ? 'active' : '')}>
                        List
                    </NavLink>
                    <NavLink to="/BaoCao" className={({ isActive }) => (isActive ? 'active' : '')}>
                        BaoCao
                    </NavLink>
                </div>

                <div className="right">
                    {user?.user_name && <span className="user">👤 {user.user_name}</span>}
                    <button className="logout-btn" onClick={this.handleLogout} title="Đăng xuất">
                        <LogoutIcon fontSize="small" />
                    </button>
                </div>
            </div>
        );
    }
}

export default withNavigation(Nav);
