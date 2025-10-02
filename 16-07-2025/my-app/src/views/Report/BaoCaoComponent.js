import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import HDDKMHComponent from './HDDKMHComponent.js';
import PTTComponent from './PTTComponent.js';
import DropdownMenu from './Menu.js';
import avatar from '../../assets/images/05muahang_bc_sinhvien.png';
import avatar1 from '../../assets/images/04banhang_phieuthutien.png';

class BaoCaoComponent extends React.Component {
    render() {
        return (
            <div className="Report-page">
                <DropdownMenu avatar={avatar} Path="/HDDKMH" />
                <DropdownMenu avatar={avatar1} Path="/PTT" />
                <Routes>
                    <Route path="HDDKMH" element={<HDDKMHComponent />} />
                    <Route path="PTT" element={<PTTComponent />} />
                </Routes>

                <ToastContainer />
            </div>
        );
    }
}

export default BaoCaoComponent;
