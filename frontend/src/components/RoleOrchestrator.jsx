import React,{useContext} from 'react'
import  {UserContext}  from './UserInfoProvider'
import Admin from '../pages/Admin'
import User from '../pages/User'

const RoleOrchestrator = () => {
 const {userInfo} = useContext(UserContext)
  
  return userInfo.role=='admin'?<Admin/> : <User/>
}

export default RoleOrchestrator