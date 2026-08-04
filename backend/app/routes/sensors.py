"""
Sensor and Telemetry API Routes
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timedelta
from typing import Optional, List

from app.database import get_db
from app.models import User
from app.schemas import (
    TemperatureHumidity, PressureReading, FlowMeterData,
    PowerSystemStatus, HistoricalDataResponse, HistoricalDataPoint
)
from app.security import get_current_user
from app.sensor_manager import sensor_manager
from app.modbus_client import modbus_client

router = APIRouter(prefix="/api/sensors", tags=["Sensors & Telemetry"])


@router.get("/temperature-humidity", response_model=TemperatureHumidity)
async def get_temperature_humidity(current_user: User = Depends(get_current_user)):
    """Get current temperature and humidity readings"""
    data = await sensor_manager.temp_humidity.read()
    return TemperatureHumidity(**data)


@router.get("/pressure", response_model=PressureReading)
async def get_pressure(current_user: User = Depends(get_current_user)):
    """Get current pipeline pressure reading"""
    data = await sensor_manager.pressure.read()
    return PressureReading(**data)


@router.get("/flow", response_model=FlowMeterData)
async def get_flow_data(current_user: User = Depends(get_current_user)):
    """Get current flow meter data from RS485 Modbus"""
    data = await modbus_client.read_flow_data()
    if data:
        return FlowMeterData(**data)
    # Return default if no data
    return FlowMeterData(
        flow_rate_m3h=0.0,
        flow_rate_lps=0.0,
        total_volume_m3=0.0,
        velocity_ms=0.0,
        timestamp=datetime.utcnow()
    )


@router.get("/power", response_model=PowerSystemStatus)
async def get_power_status(current_user: User = Depends(get_current_user)):
    """Get solar power system status"""
    main_data = await sensor_manager.power.read_main_system()
    secondary_data = await sensor_manager.power.read_secondary_system()
    
    if main_data is None:
        main_data = {}
    
    combined = {**main_data}
    if secondary_data:
        combined.update(secondary_data)
    
    return PowerSystemStatus(**combined)


@router.get("/all")
async def get_all_sensors(current_user: User = Depends(get_current_user)):
    """Get readings from all sensors at once"""
    temp_data = await sensor_manager.temp_humidity.read()
    pressure_data = await sensor_manager.pressure.read()
    flow_data = await modbus_client.read_flow_data()
    power_data = await sensor_manager.power.read_main_system()
    
    return {
        "temperature_humidity": temp_data,
        "pressure": pressure_data,
        "flow": flow_data,
        "power": power_data,
        "timestamp": datetime.utcnow().isoformat()
    }


@router.get("/flow/history", response_model=HistoricalDataResponse)
async def get_flow_history(
    hours: int = Query(default=24, ge=1, le=720),
    current_user: User = Depends(get_current_user)
):
    """Get historical flow rate data"""
    # In production, this would query InfluxDB
    # For now, return simulated historical data
    import random
    now = datetime.utcnow()
    
    data_points = []
    for i in range(hours * 4):  # Every 15 minutes
        timestamp = now - timedelta(minutes=15 * i)
        value = 150 + random.uniform(-30, 30)  # Simulated flow rate
        data_points.append(HistoricalDataPoint(
            timestamp=timestamp,
            value=round(value, 2)
        ))
    
    return HistoricalDataResponse(
        metric="flow_rate_m3h",
        unit="m³/h",
        data=sorted(data_points, key=lambda x: x.timestamp),
        start_time=now - timedelta(hours=hours),
        end_time=now
    )


@router.get("/power/history", response_model=HistoricalDataResponse)
async def get_power_history(
    hours: int = Query(default=24, ge=1, le=720),
    current_user: User = Depends(get_current_user)
):
    """Get historical power system data"""
    import random
    now = datetime.utcnow()
    
    data_points = []
    for i in range(hours * 4):
        timestamp = now - timedelta(minutes=15 * i)
        # Simulate solar power curve (peaks at noon)
        hour = (timestamp.hour + timestamp.minute / 60) % 24
        solar_factor = max(0, (6 - abs(hour - 12)) / 6)
        value = 100 * solar_factor + random.uniform(-10, 10)
        data_points.append(HistoricalDataPoint(
            timestamp=timestamp,
            value=round(max(0, value), 2)
        ))
    
    return HistoricalDataResponse(
        metric="solar_power_w",
        unit="Watts",
        data=sorted(data_points, key=lambda x: x.timestamp),
        start_time=now - timedelta(hours=hours),
        end_time=now
    )


@router.get("/pressure/history", response_model=HistoricalDataResponse)
async def get_pressure_history(
    hours: int = Query(default=24, ge=1, le=720),
    current_user: User = Depends(get_current_user)
):
    """Get historical pressure data"""
    import random
    now = datetime.utcnow()
    
    data_points = []
    for i in range(hours * 4):
        timestamp = now - timedelta(minutes=15 * i)
        value = 450 + random.uniform(-50, 50)  # Simulated pressure
        data_points.append(HistoricalDataPoint(
            timestamp=timestamp,
            value=round(value, 2)
        ))
    
    return HistoricalDataResponse(
        metric="pressure_psi",
        unit="PSI",
        data=sorted(data_points, key=lambda x: x.timestamp),
        start_time=now - timedelta(hours=hours),
        end_time=now
    )


@router.get("/modbus/status")
async def get_modbus_status(current_user: User = Depends(get_current_user)):
    """Get Modbus communication status"""
    return modbus_client.get_status()
