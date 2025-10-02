import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import StudentComponent from './StudentComponent.js';
import DepartmentComponent from './DepartmentComponent.js';
import SubjectComponent from './SubjectComponent.js';
import DropdownMenu from './DropdownMenu.js';
import avatar from '../../assets/images/04banhang_sv.png';

class ListComponent extends React.Component {
    render() {
        const items = [
            { label: 'Danh mục sinh viên', path: 'Student' },
            { label: 'Danh mục khoa', path: 'Departments' },
            { label: 'Danh mục môn học', path: 'Subjects' }
        ];

        return (
            <div className="list-page">
                <DropdownMenu avatar={avatar} items={items} />
                <Routes>
                    <Route path="Student" element={<StudentComponent />} />
                    <Route path="Departments" element={<DepartmentComponent />} />
                    <Route path="Subjects" element={<SubjectComponent />} />
                </Routes>
                <ToastContainer />
            </div>
        );
    }
}

export default ListComponent;
