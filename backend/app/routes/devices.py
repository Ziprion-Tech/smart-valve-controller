"""
Device Control API Routes - Pump and Valve
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime
from typing import List

from app.database import get_db
from app.models import User, AuditLog
from app.schemas import (
    PumpStatus, PumpCommand, ValveStatus, ValveCommand,
    ApiResponse
)
from app.security import get_current_user, get_operator_user
from app.device_controller import (
    pump_controller, get_valve_controller, get_all_valves,
    PumpState
)

router = APIRouter(prefix="/api", tags=["Device Control"])


# ============ Pump Endpoints ============

@router.get("/pump/status", response_model=PumpStatus)
async def get_pump_status(current_user: User = Depends(get_current_user)):
    """Get current pump status"""
    status_data = pump_controller.get_status()
    return PumpStatus(**status_data)


@router.post("/pump/start", response_model=ApiResponse)
async def start_pump(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_operator_user)
):
    """Start the master pump (operator/admin only)"""
    result = await pump_controller.start()
    
    # Log the action
    log = AuditLog(
        user_id=current_user.id,
        username=current_user.username,
        action="pump_start",
        target="master_pump",
        result="success" if result.get("success") else "failure",
        error_message=result.get("error"),
        timestamp=datetime.utcnow()
    )
    db.add(log)
    await db.commit()
    
    return ApiResponse(
        success=result.get("success", False),
        message=result.get("message", result.get("error", "Unknown result")),
        data=result
    )


@router.post("/pump/stop", response_model=ApiResponse)
async def stop_pump(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_operator_user)
):
    """Stop the master pump (operator/admin only)"""
    result = await pump_controller.stop()
    
    # Log the action
    log = AuditLog(
        user_id=current_user.id,
        username=current_user.username,
        action="pump_stop",
        target="master_pump",
        result="success" if result.get("success") else "failure",
        error_message=result.get("error"),
        timestamp=datetime.utcnow()
    )
    db.add(log)
    await db.commit()
    
    return ApiResponse(
        success=result.get("success", False),
        message=result.get("message", result.get("error", "Unknown result")),
        data=result
    )


@router.post("/pump/emergency-stop", response_model=ApiResponse)
async def emergency_stop_pump(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_operator_user)
):
    """Emergency stop the master pump (operator/admin only)"""
    result = await pump_controller.emergency_stop()
    
    # Log the action (critical action)
    log = AuditLog(
        user_id=current_user.id,
        username=current_user.username,
        action="pump_emergency_stop",
        target="master_pump",
        result="success" if result.get("success") else "failure",
        error_message=result.get("error"),
        timestamp=datetime.utcnow()
    )
    db.add(log)
    await db.commit()
    
    return ApiResponse(
        success=result.get("success", False),
        message=result.get("message", result.get("error", "Unknown result")),
        data=result
    )


# ============ Valve Endpoints ============

@router.get("/valves", response_model=List[ValveStatus])
async def list_valves(current_user: User = Depends(get_current_user)):
    """Get status of all valves"""
    valves = get_all_valves()
    return [ValveStatus(**v) for v in valves]


@router.get("/valves/{device_id}/status", response_model=ValveStatus)
async def get_valve_status(
    device_id: str,
    current_user: User = Depends(get_current_user)
):
    """Get specific valve status"""
    valve = get_valve_controller(device_id)
    if not valve:
        raise HTTPException(status_code=404, detail="Valve not found")
    
    return ValveStatus(**valve.get_status())


@router.post("/valves/{device_id}/position", response_model=ApiResponse)
async def set_valve_position(
    device_id: str,
    command: ValveCommand,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_operator_user)
):
    """Set valve position (0, 25, 50, or 100%) - operator/admin only"""
    valve = get_valve_controller(device_id)
    if not valve:
        raise HTTPException(status_code=404, detail="Valve not found")
    
    result = await valve.set_position(command.position)
    
    # Log the action
    log = AuditLog(
        user_id=current_user.id,
        username=current_user.username,
        action="valve_set_position",
        target=device_id,
        value=f"{command.position}%",
        result="success" if result.get("success") else "failure",
        error_message=result.get("error"),
        timestamp=datetime.utcnow()
    )
    db.add(log)
    await db.commit()
    
    return ApiResponse(
        success=result.get("success", False),
        message=result.get("message", result.get("error", "Unknown result")),
        data=result
    )


@router.post("/valves/{device_id}/open", response_model=ApiResponse)
async def open_valve(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_operator_user)
):
    """Open valve fully (100%) - operator/admin only"""
    valve = get_valve_controller(device_id)
    if not valve:
        raise HTTPException(status_code=404, detail="Valve not found")
    
    result = await valve.open_full()
    
    # Log the action
    log = AuditLog(
        user_id=current_user.id,
        username=current_user.username,
        action="valve_open",
        target=device_id,
        value="100%",
        result="success" if result.get("success") else "failure",
        timestamp=datetime.utcnow()
    )
    db.add(log)
    await db.commit()
    
    return ApiResponse(
        success=result.get("success", False),
        message=result.get("message", result.get("error", "Unknown result")),
        data=result
    )


@router.post("/valves/{device_id}/close", response_model=ApiResponse)
async def close_valve(
    device_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_operator_user)
):
    """Close valve fully (0%) - operator/admin only"""
    valve = get_valve_controller(device_id)
    if not valve:
        raise HTTPException(status_code=404, detail="Valve not found")
    
    result = await valve.close_full()
    
    # Log the action
    log = AuditLog(
        user_id=current_user.id,
        username=current_user.username,
        action="valve_close",
        target=device_id,
        value="0%",
        result="success" if result.get("success") else "failure",
        timestamp=datetime.utcnow()
    )
    db.add(log)
    await db.commit()
    
    return ApiResponse(
        success=result.get("success", False),
        message=result.get("message", result.get("error", "Unknown result")),
        data=result
    )
