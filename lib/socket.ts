import { io } from "socket.io-client";
import { BACKEND_URL } from "./config";

// Only enable socket connections in production or when explicitly configured
const isProduction = process.env.NODE_ENV === 'production';
const hasExplicitSocketServer = process.env.NEXT_PUBLIC_SOCKET_SERVER && 
  process.env.NEXT_PUBLIC_SOCKET_SERVER !== 'http://localhost:8000';

const socketServerUrl = process.env.NEXT_PUBLIC_SOCKET_SERVER || BACKEND_URL;

// Create socket only if:
// 1. We're in production, OR
// 2. Socket server is explicitly configured to a non-localhost address
const socket = (isProduction || hasExplicitSocketServer) && socketServerUrl ? io(socketServerUrl, {
  transports: ["websocket"],
  autoConnect: false, // Don't auto-connect, let components control this
  reconnection: true,
  reconnectionDelay: 2000,
  reconnectionAttempts: 3,
  timeout: 3000,
  forceNew: true,
}) : null;

if (!socket) {
  console.log("Socket.IO disabled in development mode. Real-time features will be available in production.");
}

// Add error handling
if (socket) {
  let hasConnected = false;
  let hasShownWarning = false;
  
  socket.on("connect_error", (error) => {
    if (!hasConnected && !hasShownWarning) {
      console.warn("Socket.IO server not available - Real-time features disabled. This is normal if no backend server is running.");
      hasShownWarning = true;
    }
  });

  socket.on("disconnect", (reason) => {
    if (hasConnected) {
      console.log("Socket.IO disconnected:", reason);
    }
  });

  socket.on("connect", () => {
    hasConnected = true;
    console.log("Socket.IO connected successfully");
  });

  // Gracefully handle connection timeout
  socket.on("reconnect_failed", () => {
    if (!hasShownWarning) {
      console.warn("Socket.IO failed to connect - continuing without real-time features");
      hasShownWarning = true;
    }
  });
}

export default socket;
