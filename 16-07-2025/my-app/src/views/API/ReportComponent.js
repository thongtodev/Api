import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import SVDKMHComponent from './SVDKMHComponent.js';
import CTDKMHComponent from './CTDKMHComponent.js';
import THTHPComponent from './THTHPComponent.js';
import DropdownMenu from '../List/DropdownMenu.js';
import avatar from '../../assets/images/05muahang_bc_sinhvien.png';

class ListComponent extends React.Component {
    render() {
        const items = [
            { label: 'Sinh viên đăng ký môn học', path: 'SVDKMH' },
            { label: 'Chi tiết đăng ký môn học', path: 'CTDKMH' },
            { label: 'Tình hình thu học phí', path: 'THTHP' }
        ];

        return (
            <div className="list-page">
                <DropdownMenu avatar={avatar} items={items} />
                <Routes>
                    <Route path="SVDKMH" element={<SVDKMHComponent />} />
                    <Route path="CTDKMH" element={<CTDKMHComponent />} />
                    <Route path="THTHP" element={<THTHPComponent />} />
                </Routes>
                <ToastContainer />
            </div>
        );
    }
}

export default ListComponent;

