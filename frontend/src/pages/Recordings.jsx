import React, { useState, useEffect } from 'react';
import { Box, Typography, Paper, Button, Stack, Dialog } from '@mui/material';
import { useParams } from 'react-router-dom';
import API from '../../apiConfig';

const Recordings = () => {
  const { meetingId } = useParams();
  const [open, setOpen] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [recordings, setRecordings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecordings();
  }, []);

  async function fetchRecordings() {
    try {
      const response = await fetch(API.FETCH_RECORDINGS, {
        method: 'POST',
        body: JSON.stringify({ meetingId }),
        headers: {
          "Content-Type": 'application/json'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        console.log('inside recordings', data);
        setRecordings(data);
      } else {
        console.error('Failed to fetch recordings');
      }
    } catch (err) {
      console.error('Error in fetching recordings:', err);
    } finally {
      setLoading(false);
    }
  }

  const handlePreview = (url) => {
    setVideoUrl(url);
    setOpen(true);
  };

  return (
    <Box sx={{ p: 4, minHeight: '100vh', bgcolor: '#f4f6f8' }}>
      <Typography variant="h5" gutterBottom>
        Participants of Meeting: {recordings.description}
      </Typography>

      <Paper sx={{ p: 3, borderRadius: 3 }}>
        {loading ? (
          <Typography>Loading recordings...</Typography>
        ) : recordings.recordings.length === 0 ? (
          <Typography color="text.secondary">No recordings found.</Typography>
        ) : (
          <Stack spacing={3}>
            {recordings.recordings.map((rec, index) => (
              <Box key={index}>
                <Typography variant="subtitle1" fontWeight="bold">
                  {rec.user || `Participant ${index + 1}`}
                </Typography>

                {rec.urls && rec.urls.length > 0 ? (
                  <Stack spacing={1} sx={{ pl: 2, mt: 1 }}>
                    {rec.urls.map((url, urlIndex) => (
                      <Box
                        key={urlIndex}
                        sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <Typography>Video {urlIndex + 1}</Typography>
                        <Stack direction="row" spacing={1}>
                          <Button size="small" variant="outlined" onClick={() => handlePreview(url)}>
                            Preview
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            href={url}
                          >
                            Download
                          </Button>
                        </Stack>
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <Typography color="text.secondary" sx={{ pl: 2 }}>
                    No videos available.
                  </Typography>
                )}
              </Box>
            ))}
          </Stack>
        )}
      </Paper>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '60vh',
            p: 2,
          }}
        >
          <video
            src={videoUrl}
            controls
            style={{
              maxHeight: '70vh',
              maxWidth: '100%',
              width: 'auto',
              height: 'auto',
              borderRadius: 8,
            }}
          />
        </Box>
      </Dialog>
    </Box>
  );

};

export default Recordings;
