import React, { useState,useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  Stack,
  Card,
  CardContent,
  CardActions,
  Dialog,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import MeetingIdDialog from "../components/MeetingIdDialog";
import { useSnackbar } from "../components/SnackbarProvider";
import API from "../../apiConfig";
import Divider from '@mui/material/Divider';

const User = () => {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState(false);
  const [meetings, setMeetings] = useState([])
    const { showMessage } = useSnackbar()
  
  useEffect(() => {
    fetchMeeting()
  }, [])

  async function fetchMeeting() {
    try {
      const response = await fetch(API.FETCH_MEETINGS, {
        method: 'GET',
        headers: {
          "Content-Type": 'application/json'
        },
        credentials: 'include'
      })
      if (response.ok) {
        const data = await response.json()
        const attended = data.meetingsAttended
        setMeetings([...attended])
      }
      else {
        showMessage('Unable to fetch Meetings')
      }
    }
    catch (err) {
      console.log('error in fetching meeting', err)
      showMessage('unable to connect with servers')
    }
  }

  const pastMeetings = [
    { id: "p1", description: "Weekly Sync", date: "2025-08-25", time: "11:00 AM" },
    { id: "p2", description: "Project Kickoff", date: "2025-08-20", time: "3:00 PM" },
  ];

  const handleOpenDialog = () => setOpenDialog(true);
  const handleCloseDialog = () => setOpenDialog(false);

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "lightgray", p: 4 }}>
      <Box sx={{ flex: 2, mr: 4, display: "flex", justifyContent: "center" }}>
        <Paper sx={{ width: "100%", maxWidth: 700, borderRadius: 3, p: 3 }}>
          <Typography variant="h6" align="center" gutterBottom>
            Past Meetings
          </Typography>
          <Divider/>
          <Stack spacing={2} sx={{ mt: 3 }}>
            {meetings.length == 0 ?
              <Typography sx={{ textAlign: 'center' }}>
                No meetings found!
              </Typography>
              : meetings.map((meeting) => (
                <Card key={meeting._id} sx={{ borderRadius: 2, display: "flex", justifyContent: "space-between" }}>
                  <CardContent>
                    <Typography variant="h6">{meeting.description}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {dayjs(meeting.startTime).format("DD-MM-YYYY")} at {dayjs(meeting.startTime).format("hh:mm A")}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
          </Stack>
        </Paper>
      </Box>

      <Box sx={{ flex: 1 }}>
        <Paper sx={{ p: 4, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Button variant="contained" onClick={handleOpenDialog}>
              Join Meeting
            </Button>
          </Stack>
        </Paper>
      </Box>

      <Dialog open={openDialog} onClose={handleCloseDialog}>
        <MeetingIdDialog />
      </Dialog>
    </Box>
  );
};

export default User;
