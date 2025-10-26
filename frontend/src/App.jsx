import './App.css'
import Meetings from './components/Meetings'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import MeetingOrchestrator from './pages/MeetingOrchestrator'
import ParticipantList from './pages/ParticipantList'
import SnackbarProvider from './components/SnackbarProvider'
import Login from './pages/Login'
import Recordings from './pages/Recordings'
import NotFoundPage from './pages/NotFoundPage'
import UserInfoProvider from './components/UserInfoProvider'
import PrivateRoute from './components/PrivateRoute'
import LoaderProvider from './components/LoaderContext'
import RoleOrchestrator from './components/RoleOrchestrator'
import AdminOnly from './components/AdminOnly'
import NavbarLayout from './components/NavBarLayout'
import DataSyncPage from './pages/DataSync'

function App() {

  return (
    <>
      <SnackbarProvider>
        <UserInfoProvider>
          <LoaderProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<PrivateRoute />}>
                  <Route path='/meeting/:meetingId' element={<MeetingOrchestrator />} />
                  <Route element={<NavbarLayout />}>
                    <Route path='/' element={<RoleOrchestrator />} />
                    <Route path='/dataSync' element={<DataSyncPage />} />
                    <Route element={<AdminOnly />}>
                      <Route path='recordings/:meetingId' element={<Recordings />} />
                    </Route>
                  </Route>
                </Route>
                <Route path='/display' element={<ParticipantList />} />
                <Route path='/login' element={<Login />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
          </LoaderProvider>
        </UserInfoProvider>
      </SnackbarProvider>
    </>
  )
}

export default App

