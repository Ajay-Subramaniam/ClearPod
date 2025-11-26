import React, { useState, useEffect, useRef } from "react";
import Stack from '@mui/material/Stack';
import {
  Dialog, DialogTitle, DialogContent,
  Button, Select, MenuItem, FormControl, InputLabel, IconButton
} from "@mui/material";
import { Mic, MicOff, Videocam, VideocamOff } from "@mui/icons-material";
import { useSnackbar } from './SnackbarProvider';
import { useNavigate } from "react-router-dom";

export default function PreJoinDialog({ open, setJoinConfig, setShowPreview }) {
  const navigate = useNavigate()
  const [name, setName] = useState("a");
  const [audioDevices, setAudioDevices] = useState([]);
  const [videoDevices, setVideoDevices] = useState([]);
  const [selectedCam, setSelectedCam] = useState("");
  const [selectedMic, setSelectedMic] = useState("");
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(true);
  const [isReady, setIsReady] = useState(false)
  const videoRef = useRef(null);
  const streamRef = useRef(null)
  const { showMessage } = useSnackbar()

  useEffect(() => {
    if (open) {
      navigator.mediaDevices.getUserMedia({ audio: true, video: true })
        .then((stream) => {
          videoRef.current.srcObject = stream
          streamRef.current = stream
          return navigator.mediaDevices.enumerateDevices();
        })
        .then((devices) => {
          console.log('devices', devices)
          setAudioDevices(devices.filter((d) => d.kind === "audioinput" && filterDeviceAndCommunicationFromDevices(d)));
          setVideoDevices(devices.filter((d) => d.kind === "videoinput" && filterDeviceAndCommunicationFromDevices(d)));
          setIsReady(true)
        })
        .catch((err) => {
          showMessage('Unable to access your camera or microphone. Please ensure you’ve granted permissions in your browser settings, and that no other application is currently using them.', 'error', { vertical: 'top', horizontal: 'center' }, 4000)
          console.error("Error getting media devices:", err);
        })
    }
  }, []);

  function filterDeviceAndCommunicationFromDevices(d) {
    return d.deviceId !== 'default' && d.deviceId !== 'communications'
  }

  useEffect(() => {
    if (audioDevices.length > 0) {
      setSelectedMic(audioDevices[0].deviceId)
    }
  }, [audioDevices])

  useEffect(() => {
    if (videoDevices.length > 0) {
      setSelectedCam(videoDevices[0].deviceId)
    }
  }, [videoDevices])

  function stopCurrentStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  }

  useEffect(() => {
    if (!selectedCam && !selectedMic) return;

    stopCurrentStream()

    navigator.mediaDevices.getUserMedia({
      video: selectedCam ? { deviceId: { exact: selectedCam } } : false,
      audio: selectedMic ? { deviceId: { exact: selectedMic } } : false,
    })
      .then(stream => {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch(err => console.error('Error updating media stream:', err));
  }, [selectedCam, selectedMic]);


  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.getVideoTracks()[0].enabled = camOn
    }
  }, [camOn])

  function disableJoinButton() {
    return name == '' || !isReady
  }

  function joinMeeting() {
    setJoinConfig({ micOn, camOn, selectedMic, selectedCam, localStream: streamRef.current })
    setShowPreview(prev => !prev)
  }

  function handleCancel() {
    stopCurrentStream()
    navigate('/')
  }


  return (
    <Dialog open={open} fullWidth maxWidth='md'>
      <DialogTitle>Preview</DialogTitle>
      <DialogContent>
        <Stack direction='row' spacing={5} justifyContent={"space-around"}>
          <video ref={videoRef} autoPlay muted style={{ width: "300px", height: '200px', borderRadius: 8, border: '1px solid black', objectFit: 'cover' }} />
          <Stack>

            <FormControl fullWidth margin="normal" sx={{ padding: '5px 0px', width: '400px' }} >
              <InputLabel>Microphone</InputLabel>
              <Select value={selectedMic} onChange={e => setSelectedMic(e.target.value)}>
                {audioDevices.map(d => <MenuItem key={d.deviceId} value={d.deviceId}>{d.label || "Mic"}</MenuItem>)}
              </Select>
            </FormControl>

            <FormControl fullWidth margin="normal" sx={{ padding: '5px 0px', width: '400px' }}>
              <InputLabel>Camera</InputLabel>
              <Select value={selectedCam} onChange={e => setSelectedCam(e.target.value)} id="demo-simple-select" labelId="demo-simple-select-label">
                {videoDevices.map(d => <MenuItem key={d.deviceId} value={d.deviceId}>{d.label || "Camera"}</MenuItem>)}
              </Select>
            </FormControl>
            <div style={{ display: "flex", gap: 16 }}>
              <IconButton onClick={() => setMicOn(!micOn)}>
                {micOn ? <Mic /> : <MicOff />}
              </IconButton>
              <IconButton onClick={() => setCamOn(!camOn)}>
                {camOn ? <Videocam /> : <VideocamOff />}
              </IconButton>
            </div>
          </Stack>
        </Stack>

      </DialogContent>
      <Stack direction='row' pr='2' spacing={2} justifyContent={"center"} paddingBottom={2}>
        <Button disabled={disableJoinButton()} onClick={joinMeeting} variant="contained">
          Join Meeting
        </Button>
        <Button variant="contained" onClick={handleCancel}>Cancel</Button>
      </Stack>
    </Dialog>
  );
}