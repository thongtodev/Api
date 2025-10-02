import React from "react";
import logo from '../../assets/images/logo.jpg';
import { connect } from 'react-redux';

class Home extends React.Component {


    render() {
        console.log('>>> check props redux ', this.props.dataRedux)
        let listUsers = this.props.dataRedux;

        return (
            <>
                <div>
                    Hello world!
                </div>
                <div>
                    <img src={logo} style={{ width: '200px', height: '200px', marginTop: '20px' }} />
                </div>
            </>
        )
    }
}



const mapStateToProps = (state) => {
    return {
        dataRedux: state.users
    }
}

const mapDispatchToProps = (dispatch) => {
    return {
        deleteUserRedux: (userDelete) => dispatch({ type: 'DELETE_USER', payload: userDelete }),
        addUserRedux: () => dispatch({ type: 'CREATE_USER' }),
    }
}

export default connect(mapStateToProps, mapDispatchToProps)(Home);