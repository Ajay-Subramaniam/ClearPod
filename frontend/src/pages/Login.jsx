import React from 'react';
import { Box, Typography, Paper, TextField, Button, Stack } from '@mui/material';
import PodcastsIcon from '@mui/icons-material/Podcasts';
import TabsLogin from '../components/TabsLogin';
import MeetingIdDialog from '../components/MeetingIdDialog';

const Login = () => {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f4f6f8' }}>
      
      <Box
        sx={{
          flex: 1,
          background: 'linear-gradient(135deg,rgb(55, 156, 244),rgb(94, 186, 190))',
          color: 'white',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          p: { xs: 4, md: 8 },
          textAlign: 'center'
        }}
      >
        <PodcastsIcon sx={{ fontSize: 60, mb: 2 }} />
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          ClearPod
        </Typography>
        <Typography variant="subtitle1" mb={4}>
          Collaborate live, record clear.
        </Typography>

        
        <MeetingIdDialog/>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          p: { xs: 4, md: 8 },
          width:'300px'
        }}
      >
        <Paper
          elevation={3}
          sx={{
            width: { xs: '100%', sm: 350 },
            p: 4,
            borderRadius: 4,
            bgcolor: 'background.paper',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
          }}
        >
          <Stack spacing={3}>
            <Typography variant="h6" align="center" fontWeight="500">
              Get Started
            </Typography>
            <TabsLogin />
          </Stack>
        </Paper>
      </Box>

    </Box>
  );
};

export default Login;
