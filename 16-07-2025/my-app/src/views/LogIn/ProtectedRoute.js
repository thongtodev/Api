import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import AuthContext from './AuthContext';

class ProtectedRoute extends React.Component {
    static contextType = AuthContext;

    render() {
        const { isAuthenticated, bootstrapping } = this.context;

        if (bootstrapping) return null;

        return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
    }
}

export default ProtectedRoute;
