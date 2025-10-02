const initialState = {
    user_id: null,
    user_name: null,
    ma_dvcs: null,
};

const userReducer = (state = initialState, action) => {
    switch (action.type) {
        case 'SET_USER':
            return {
                ...state,
                user_id: action.payload.user_id,
                user_name: action.payload.user_name,
                ma_dvcs: action.payload.ma_dvcs,
            };
        case 'CLEAR_USER':
            return { ...initialState };
        default:
            return state;
    }
};

export default userReducer;
