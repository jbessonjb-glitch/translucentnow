from fastapi import WebSocket
from typing import List
import json

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def send_personal_message(self, message: dict, websocket: WebSocket):
        try:
            await websocket.send_json(message)
        except Exception:
            self.disconnect(websocket)

    async def broadcast(self, message: dict):
        """Send message to all connected clients."""
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        
        # Clean up disconnected clients
        for conn in disconnected:
            self.disconnect(conn)

    async def broadcast_new_article(self, article_data: dict):
        """Broadcast when a new article is published."""
        await self.broadcast({
            "type": "new_article",
            "data": article_data
        })

    async def broadcast_bias_update(self, article_id: str, bias_report: dict):
        """Broadcast when bias analysis is updated."""
        await self.broadcast({
            "type": "bias_update",
            "data": {
                "article_id": article_id,
                "bias_report": bias_report
            }
        })

# Singleton instance
manager = ConnectionManager()