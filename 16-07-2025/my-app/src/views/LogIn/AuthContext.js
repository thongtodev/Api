import React from 'react';
import axios from 'axios';
import store from '../../store/index';

const AuthContext = React.createContext();

const BASE_URL = 'http://localhost:1433';
const LOGIN_PATH = '/login';

const INACTIVITY_TTL_MS = 10 * 60 * 1000;
const STORAGE_USER_KEY = 'auth_user';
const STORAGE_LAST_ACT_KEY = 'auth_last_activity';

const http = axios.create({
    baseURL: BASE_URL,
    timeout: 15000,
});

class AuthProvider extends React.Component {
    state = {
        user: null,
        isAuthenticated: false,
        bootstrapping: true,
    };

    logoutTimer = null;
    _watching = false;

    componentDidMount() {
        const rawUser = localStorage.getItem(STORAGE_USER_KEY);
        const rawLast = localStorage.getItem(STORAGE_LAST_ACT_KEY);

        if (rawUser) {
            try {
                const user = JSON.parse(rawUser);
                const now = Date.now();
                const last = rawLast ? parseInt(rawLast, 10) : now;

                if (!Number.isNaN(last)) {
                    const elapsed = now - last;
                    if (elapsed >= INACTIVITY_TTL_MS) {

                        this.clearStoredSession();
                        store.dispatch({ type: 'CLEAR_USER' });
                        this.setState({ bootstrapping: false });
                    } else {

                        this.setState({ user, isAuthenticated: true, bootstrapping: false }, () => {
                            store.dispatch({ type: 'SET_USER', payload: user });
                            this.scheduleAutoLogout(INACTIVITY_TTL_MS - elapsed);
                            this.attachActivityWatchers();
                        });
                    }
                } else {
                    this.clearStoredSession();
                    store.dispatch({ type: 'CLEAR_USER' });
                    this.setState({ bootstrapping: false });
                }
            } catch {
                this.clearStoredSession();
                store.dispatch({ type: 'CLEAR_USER' });
                this.setState({ bootstrapping: false });
            }
        } else {
            this.setState({ bootstrapping: false });
        }
    }

    componentWillUnmount() {
        this.clearLogoutTimer();
        this.detachActivityWatchers();
    }

    login = async ({ username, password }) => {
        const { data } = await http.post(LOGIN_PATH, { username, password });
        if (!data?.success || !data?.user_id) {
            throw new Error(data?.error || 'Đăng nhập thất bại');
        }

        const payload = {
            user_id: data.user_id,
            user_name: data.user_name,
            ma_dvcs: data.ma_dvcs,
        };

        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(payload));
        localStorage.setItem(STORAGE_LAST_ACT_KEY, String(Date.now()));

        this.setState({ user: payload, isAuthenticated: true }, () => {
            store.dispatch({ type: 'SET_USER', payload });

            this.clearLogoutTimer();
            this.scheduleAutoLogout(INACTIVITY_TTL_MS);
            this.attachActivityWatchers();
        });

        return payload;
    };

    logout = () => {
        this.clearLogoutTimer();
        this.detachActivityWatchers();
        this.clearStoredSession();

        store.dispatch({ type: 'CLEAR_USER' });

        this.setState({ user: null, isAuthenticated: false });
    };

    scheduleAutoLogout = (msFromNow) => {
        this.clearLogoutTimer();
        const delay = Math.max(0, msFromNow);
        this.logoutTimer = setTimeout(() => this.logout(), delay);
    };

    bumpActivity = () => {
        if (!this.state.isAuthenticated) return;
        const now = Date.now();
        localStorage.setItem(STORAGE_LAST_ACT_KEY, String(now));
        this.scheduleAutoLogout(INACTIVITY_TTL_MS);
    };

    handleVisibilityOrFocus = () => {
        if (document.visibilityState === 'visible') this.bumpActivity();
    };

    attachActivityWatchers = () => {
        if (this._watching) return;
        this._watching = true;

        window.addEventListener('mousemove', this.bumpActivity, { passive: true });
        window.addEventListener('mousedown', this.bumpActivity, { passive: true });
        window.addEventListener('keydown', this.bumpActivity, { passive: true });
        window.addEventListener('scroll', this.bumpActivity, { passive: true });
        window.addEventListener('touchstart', this.bumpActivity, { passive: true });

        document.addEventListener('visibilitychange', this.handleVisibilityOrFocus);
        window.addEventListener('focus', this.handleVisibilityOrFocus);
    };

    detachActivityWatchers = () => {
        if (!this._watching) return;
        this._watching = false;

        window.removeEventListener('mousemove', this.bumpActivity);
        window.removeEventListener('mousedown', this.bumpActivity);
        window.removeEventListener('keydown', this.bumpActivity);
        window.removeEventListener('scroll', this.bumpActivity);
        window.removeEventListener('touchstart', this.bumpActivity);

        document.removeEventListener('visibilitychange', this.handleVisibilityOrFocus);
        window.removeEventListener('focus', this.handleVisibilityOrFocus);
    };

    clearLogoutTimer = () => {
        if (this.logoutTimer) {
            clearTimeout(this.logoutTimer);
            this.logoutTimer = null;
        }
    };

    clearStoredSession = () => {
        localStorage.removeItem(STORAGE_USER_KEY);
        localStorage.removeItem(STORAGE_LAST_ACT_KEY);
    };

    render() {
        const { children } = this.props;
        const { user, isAuthenticated, bootstrapping } = this.state;

        return (
            <AuthContext.Provider
                value={{
                    user,
                    isAuthenticated,
                    bootstrapping,
                    login: this.login,
                    logout: this.logout,
                }}
            >
                {children}
            </AuthContext.Provider>
        );
    }
}

export default AuthContext;
export { AuthProvider };
