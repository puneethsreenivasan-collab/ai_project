import React from "react";
import { Box, CircularProgress, Typography } from "@mui/material";

const LoadingScreen = ({ message = "Loading TaskFlow AI..." }) => {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "background.default",
        gap: 2
      }}
    >
      <CircularProgress size={48} thickness={4} color="primary" />
      <Typography variant="body1" color="text.secondary" fontWeight={500}>
        {message}
      </Typography>
    </Box>
  );
};

export default LoadingScreen;
