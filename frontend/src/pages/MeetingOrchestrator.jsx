import React,{useState,useEffect} from 'react'
import PreJoinDialog from '../components/PreJoinDialog'
import Meetings from '../components/Meetings'
import { useParams } from "react-router";
import API from '../../apiConfig';
import InvalidMeetingPage from './InvalidMeetingPage';
import MeetingEnded from './MeetingEnded';
import dayjs from 'dayjs';

const MeetingOrchestrator = () => {
    const [showPreview, setShowPreview] = useState(true)
    const [isPastMeeting,setIsPastMeeting] = useState(false)
    const [joinConfig, setJoinConfig] = useState({})
    const [loading, setLoading] = useState(true)
    const [validMeetingId, setvalidMeetingId] = useState(false)
    const params = useParams()
    const meetingId = params.meetingId
    useEffect(() => {
      validMeeting(meetingId)
    }, [])
    console.log('meeting orchestrator')
    async function validMeeting(meetingId){
        const response = await fetch(API.VALID_MEETING, {
      method: 'POST',
      body: JSON.stringify({ meetingId }),
      headers: {
        "Content-Type": "application/json",
      },
      credentials:'include'
    })
    const result = await response.json()
     setvalidMeetingId(result.valid)
     const meetingObj = result.meetingObj
     if(meetingObj){
        if(dayjs(meetingObj.endTime).isBefore(dayjs()) && meetingObj.participants.length == 0){
          setIsPastMeeting(true)
        }
     }
     setLoading(false)
    }

    if(loading){
        return(<>Loading...</>)
      }
      
    if(isPastMeeting){
      return(<MeetingEnded/>)
    }

    if(!validMeetingId){
        return (<InvalidMeetingPage/>)
    }

    if(showPreview){
        return(<PreJoinDialog open={true} setJoinConfig={setJoinConfig} setShowPreview={setShowPreview}/>)
    }

    return (
        <Meetings joinConfig={joinConfig}/>
    )
}

export default MeetingOrchestrator