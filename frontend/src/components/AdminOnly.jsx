import React,{useContext} from 'react'
import  {UserContext}  from './UserInfoProvider'
import {  Outlet } from 'react-router-dom'
import NotFoundPage from '../pages/NotFoundPage'

const AdminOnly = () => {
    const {userInfo} = useContext(UserContext)
    
  return userInfo.role=='admin'?<Outlet/>:<NotFoundPage/>
}

export default AdminOnly