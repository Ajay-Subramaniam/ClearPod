import React, { useState, useEffect } from "react";
import { Box, Typography } from "@mui/material";

const SlidingTextBox = () => {
  const texts = [
    "Record locally.",
    "Merge globally.",
    "Studio-quality even in poor network conditions.",
  ];
  const displayDuration = 3000; 
  const transitionDuration = 500; 

  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const displayTimer = setTimeout(() => {
      // start fade out
      setVisible(false);
    }, displayDuration);

    return () => clearTimeout(displayTimer);
  }, [index]);

  useEffect(() => {
    if (!visible) {
      const transitionTimer = setTimeout(() => {
        setIndex((prev) => (prev + 1) % texts.length);
        setVisible(true);
      }, transitionDuration);

      return () => clearTimeout(transitionTimer);
    }
  }, [visible, texts.length]);

  return (
    <Box
      sx={{
        width: "320px",
        height: "70px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        p: 2,
      }}
    >
      <Typography
        variant="h6"
        sx={{
          opacity: visible ? 1 : 0,
          transition: `opacity ${transitionDuration}ms ease-in-out`,
          textAlign: "center",
          width: "100%",
          color: "white",
        }}
      >
        {texts[index]}
      </Typography>
    </Box>
  );
};

export default SlidingTextBox;
