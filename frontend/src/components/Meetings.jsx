import React, { useEffect, useState, useRef, useContext } from 'react'
import Peer from 'peerjs'
import Button from '@mui/material/Button';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useParams } from "react-router";
import { disconnectSocket, connectSocket } from '../../utils/socket';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';
import VideocamIcon from '@mui/icons-material/Videocam';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import CallEndIcon from '@mui/icons-material/CallEnd';
import RemoteVideoTile from './RemoteVideoTile';
import { useNavigate } from 'react-router-dom';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import PauseIcon from '@mui/icons-material/Pause';
import StopIcon from '@mui/icons-material/Stop';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { saveRecording, openDB } from '../../utils/indexdb';
const TIME_SLICE = import.meta.env.VITE_RECORD_TIME_SLICE
const PEER_TIMEOUT = import.meta.env.VITE_PEER_TIMEOUT
const RECORD_DURATION = import.meta.env.VITE_RECORD_DURATION
import { UserContext } from './UserInfoProvider'
import { saveFilesAndUploadToBackend } from '../../utils/indexdb';
import { useSnackbar } from './SnackbarProvider';
import API  from '../../apiConfig';

const Meetings = ({ joinConfig }) => {
  const [disableStartRecord, setDisableStartRecord] = useState(true)
  const { micOn, camOn,  localStream } = joinConfig
  const [peerId, setPeerId] = useState(null)
  const localVideoElementRef = useRef(null)
  const params = useParams()
  const meetingId = params.meetingId
  const peerInstance = useRef(null)
  const [remotePeers, setRemotePeers] = useState(null)
  const [pauseRecord, setPauseRecord] = useState(false)
  const [audioOn, setAudioOn] = useState(true)
  const [videoOn, setVideoOn] = useState(true)
  const [isRecording, setIsRecording] = useState(false)
  const callOnceRef = useRef(false)
  const answeredCallsRef = useRef(new Set())
  const socketRef = useRef(null)
  const recordAttemptRef = useRef(0)
  const navigate = useNavigate()
  let mediaRecorderRef = useRef(null)
  const { userInfo } = useContext(UserContext)
  const name = userInfo.name
  const userId = userInfo.id
  const [elapsedTime, setElapsedTime] = useState(0);
  const timerRef = useRef(null);
  const { showMessage } = useSnackbar()
  let openReceived = false

  useEffect(() => {
    console.error('inside Meeting.jsx')
    addAttendedMeeting()
    socketRef.current = connectSocket()
    if (peerInstance.current != null) return
    var peer = new Peer();
    peerInstance.current = peer
    mediaRecorderRef.current = new MediaRecorder(localStream, { mimeType: 'video/webm;codecs=vp8,opus' })

    mediaRecorderRef.current.ondataavailable = async (e) => {
      console.log('inside on data available ')
      const chunk = e.data
      try {
        await saveFilesAndUploadToBackend(meetingId, userId, recordAttemptRef.current, chunk)
      }
      catch (err) {
        console.log('Error in saving to indexdb', err)
      }
    }

    mediaRecorderRef.current.onstop = async () => {
      console.warn('🎯 onstop triggered — sending null chunk delimiter');

      await saveFilesAndUploadToBackend(meetingId, userId, recordAttemptRef.current, null)

    };


  const timeout = setTimeout(() => {
    if (!openReceived) {
      showMessage("Peer server is down. Please try again later.");
      end()
    }
  }, PEER_TIMEOUT);

    // peer.on('close', () => {
    //   console.log('inside peer close')
    // })

    peer.on('open', function (peerId) {
      openReceived = true
      console.warn('inside the peer.on function for')
      clearInterval(timeout)
      setPeerId(peerId)
      socketRef.current.emit('join-room', userInfo.id, meetingId, peerId, micOn, camOn);
      console.log('My peer ID is: ' + peerId);
      socketRef.current.on('removeParticipant', removeParticipant)
      socketRef.current.on('audio', changeAudioState)
      socketRef.current.on('video', changeVideoState)
      socketRef.current.on('start-record', startRecordingEvent)
      socketRef.current.on('pause-record', pauseRecordingEvent)
      socketRef.current.on('resume-record', resumeRecordingEvent)
      socketRef.current.on('stop-record', stopRecordingEvent)
      socketRef.current.on('join-ack', joinAck)
    });
    localVideoElementRef.current.srcObject = localStream;
    setAudioOn(micOn)
    setVideoOn(camOn)

    peer.on('call', function (call) {
      console.log('insde the recipient calling listener')
      call.answer(localVideoElementRef.current.srcObject);
      call.on('stream', function (remoteStream) {
        if (answeredCallsRef.current.has(call.connectionId)) return
        console.log('call from receiver', call)
        setRemotePeers(prev => [
          ...prev,
          {
            name: call.metadata.name,
            peerId: call.peer,
            stream: remoteStream,
            audio: call.metadata.audio,
            video: call.metadata.video,
          }
        ])
        console.log('inside receiver remote media id:', remoteStream.id)
        answeredCallsRef.current.add(call.connectionId)
      });
      // call.on('close', () => {
      //   console.log('call.close - inside receiving part')
      // })
    });

    return () => {
      socketRef.current.off('removeParticipant', removeParticipant)
      socketRef.current.off('audio', changeAudioState)
      socketRef.current.off('video', changeVideoState)
      socketRef.current.off('start-record', startRecordingEvent)
      socketRef.current.off('pause-record', pauseRecordingEvent)
      socketRef.current.off('resume-record', resumeRecordingEvent)
      socketRef.current.off('stop-record', stopRecordingEvent)
      socketRef.current.off('join-ack', joinAck)
    }
  }, [])

  async function addAttendedMeeting(){
    await fetch(API.ADD_ATTENDED_MEETING,{
      method : 'POST',
      body : JSON.stringify({meetingId}),
      headers: {
        "Content-Type": "application/json",
      },
      credentials:'include'
    })
  }

  function startTimer() {
    showMessage("Recording started for 30s.")
    setElapsedTime(0);
    timerRef.current = setInterval(() => {
      setElapsedTime(prev => {
        if (prev + 1 >= RECORD_DURATION) {
          clearInterval(timerRef.current);
          stopRecording();
          return RECORD_DURATION;
        }
        return prev + 1;
      });
    }, 1000);
  }

  function pauseTimer() {
    showMessage('Recording Paused.')
    clearInterval(timerRef.current);
  }

  function resumeTimer() {
    showMessage('Recording Resumed.')
    timerRef.current = setInterval(() => {
      setElapsedTime(prev => {
        if (prev + 1 >= RECORD_DURATION) {
          clearInterval(timerRef.current);
          stopRecording();
          return RECORD_DURATION;
        }
        return prev + 1;
      });
    }, 1000);
  }

  function stopTimer() {
    showMessage('Recording Stopped.')
    clearInterval(timerRef.current);
    setElapsedTime(0);
  }


  function removeParticipant(peerId) {
    console.log('inside remove paprticipant')
    setRemotePeers(prev => {
      console.log('prev', prev)
      return prev.filter(peer => peer.peerId != peerId)
    })
  }

  useEffect(() => {
    if (peerId == null) return
    fetchParticipants()
    console.log('trigeer fetch part')

  }, [peerId])

  useEffect(() => {
    if (callOnceRef.current || (remotePeers == null || localVideoElementRef.current == null)) return
    callOnceRef.current = true
    callPeers()
    console.log('trigger calling peers')
  }, [remotePeers])

  async function fetchParticipants() {
    socketRef.current.emit('fetch-participants', userInfo.id, meetingId)
    socketRef.current.on('fetch-participants', (participants) => {
      console.log('participants', participants)
      setRemotePeers(participants)
    })
  }

  // async function saveNullChunkDelimiter() {
  //   console.log('inside saveNullChunkDelimiter')
  //   await saveRecording({ meetingId, userId, attempt: recordAttemptRef.current, chunk: null })
  // }

  function changeAudioState(peerId, audio) {
    setRemotePeers(prev =>
      prev.map((peer) => {
        if (peer.peerId == peerId) {
          return {
            ...peer,
            audio
          }
        }
        return peer
      })
    )
  }

  function changeVideoState(peerId, video) {
    setRemotePeers(prev =>
      prev.map((peer) => {
        if (peer.peerId == peerId) {
          return {
            ...peer,
            video
          }
        }
        return peer
      })
    )
  }

  function callPeers() {
    console.log('remote peers in call peers', remotePeers)
    if (remotePeers == null) return
    remotePeers.map((remotePeerObj) => {
      console.log('remotePeerObj', remotePeerObj)
      const remotePeerId = remotePeerObj.peerId
      console.log('remotePeerId', remotePeerId)
      console.log('remotePeerID before call', remotePeerId, localVideoElementRef.current.srcObject)
      var call = peerInstance.current.call(remotePeerId, localVideoElementRef.current.srcObject, {
        metadata: {
          name,
          audio: audioOn,
          video: videoOn
        }
      });
      console.log('call form caller', call)
      call.on('stream', function (remoteStream) {
        console.log('inside call.on listener:remoteStream', remoteStream)
        setRemotePeers((prev) =>
          prev.map((remotePeerObj) => {
            console.log(remotePeerObj.peerId, remotePeerId)
            if (remotePeerObj.peerId == remotePeerId) {
              return {
                ...remotePeerObj,
                stream: remoteStream
              }
            }
            return remotePeerObj
          })
        )
      });
    })
  }


  function end() {
    console.log('inside call end')
    remotePeers?.forEach(peer => {
      peer.stream?.getTracks().forEach(track => track.stop());
    })
    localStream.getTracks().forEach(track => track.stop())
    disconnectSocket()
    peerInstance.current?.destroy()
    navigate('/');
  }

  useEffect(() => {
    if (localVideoElementRef.current.srcObject == null) return
    localVideoElementRef.current.srcObject.getAudioTracks()[0].enabled = audioOn
  }, [audioOn])

  useEffect(() => {
    if (localVideoElementRef.current.srcObject == null) return
    localVideoElementRef.current.srcObject.getVideoTracks()[0].enabled = videoOn
  }, [videoOn])

  function toggleMic() {
    setAudioOn(prev => {
      socketRef.current.emit('audio', !prev)
      return !prev
    })
  }

  function toggleVideo() {
    setVideoOn(prev => {
      socketRef.current.emit('video', !prev)
      return !prev
    })
  }

  function startRecording() {
    socketRef.current.emit('start-record')
  }

  function pauseRecording() {
    socketRef.current.emit('pause-record')
  }

  function resumeRecording() {
    socketRef.current.emit('resume-record')
  }

  function stopRecording() {
    socketRef.current.emit('stop-record')
  }


  async function startRecordingEvent(attempt) {
    recordAttemptRef.current = attempt
    setIsRecording(true)
    try {
      mediaRecorderRef.current.start(TIME_SLICE)
    }
    catch (err) {
      console.error("Error opening IndexedDB:", err)
    }
    startTimer()
  }

  function pauseRecordingEvent() {
    console.log('inside pause record')
    mediaRecorderRef.current.pause()
    setPauseRecord(true)
    pauseTimer()
  }

  function resumeRecordingEvent(attempt) {
    console.log('inside resume record state', mediaRecorderRef.current.state)
    if (mediaRecorderRef.current.state == 'inactive') {
      startRecordingEvent(attempt)
      return
    }
    setPauseRecord(false)
    mediaRecorderRef.current.resume()
    resumeTimer()
  }

  function joinAck() {
    console.log('inside joinAck function')
    setDisableStartRecord(false)
  }

  async function stopRecordingEvent() {
    console.log('inside stop record')
    mediaRecorderRef.current.stop()
    setPauseRecord(false)
    setIsRecording(false)
    stopTimer()
  }

  function isAdmin() {
    return userInfo.role == 'admin'
  }

  console.log('remotePeers', remotePeers)

  return (

    <Box sx={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <Box sx={{
        flex: 1,
        display: "grid",
        gridTemplateColumns: remotePeers?.length === 1
          ? "400px"
          : remotePeers?.length === 2
            ? "400px 400px"
            : "repeat(auto-fit, minmax(250px, 1fr))",
        gap: 2,
        p: 2,
        justifyContent: 'center'
      }}>
        {!remotePeers || remotePeers.length == 0 ?
          (
            <Typography
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "gray",
                fontSize: "30px",
                fontWeight: 500,
              }}
            >
              Wait until others join...
            </Typography>
          )
          : remotePeers.map((peer) => (
            <RemoteVideoTile key={peer.peerId} peer={peer} />
          ))}
      </Box>

      <Box sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-end",
        p: 2
      }}>

        <Box sx={{
          width: 220,
          height: 160,
          borderRadius: 2,
          overflow: "hidden",
          ml: 2
        }}></Box>
        <Box
          sx={{
            display: "flex",
            gap: 2,
            border: "1px solid gray",
            borderRadius: 2,
            px: 3,
            py: 1,
            justifyContent: "center",
            mx: "auto",
          }}
        >
          {isRecording && (
            <Box sx={{ display: "flex", gap: 1, alignItems: 'center' }}>
              <Typography sx={{ color: '#1976d2', fontWeight: 'bold', minWidth: '40px', textAlign: 'center' }}>
                {String(elapsedTime).padStart(2, '0')}s
              </Typography>
              <IconButton color="error">
                <RadioButtonCheckedIcon />
              </IconButton>
              {isAdmin() && (
                <>
                  <IconButton color="primary" onClick={pauseRecord ? resumeRecording : pauseRecording}>
                    {pauseRecord ? <PlayArrowIcon /> : <PauseIcon />}
                  </IconButton>
                  <IconButton color="primary" onClick={stopRecording}>
                    <StopIcon />
                  </IconButton>
                </>
              )}
              <Divider orientation="vertical" flexItem />
            </Box>
          )}

          {(isAdmin() && !isRecording) &&
            <Button onClick={startRecording} disabled={disableStartRecord}>
              <Typography sx={{ color: 'primary' }}>
                Record
              </Typography>
            </Button>
          }
          <IconButton color="primary" onClick={toggleMic}>
            {audioOn ? <MicIcon /> : <MicOffIcon />}
          </IconButton>
          <IconButton color="primary" onClick={toggleVideo}>
            {videoOn ? <VideocamIcon /> : <VideocamOffIcon />}
          </IconButton>
          <IconButton color="primary" onClick={end}>
            <CallEndIcon />
          </IconButton>
        </Box>


        <Box sx={{
          width: 220,
          height: 160,
          border: "2px solid gray",
          borderRadius: 2,
          overflow: "hidden",
          ml: 2,
          position: 'relative'
        }}>
          <video
            autoPlay
            muted
            ref={localVideoElementRef}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          <Typography sx={{
            position: "absolute",
            bottom: 8,
            left: 8,
            color: "white",
            background: "rgba(0,0,0,0.5)",
            borderRadius: 1,
            px: 1
          }}>
            {name}
          </Typography>
        </Box>
      </Box>
    </Box>

  );
};

export default Meetings

