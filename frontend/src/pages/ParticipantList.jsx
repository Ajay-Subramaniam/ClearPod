import React, { useState } from 'react';
import {
  Container,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Snackbar,
  Alert,
} from '@mui/material';
import { BACKEND_URL } from '../../apiConfig';

const ParticipantsList = () => {
  const [meetingId, setMeetingId] = useState('8a589c45-3244-4011-96cd-dc8e285f1546');
  const [participants, setParticipants] = useState([]);
  const [alert, setAlert] = useState({ open: false, message: '', severity: 'success' });

  const loadParticipants = async () => {
    if (!meetingId.trim()) {
      return showAlert('Meeting ID is required', 'warning');
    }

    try {
      const res = await fetch(`${BACKEND_URL}/participants/${meetingId}`);
      const data = await res.json();

      if (res.ok) {
        setParticipants(data);
        if (data.length === 0) showAlert('No participants found.', 'info');
      } else {
        showAlert(data.error || 'Failed to fetch participants', 'error');
      }
    } catch (error) {
      console.error(error);
      showAlert('Error fetching participants', 'error');
    }
  };

  const removeParticipant = async (peerId) => {
    try {
      const res = await fetch(`${BACKEND_URL}/participants`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meetingId, peerId }),
      });

      const result = await res.json();
      if (res.ok) {
        showAlert('Participant removed successfully', 'success');
        setParticipants(participants.filter(p => p.peerId !== peerId));
      } else {
        showAlert(result.error || 'Failed to remove participant', 'error');
      }
    } catch (error) {
      console.error(error);
      showAlert('Error removing participant', 'error');
    }
  };

  const removeAllParticipants = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/participants/all`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meetingId }),
      });

      const result = await res.json();
      if (res.ok) {
        showAlert('All participants removed successfully', 'success');
        setParticipants([]);
      } else {
        showAlert(result.error || 'Failed to remove all participants', 'error');
      }
    } catch (error) {
      console.error(error);
      showAlert('Error removing all participants', 'error');
    }
  };

  const showAlert = (message, severity) => {
    setAlert({ open: true, message, severity });
  };

  const handleCloseAlert = () => setAlert({ ...alert, open: false });

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Typography variant="h4" gutterBottom>
        Participants List
      </Typography>

      <TextField
        label="Meeting ID"
        variant="outlined"
        fullWidth
        value={meetingId}
        onChange={(e) => setMeetingId(e.target.value)}
        sx={{ mb: 2 }}
      />

      <Button variant="contained" onClick={loadParticipants} sx={{ mr: 2 }}>
        Load Participants
      </Button>

      {participants.length > 0 && (
        <Button variant="contained" color="error" onClick={removeAllParticipants}>
          Delete All
        </Button>
      )}

      {participants.length > 0 && (
        <TableContainer component={Paper} sx={{ mt: 4 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Name</strong></TableCell>
                <TableCell><strong>Peer ID</strong></TableCell>
                <TableCell><strong>Action</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {participants.map((p) => (
                <TableRow key={p.peerId}>
                  <TableCell>{p.name}</TableCell>
                  <TableCell>{p.peerId}</TableCell>
                  <TableCell>
                    <Button
                      variant="outlined"
                      color="error"
                      onClick={() => removeParticipant(p.peerId)}
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Snackbar open={alert.open} autoHideDuration={3000} onClose={handleCloseAlert}>
        <Alert severity={alert.severity} onClose={handleCloseAlert} variant="filled">
          {alert.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default ParticipantsList;
