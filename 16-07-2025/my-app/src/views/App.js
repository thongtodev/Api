// src/App.js
import React from 'react';
import './App.scss';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import ReportComponent from './API/ReportComponent.js';
import ListComponent from './List/ListComponent.js';
import BaoCaoComponent from './Report/BaoCaoComponent.js';
import HDDKMHComponent from './Report/HDDKMHComponent.js';
import PTTComponent from './Report/PTTComponent.js';
import Nav from './Nav/Nav';
import Home from './Example/Home';

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import { AuthProvider } from './LogIn/AuthContext.js';
import AuthContext from './LogIn/AuthContext.js';
import ProtectedRoute from './LogIn/ProtectedRoute.js';
import Login from './LogIn/Login.js'; // ← đã wrap withNavigation ở file này

/** Gate cho route "/" — chờ bootstrapping xong mới quyết định */
class RootGate extends React.Component {
  static contextType = AuthContext;

  render() {
    const { isAuthenticated, bootstrapping } = this.context;

    // Đang khởi tạo (khôi phục session) → chưa render gì để tránh redirect sớm
    if (bootstrapping) return null; // hoặc spinner tuỳ bạn

    return isAuthenticated ? this.props.children : <Navigate to="/login" replace />;
  }
}

class AppInner extends React.Component {
  static contextType = AuthContext;

  render() {
    const { isAuthenticated, bootstrapping } = this.context;

    return (
      <div className="App">
        <header className="App-header">
          {/* Chỉ hiện Nav khi đã xong bootstrapping và đã đăng nhập */}
          {!bootstrapping && isAuthenticated && <Nav />}

          <Routes>
            {/* Trang gốc: nếu đã đăng nhập → Home, nếu chưa → /login (nhưng chỉ sau khi bootstrapping=false) */}
            <Route
              path="/"
              element={
                <RootGate>
                  <Home />
                </RootGate>
              }
            />

            {/* Trang đăng nhập luôn khả dụng */}
            <Route path="/login" element={<Login />} />

            {/* Vùng cần đăng nhập */}
            <Route element={<ProtectedRoute />}>
              <Route path="/Report/*" element={<ReportComponent />} />
              <Route path="/List/*" element={<ListComponent />} />
              <Route path="/BaoCao/*" element={<BaoCaoComponent />} />
              <Route path="/HDDKMH" element={<HDDKMHComponent />} />
              <Route path="/PTT" element={<PTTComponent />} />
            </Route>
          </Routes>
        </header>

        <ToastContainer position="top-right" autoClose={2500} />
      </div>
    );
  }
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppInner />
      </BrowserRouter>
    </AuthProvider>
  );
}
