import React,{useContext} from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import API  from '../../apiConfig';
import {UserContext} from './UserInfoProvider';
import AccountCircleSharpIcon from '@mui/icons-material/AccountCircleSharp';
import Tooltip from '@mui/material/Tooltip';
import AdminPanelSettingsSharpIcon from '@mui/icons-material/AdminPanelSettingsSharp';
import {disconnectSocket} from '../../utils/socket'

export default function NavBar({setOpen,setIsDeleteMode,isDeleteMode}) {
  
  const {userInfo} = useContext(UserContext)
  const navigate = useNavigate()
  const path=useLocation()
  
  const handleClickOpen = () => {
    setOpen(true);
  };

  function isHomePage(){
    return path.pathname=='/'
  }

  function isAdmin(){
    return userInfo.role=='admin'
  }

  async function logout(){
    const res = await fetch(API.LOGOUT,{
      method:"GET",
      credentials:"include"
    })
    disconnectSocket()
    navigate('/login')
  }
    
  return (
    <><Box sx={{ flexGrow: 1 }}>
      <AppBar position="fixed">
        <Toolbar>
          <IconButton
            size="large"
            edge="start"
            color="inherit"
            aria-label="menu"
            sx={{ mr: 2 }}
            onClick={() => navigate(-1)}
            disabled={isHomePage()}
          >
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            ClearPod
          </Typography>
          <Button color="inherit" onClick={logout}>Logout</Button>
          <Tooltip title={userInfo.name} size='medium'>
            <IconButton color='inherit' sx={{ ml: 1 }}>
              {isAdmin() ? <AdminPanelSettingsSharpIcon /> :
                <AccountCircleSharpIcon />}
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>
    </Box><Toolbar /></>
  );
}
