import React from 'react';
import AuthContext from './AuthContext';
import withNavigation from './withNavigation';

import {
    Box, Button, Card, CardContent, CircularProgress,
    IconButton, InputAdornment, TextField, Typography, Divider
} from '@mui/material';
import { Visibility, VisibilityOff, LockOutlined } from '@mui/icons-material';

import bg from '../../assets/images/loginbg.jpg';
import '../../styles/Login.scss';

class Login extends React.Component {
    static contextType = AuthContext;

    state = {
        username: '',
        password: '',
        showPw: false,
        err: '',
        loading: false
    };

    handleChange = (e) => {
        const { name, value } = e.target;
        this.setState({ [name]: value });
    };

    handleSubmit = async (e) => {
        e.preventDefault();
        const { login } = this.context;
        const { username, password } = this.state;

        this.setState({ err: '', loading: true });
        try {
            await login({ username, password });
            this.props.navigate('/', { replace: true });
        } catch (error) {
            this.setState({
                err: error?.response?.data?.error || error.message || 'Đăng nhập thất bại'
            });
        } finally {
            this.setState({ loading: false });
        }
    };

    render() {
        const { username, password, showPw, err, loading } = this.state;

        return (
            <Box className="login-page" style={{ backgroundImage: `url(${bg})` }}>
                <Card className="login-card" elevation={10}>
                    <CardContent className="login-card-content">
                        <Box className="login-header">
                            <LockOutlined className="login-icon" />
                            <Typography variant="h5" className="login-title">
                                Đăng nhập
                            </Typography>
                        </Box>
                        <Typography variant="body2" className="login-subtitle">
                            Vui lòng nhập thông tin tài khoản để tiếp tục.
                        </Typography>

                        <Divider className="login-divider" />

                        <form noValidate onSubmit={this.handleSubmit}>
                            <TextField
                                label="Username"
                                name="username"
                                value={username}
                                onChange={this.handleChange}
                                autoComplete="username"
                                fullWidth
                                required
                                margin="normal"
                                InputLabelProps={{ className: 'login-label' }}
                                InputProps={{ className: 'login-input' }}
                            />

                            <TextField
                                label="Mật khẩu"
                                name="password"
                                value={password}
                                onChange={this.handleChange}
                                type={showPw ? 'text' : 'password'}
                                autoComplete="current-password"
                                fullWidth
                                required
                                margin="normal"
                                InputLabelProps={{ className: 'login-label' }}
                                InputProps={{
                                    className: 'login-input',
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                onClick={() => this.setState({ showPw: !showPw })}
                                                edge="end"
                                                aria-label="Hiện/ẩn mật khẩu"
                                                className="login-eye-btn"
                                            >
                                                {showPw ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    )
                                }}
                            />

                            {err && (
                                <Typography variant="body2" className="login-error">
                                    {err}
                                </Typography>
                            )}

                            <Button
                                type="submit"
                                fullWidth
                                size="large"
                                disabled={loading}
                                className="login-btn"
                            >
                                {loading ? <CircularProgress size={24} /> : 'Đăng nhập'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </Box>
        );
    }
}

export default withNavigation(Login);
