import React,{useState} from 'react'
import { Box, Typography, Paper, TextField, Button, Stack } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from './SnackbarProvider'; 

const MeetingIdDialog = () => {
    const {showMessage} = useSnackbar()
    const navigate = useNavigate()
    const [meetingId, setMeetingId] = useState("68ca58c6fecf38cd467bb2b2")
    function join(){
        if(meetingId==""){
            showMessage('MeetingId can\'t be empty','error')
            return
        }
        navigate(`/meeting/${meetingId}`)
    }
  return (
    <Paper
          elevation={3}
          sx={{
            width: '350px',
            p: 4,
            borderRadius: 4,
            bgcolor: 'background.paper',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
          }}
        >
          <Stack spacing={3}>
            <Typography variant="h6" align="center" fontWeight="500">
              Join Meeting
            </Typography>

            <TextField 
              value={meetingId}
              onChange={e=>setMeetingId(e.target.value)}
              id="meeting-id" 
              label="Meeting ID" 
              variant="outlined" 
              fullWidth 
            />

            <Button 
              variant="contained" 
              size="large" 
              sx={{ display: 'block', mx: 'auto', minWidth: 120 }}
              onClick={join}
            >
              Join
            </Button>
          </Stack>
        </Paper>
  )
}

export default MeetingIdDialog