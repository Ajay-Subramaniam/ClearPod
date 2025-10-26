import React,{useRef, useEffect} from 'react'
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import VideocamOffIcon from '@mui/icons-material/VideocamOff';
import MicOffIcon from '@mui/icons-material/MicOff';

const RemoteVideoTile = ({peer}) => {
    const videoRef = useRef(null);
    console.log('peer',peer)
    useEffect(() => {
      if (videoRef.current && peer.stream) {
        if (videoRef.current.srcObject !== peer.stream) {
          videoRef.current.srcObject = peer.stream;
        }
      }
    }, [peer.stream]); 
  
    return (
      <Box sx={{ position: "relative", border: "1px solid #ccc", borderRadius: 2 }}>
        <video
          autoPlay
          ref={videoRef}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <Typography
          sx={{
            position: "absolute",
            bottom: 8,
            left: 8,
            color: "white",
            background: "rgba(0,0,0,0.5)",
            borderRadius: 1,
            px: 1,
          }}
        >
          {peer.name}
        </Typography>
        <Box
          sx={{
            position: "absolute",
            bottom: 8,
            right: 8,
            color: "white",
            borderRadius: 1,
          }}
        >
          {!peer.video && (
            <VideocamOffIcon
              sx={{ padding: 0.5, mx: 1, background: "rgba(0,0,0,0.5)", borderRadius: "25%" }}
            />
          )}
          {!peer.audio && (
            <MicOffIcon
              sx={{ padding: 0.5, mx: 1, background: "rgba(0,0,0,0.5)", borderRadius: "25%" }}
            />
          )}
        </Box>
      </Box>
    );
}

export default RemoteVideoTile
  