export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL

const API={
    GOOGLE_AUTH:'',
    AUTH_CHECK:`${BACKEND_URL}/auth`,
    VALID_MEETING:`${BACKEND_URL}/validMeeting`,
    FETCH_PARTICIANTS:`${BACKEND_URL}/fetchParticipants`,
    FETCH_MEETINGS:`${BACKEND_URL}/fetchMeetings`,
    FETCH_RECORDINGS :`${BACKEND_URL}/getRecordings`,
    CREATE_MEETING:`${BACKEND_URL}/createMeeting`,
    DELETE_MEETING:`${BACKEND_URL}/deleteMeeting`,
    ADD_ATTENDED_MEETING:`${BACKEND_URL}/addAttendedMeeting`,
    DELETE_PARTICIPANT : `${BACKEND_URL}/removeParticipant`,
    LOGOUT : `${BACKEND_URL}/logout`,
    SIGN_IN : `${BACKEND_URL}/signin`,
    SIGN_UP : `${BACKEND_URL}/signup`,
    UPLOAD_CHUNKS : `${BACKEND_URL}/uploadChunk`
}

export default API