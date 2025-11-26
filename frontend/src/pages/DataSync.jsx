import React, { useContext, useEffect, useState, useRef } from 'react';
import { Box, Typography, LinearProgress, Button, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '../components/UserInfoProvider';
import { uploadToBackend } from '../../utils/indexdb';

const DataSyncPage = () => {
  console.error('inside DataSync.jsx')
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const {userInfo} = useContext(UserContext)
  const [uploadComplete, setUploadComplete] = useState(false)
  const navigate = useNavigate();

  useEffect(() => {
    uploadToBackend(userInfo.id,setProgress,setError)

  }, [])

  useEffect(() => {
    if (progress === 100) {
      setUploadComplete(true);
    }
  }, [progress]);

  function initiateUploading(){
    uploadToBackend(userInfo.id,setProgress,setError)
    setError(null)
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'aqua',
        px: 2,
      }}
    >
      <Paper elevation={3} sx={{ p: 4, width: '100%', maxWidth: 500 }}>
        <Typography variant="h5" gutterBottom>
          Syncing Your Recordings
        </Typography>

        {error ? (
          <>
            <Typography color="error" sx={{ mb: 2 }}>
              Error: {error}
            </Typography>
            <Button variant="contained" onClick={() => navigate('/')}>
              Go Back
            </Button>
            <Button variant="contained" onClick={initiateUploading} sx={{ml:2}}>
              Retry
            </Button>
          </>
        ) : uploadComplete ? (
          <>
            <Typography color="success.main" sx={{ mb: 2 }}>
              ✅ All recordings uploaded successfully!
            </Typography>
            <Button variant="contained" color="primary" onClick={() => navigate('/')}>
              Go to Home
            </Button>
          </>
        ) : (
          <>
            <Typography sx={{ mb: 2 }}>
              {`Uploading recordings... (${progress}%)`}
            </Typography>

            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{ height: 10, borderRadius: 5 }}
            />

            <Typography
              variant="body2"
              sx={{ mt: 2, textAlign: 'center', color: 'gray' }}
            >
              Please keep this window open while your data is syncing.
            </Typography>
          </>
        )}
      </Paper>
    </Box>
  );
};

export default DataSyncPage;
