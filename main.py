
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime, timezone

app = FastAPI(
    title="GAB-X CHAT API",
    version="1.0.0",
    description="GAB-X CHAT real-time messaging backend"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Productionda domen bilan cheklaymiz
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

active_connections = {}

@app.get("/")
async def home():
    return {
        "app": "GAB-X CHAT",
        "status": "online",
        "version": "1.0.0"
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "time": datetime.now(timezone.utc).isoformat()
    }

@app.get("/api/info")
async def api_info():
    return {
        "name": "GAB-X CHAT",
        "features": [
            "Private messaging",
            "WebSocket",
            "User accounts",
            "Premium",
            "Admin dashboard"
        ]
    }

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await websocket.accept()
    active_connections.setdefault(user_id, []).append(websocket)

    try:
        while True:
            data = await websocket.receive_json()

            recipient = str(data.get("recipient", "")).strip()
            message = str(data.get("message", "")).strip()

            if not recipient or not message:
                await websocket.send_json({
                    "type": "error",
                    "message": "Recipient va message kerak"
                })
                continue

            payload = {
                "type": "message",
                "sender": user_id,
                "recipient": recipient,
                "message": message,
                "timestamp": datetime.now(timezone.utc).isoformat()
            }

            for connection in active_connections.get(recipient, []):
                await connection.send_json(payload)

    except WebSocketDisconnect:
        pass
    finally:
        connections = active_connections.get(user_id, [])
        if websocket in connections:
            connections.remove(websocket)
        if not connections:
            active_connections.pop(user_id, None)
