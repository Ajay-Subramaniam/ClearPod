import React, { useState, useContext, useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  Stack,
  Tabs,
  Tab,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  TextField,
  DialogActions,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import MeetingIdDialog from "../components/MeetingIdDialog";
import TimeRangeFieldValue from "../components/TimeRangeFieldValue";
import dayjs from 'dayjs';
import API from "../../apiConfig";
import { useSnackbar } from "../components/SnackbarProvider";
import { UserContext } from "../components/UserInfoProvider";
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import IconButton from '@mui/material/IconButton';
import RefreshIcon from '@mui/icons-material/Refresh';

const Admin = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [openDialog, setOpenDialog] = useState(null);
  // let now = dayjs('2025-09-12T11:26:00.000+00:00');
  let now = dayjs();
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(now.format("YYYY-MM-DD"));
  const [timeRange, setTimeRange] = useState([now, now.add(30, "minute")]);
  const handleOpen = (type) => setOpenDialog(type);
  const handleClose = () => setOpenDialog(null);
  const { showMessage } = useSnackbar()
  const { userInfo } = useContext(UserContext)
  const [meetings, setMeetings] = useState([])
  const [createMeetingLoading, setCreateMeetingLoading] = useState(false)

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
        const created = data.meetingsCreated
        const attended = data.meetingsAttended
        setMeetings([...attended, ...created])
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

  function inValidEndTime() {
    return timeRange[1].isBefore(timeRange[0])
  }

  function inValidStartTime() {
    return timeRange[0].isBefore(now)
  }

  function inValidDate() {
    return dayjs(date).isBefore(dayjs().startOf('day'))
  }

  function createMeetingDialog() {
    now = dayjs();
    setDate(now.format("YYYY-MM-DD"))
    setTimeRange([now.add(5, "minute"), now.add(35, "minute")])
    handleOpen("create")
  }

  function disableCreate() {
    return description == '' || inValidEndTime() || inValidStartTime() || inValidDate()
  }

  async function createMeeting() {
    setCreateMeetingLoading((true))

    const startTimeIsoString = dayjs(date).hour(timeRange[0].hour()).minute(timeRange[0].minute()).toISOString()
    const endTimeIsoString = dayjs(date).hour(timeRange[1].hour()).minute(timeRange[1].minute()).toISOString()

    try {
      const reqBody = {
        description,
        startTime: startTimeIsoString,
        endTime: endTimeIsoString
      }
      const response = await fetch(API.CREATE_MEETING, {
        method: "POST",
        body: JSON.stringify(reqBody),
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        }
      })
      if (response.status == 200) {
        showMessage('meeting created successfully!')
        const data = await response.json()
        reqBody._id = data.meetingId
        setMeetings(prev => [...prev, reqBody])
      }
      else {
        showMessage('Unable to create meeting')
      }
    }
    catch (err) {
      console.log('error in creating meeting', err)
      showMessage('unable to connect with servers')
    }
    setDescription('');
    setCreateMeetingLoading((false))
    handleClose();
  }

  function categorizeMeeting(tab, meetings) {
    return meetings.filter((m) => {
      if (tab == 0) {
        if (dayjs(m.endTime).isBefore(now)) {
          return m
        }
      }
      else if (tab == 1) {
        if (dayjs(m.startTime).isBefore(now) && dayjs(m.endTime).isAfter(now)) {
          return m
        }
      }
      else {
        if (dayjs(m.startTime).isAfter(now)) {
          return m
        }
      }
    })
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
      .then(() => showMessage("Meeting ID copied!"))
      .catch((err) => {
        console.error("Clipboard copy failed:", err);
        showMessage("Failed to copy Meeting ID");
      });
  };

  async function deleteMeeting(meeting) {
    try {
      const meetingId = meeting._id
      const response = await fetch(API.DELETE_MEETING, {
        method: 'POST',
        headers: {
          "Content-Type": 'application/json'
        },
        body: JSON.stringify({ meetingId }),
        credentials: 'include'
      })
      if (response.ok) {
        showMessage('Successfully deleted Meeting')
        setMeetings(prev => prev.filter(m => m._id != meeting._id))
      }
      else {
        showMessage('Unable to delete Meeting')
      }
    }
    catch (err) {
      console.log('error in delete meeting', err)
      showMessage('unable to connect with servers')
    }
  }

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", bgcolor: "lightgray", p: 4 }}>
      <Box sx={{ flex: 2, mr: 4, display: "flex", justifyContent: "center" }}>
        <Paper sx={{ width: "100%", maxWidth: 700, borderRadius: 3, p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Typography variant="h6" gutterBottom>
              Meetings
            </Typography>

            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              size="small"
              onClick={fetchMeeting}
            >
              Refresh
            </Button>
          </Box>


          <Tabs
            value={tab}
            onChange={(e, newValue) => setTab(newValue)}
            centered
            textColor="primary"
            indicatorColor="primary"
            sx={{ borderBottom: 1, borderColor: "divider" }}
          >
            <Tab label="Past" />
            <Tab label="Ongoing" />
            <Tab label="Upcoming" />
          </Tabs>

          <Stack spacing={2} sx={{ mt: 3, maxHeight: '100vh' }}>
            {categorizeMeeting(tab, meetings).length == 0 ?
              <Typography sx={{ textAlign: 'center' }}>
                No meetings found!
              </Typography>
              :
              categorizeMeeting(tab, meetings).map((meeting) => (
                <Card key={meeting._id} sx={{ borderRadius: 2, display: 'flex', justifyContent: 'space-between' }}>
                  <CardContent>
                    <Typography variant="h6">{meeting.description}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {dayjs(meeting.startTime).format("DD-MM-YYYY")} at {dayjs(meeting.startTime).format("hh:mm A")}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                      <Typography variant="body2">Meeting Id: {meeting._id}</Typography>
                      <IconButton color="error" onClick={() => handleCopy(meeting._id)}>
                        <ContentCopyIcon fontSize="small" />
                      </IconButton>

                    </Box>
                  </CardContent>
                  <CardActions>
                    {tab === 1 && (
                      <Button size="small" variant="contained" onClick={() => navigate(`/meeting/${meeting._id}`)}>
                        Join
                      </Button>
                    )}
                    {tab == 0 && (
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => navigate(`/recordings/${meeting._id}`)}
                      >
                        View Recordings
                      </Button>
                    )}
                    {tab == 2 && (
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => deleteMeeting(meeting)}
                      >
                        Delete
                      </Button>
                    )}
                  </CardActions>
                </Card>
              ))}
          </Stack>
        </Paper>
      </Box>

      <Box sx={{ flex: 1 }}>
        <Paper sx={{ p: 4, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Button variant="contained" onClick={createMeetingDialog}>
              Create Meeting
            </Button>
            <Button variant="contained" onClick={() => handleOpen("join")}>
              Join Meeting
            </Button>
            <Button variant="contained" onClick={() => navigate('/dataSync')}>
              Recording Sync
            </Button>
          </Stack>
        </Paper>
      </Box>

      <Dialog open={openDialog === "create"} onClose={handleClose} fullWidth>
        <DialogTitle>Create Meeting</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Description" fullWidth value={description} onChange={(e => setDescription(e.target.value))} />
            <TextField type="date" fullWidth value={date} onChange={(e => setDate(e.target.value))} />
            <TimeRangeFieldValue timeRange={timeRange} setTimeRange={setTimeRange} />
            <Stack direction='row' spacing={3}>
              {inValidEndTime() &&
                <Typography color='error'>* invalid end time</Typography>}
              {description == '' &&
                <Typography color='error'>* description can't be empty</Typography>}
              {inValidStartTime() &&
                <Typography color='error'>* invalid start time</Typography>}
              {inValidDate() &&
                <Typography color='error'>* invalid date</Typography>}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button loading={createMeetingLoading} variant="contained" disabled={disableCreate()} onClick={createMeeting}>
            Create
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openDialog === "join"} onClose={handleClose}>
        <MeetingIdDialog />
      </Dialog>
    </Box>
  );
};

export default Admin;
