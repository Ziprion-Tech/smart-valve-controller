"""
WebSocket handlers for real-time telemetry data streaming
"""
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from datetime import datetime
import asyncio
import json
import logging
from typing import List, Dict

from app.config import settings
from app.security import decode_token
from app.sensor_manager import sensor_manager
from app.modbus_client import modbus_client
from app.device_controller import pump_controller, get_all_valves

logger = logging.getLogger(__name__)

router = APIRouter()


class ConnectionManager:
    """WebSocket connection manager for real-time data streaming"""
    
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self._task: asyncio.Task = None
    
    async def connect(self, websocket: WebSocket):
        """Accept new WebSocket connection"""
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket connected. Total connections: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket):
        """Remove disconnected WebSocket"""
        self.active_connections.remove(websocket)
        logger.info(f"WebSocket disconnected. Total connections: {len(self.active_connections)}")
    
    async def broadcast(self, message: dict):
        """Broadcast message to all connected clients"""
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        
        # Remove disconnected clients
        for conn in disconnected:
            self.disconnect(conn)
    
    async def send_personal(self, websocket: WebSocket, message: dict):
        """Send message to specific client"""
        try:
            await websocket.send_json(message)
        except Exception:
            self.disconnect(websocket)


# Global connection manager
connection_manager = ConnectionManager()


async def verify_ws_token(token: str) -> bool:
    """Verify WebSocket authentication token"""
    # Allow demo tokens
    if token and token.startswith('demo_token_'):
        return True
    try:
        payload = decode_token(token)
        return "sub" in payload
    except Exception:
        return False


@router.websocket("/ws/telemetry")
async def websocket_telemetry(websocket: WebSocket, token: str = None):
    """
    WebSocket endpoint for real-time telemetry data streaming
    Clients receive sensor data, pump/valve status, and power system updates
    """
    # Authenticate
    if token:
        if not await verify_ws_token(token):
            await websocket.close(code=4001, reason="Invalid token")
            return
    else:
        # Allow unauthenticated for demo (remove in production)
        pass
    
    await connection_manager.connect(websocket)
    
    try:
        # Start telemetry broadcast loop
        while True:
            try:
                # Collect all telemetry data
                telemetry = await collect_telemetry()
                
                # Send to client
                await websocket.send_json({
                    "type": "telemetry",
                    "data": telemetry,
                    "timestamp": datetime.utcnow().isoformat()
                })
                
            except Exception as e:
                logger.error(f"Telemetry error: {e}")
                await websocket.send_json({
                    "type": "error",
                    "message": str(e),
                    "timestamp": datetime.utcnow().isoformat()
                })
            
            # Wait for next update interval
            await asyncio.sleep(settings.TELEMETRY_UPDATE_INTERVAL)
            
    except WebSocketDisconnect:
        connection_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        connection_manager.disconnect(websocket)


@router.websocket("/ws/status")
async def websocket_status(websocket: WebSocket, token: str = None):
    """
    WebSocket endpoint for device status updates only
    Lighter than full telemetry - just pump/valve status
    """
    if token and not await verify_ws_token(token):
        await websocket.close(code=4001, reason="Invalid token")
        return
    
    await connection_manager.connect(websocket)
    
    try:
        while True:
            try:
                # Get device statuses
                status = {
                    "pump": pump_controller.get_status(),
                    "valves": get_all_valves(),
                    "modbus": modbus_client.get_status(),
                    "timestamp": datetime.utcnow().isoformat()
                }
                
                await websocket.send_json({
                    "type": "status",
                    "data": status,
                    "timestamp": datetime.utcnow().isoformat()
                })
                
            except Exception as e:
                logger.error(f"Status error: {e}")
            
            await asyncio.sleep(2.0)  # Update every 2 seconds
            
    except WebSocketDisconnect:
        connection_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        connection_manager.disconnect(websocket)


@router.websocket("/ws/alerts")
async def websocket_alerts(websocket: WebSocket, token: str = None):
    """
    WebSocket endpoint for real-time alert notifications
    """
    if token and not await verify_ws_token(token):
        await websocket.close(code=4001, reason="Invalid token")
        return
    
    await connection_manager.connect(websocket)
    
    try:
        # Keep connection alive and send alerts when they occur
        while True:
            # Check for new alerts
            # In production, this would subscribe to an alert queue
            await asyncio.sleep(5.0)
            
    except WebSocketDisconnect:
        connection_manager.disconnect(websocket)


async def collect_telemetry() -> dict:
    """Collect telemetry data from all sources"""
    try:
        # Read sensors concurrently
        temp_data, pressure_data, flow_data, power_data = await asyncio.gather(
            sensor_manager.temp_humidity.read(),
            sensor_manager.pressure.read(),
            modbus_client.read_flow_data(),
            sensor_manager.power.read_main_system(),
            return_exceptions=True
        )
        
        # Handle exceptions
        if isinstance(temp_data, Exception):
            temp_data = None
        if isinstance(pressure_data, Exception):
            pressure_data = None
        if isinstance(flow_data, Exception):
            flow_data = None
        if isinstance(power_data, Exception):
            power_data = None
        
        return {
            "pump": pump_controller.get_status(),
            "valves": get_all_valves(),
            "sensors": {
                "temperature_humidity": temp_data,
                "pressure": pressure_data
            },
            "flow": flow_data,
            "power": power_data,
            "modbus": {
                "connected": modbus_client.is_connected,
                "last_error": modbus_client.last_error
            }
        }
        
    except Exception as e:
        logger.error(f"Error collecting telemetry: {e}")
        return {
            "error": str(e),
            "timestamp": datetime.utcnow().isoformat()
        }


async def broadcast_alert(severity: str, message: str, data: dict = None):
    """Broadcast alert to all connected WebSocket clients"""
    alert = {
        "type": "alert",
        "data": {
            "severity": severity,
            "message": message,
            "details": data,
            "timestamp": datetime.utcnow().isoformat()
        }
    }
    await connection_manager.broadcast(alert)
