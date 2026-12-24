"use client";

import { useEffect, useRef, useState, useCallback } from "react";

interface UseMacroWebSocketOptions {
  url?: string;
  onMessage?: (data: any) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (error: Event) => void;
  reconnectInterval?: number; // milliseconds
  maxReconnectAttempts?: number;
  enabled?: boolean; // only connect when true
}

interface UseMacroWebSocketReturn {
  isConnected: boolean;
  lastMessage: any | null;
  sendMessage: (message: any) => void;
  reconnect: () => void;
  disconnect: () => void;
}

export function useMacroWebSocket({
  url,
  onMessage,
  onOpen,
  onClose,
  onError,
  reconnectInterval = 3000,
  maxReconnectAttempts = 5,
  enabled = true,
}: UseMacroWebSocketOptions = {}): UseMacroWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any | null>(null);

  // Default WebSocket URL
  const wsUrl = url || process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws";

  const connect = useCallback(() => {
    if (!enabled) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    try {
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log("✅ WebSocket connected");
        setIsConnected(true);
        reconnectAttemptsRef.current = 0;
        onOpen?.();
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastMessage(data);
          onMessage?.(data);
        } catch (e) {
          console.warn("⚠️ WebSocket message not JSON:", event.data);
          setLastMessage(event.data);
        }
      };

      ws.onclose = () => {
        console.log("🔌 WebSocket disconnected");
        setIsConnected(false);
        onClose?.();

        // Auto-reconnect if under limit
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectTimeoutRef.current = setTimeout(() => {
            reconnectAttemptsRef.current += 1;
            console.log(`🔄 Reconnecting (${reconnectAttemptsRef.current}/${maxReconnectAttempts})...`);
            connect();
          }, reconnectInterval);
        } else {
          console.warn("⚠️ Max reconnect attempts reached");
        }
      };

      ws.onerror = (error) => {
        console.error("❌ WebSocket error:", error);
        onError?.(error);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error("❌ Failed to create WebSocket:", error);
    }
  }, [wsUrl, enabled, maxReconnectAttempts, reconnectInterval, onOpen, onMessage, onClose, onError]);

  const sendMessage = useCallback((message: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      const payload = typeof message === "string" ? message : JSON.stringify(message);
      wsRef.current.send(payload);
    } else {
      console.warn("⚠️ Cannot send - WebSocket not connected");
    }
  }, []);

  const reconnect = useCallback(() => {
    disconnect();
    reconnectAttemptsRef.current = 0;
    connect();
  }, [connect]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  }, []);

  useEffect(() => {
    if (enabled) {
      connect();
    }
    return () => {
      disconnect();
    };
  }, [enabled, connect, disconnect]);

  return {
    isConnected,
    lastMessage,
    sendMessage,
    reconnect,
    disconnect,
  };
}
