import React from 'react';
import { Container, Typography, Button, Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const InvalidMeetingPage = () => {
  const navigate = useNavigate();

  const handleGoHome = () => {
    navigate('/');  // Replace with your actual home route if different
  };

  return (
    <Container maxWidth="sm">
      <Box
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        height="100vh"
        textAlign="center"
      >
        <Typography variant="h4" gutterBottom color="error">
          Invalid Meeting ID
        </Typography>
        <Typography variant="body1" gutterBottom>
          The meeting ID you entered does not exist or is no longer valid.
        </Typography>
        <Button
          variant="contained"
          color="primary"
          onClick={handleGoHome}
          sx={{ mt: 3 }}
        >
          Back to Home
        </Button>
      </Box>
    </Container>
  );
};

export default InvalidMeetingPage;
