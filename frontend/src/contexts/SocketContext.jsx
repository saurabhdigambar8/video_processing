import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import toast from "react-hot-toast";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem("token");

      const newSocket = io("http://localhost:5000", {
        auth: { token },
        transports: ["websocket", "polling"],
      });

      newSocket.on("connect", () => {
        console.log("Socket connected");
        setConnected(true);
      });

      newSocket.on("disconnect", () => {
        console.log("Socket disconnected");
        setConnected(false);
      });

      newSocket.on("processing:progress", (data) => {
        console.log("Processing progress:", data);
      });

      newSocket.on("processing:complete", (data) => {
        toast.success(`Video processing completed: ${data.video.title}`);
      });

      newSocket.on("processing:error", (data) => {
        toast.error(`Video processing failed: ${data.error}`);
      });

      newSocket.on("captions:complete", (data) => {
        toast.success("Captions generated successfully");
      });

      newSocket.on("clip:complete", (data) => {
        toast.success("Clip created successfully");
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    }
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within SocketProvider");
  }
  return context;
};
