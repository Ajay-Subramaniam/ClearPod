import React from "react";
import { Box, Typography, Button } from "@mui/material";
import { useNavigate } from "react-router-dom";
import Stack from '@mui/material/Stack';

const MeetingEnded = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        bgcolor: "aqua",
        px: 2,
      }}
    >
        <Stack spacing={3}>

      <Typography variant="h4" sx={{ fontWeight: "bold", color: "primary.main" }}>
        Meeting Ended!!
      </Typography>
      <Button 
        variant="contained" 
        color="primary" 
        onClick={() => navigate("/")}
        sx={{ borderRadius: "8px", textTransform: "none" }}
      >
        Go Home
      </Button>
        </Stack>
    </Box>
  );
};

export default MeetingEnded;
