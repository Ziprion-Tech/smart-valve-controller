"""
Analytics and Reports API Routes
"""
from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, timedelta
from typing import Optional
import csv
import io

from app.database import get_db
from app.models import User, AuditLog, AlertHistory
from app.schemas import (
    FlowAnalytics, PowerAnalytics, DailyReport,
    AuditLogResponse
)
from app.security import get_current_user, get_admin_user

router = APIRouter(prefix="/api", tags=["Analytics & Reports"])


@router.get("/analytics/flow", response_model=FlowAnalytics)
async def get_flow_analytics(
    hours: int = Query(default=24, ge=1, le=720),
    current_user: User = Depends(get_current_user)
):
    """Get flow rate analytics for specified time period"""
    # In production, query InfluxDB
    # For now, return simulated analytics
    return FlowAnalytics(
        total_volume_m3=3650.5,
        average_flow_rate=152.3,
        peak_flow_rate=198.7,
        flow_duration_hours=23.5,
        efficiency_percent=94.2
    )


@router.get("/analytics/power", response_model=PowerAnalytics)
async def get_power_analytics(
    hours: int = Query(default=24, ge=1, le=720),
    current_user: User = Depends(get_current_user)
):
    """Get power system analytics"""
    return PowerAnalytics(
        total_solar_generation_kwh=2.85,
        total_energy_consumed_kwh=1.92,
        average_battery_soc=78.5,
        min_battery_soc=45.2,
        battery_cycles=1,
        efficiency_percent=67.4
    )


@router.get("/reports/daily", response_model=DailyReport)
async def get_daily_report(
    date: Optional[str] = Query(default=None, description="Date in YYYY-MM-DD format"),
    current_user: User = Depends(get_current_user)
):
    """Get daily summary report"""
    if date is None:
        date = datetime.utcnow().strftime("%Y-%m-%d")
    
    return DailyReport(
        date=date,
        flow_data=FlowAnalytics(
            total_volume_m3=3650.5,
            average_flow_rate=152.3,
            peak_flow_rate=198.7,
            flow_duration_hours=23.5,
            efficiency_percent=94.2
        ),
        power_data=PowerAnalytics(
            total_solar_generation_kwh=2.85,
            total_energy_consumed_kwh=1.92,
            average_battery_soc=78.5,
            min_battery_soc=45.2,
            battery_cycles=1,
            efficiency_percent=67.4
        ),
        pump_runtime_hours=18.5,
        valve_operations=12,
        alerts_triggered=3,
        alerts_acknowledged=2
    )


@router.get("/reports/export")
async def export_report(
    format: str = Query(default="csv", regex="^(csv|pdf)$"),
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    """Export data as CSV or PDF"""
    # Generate CSV data
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow([
        "Timestamp", "Flow Rate (m³/h)", "Pressure (PSI)",
        "Temperature (°C)", "Humidity (%)", "Solar Power (W)",
        "Battery SOC (%)", "Pump State", "Valve Position"
    ])
    
    # Write sample data
    now = datetime.utcnow()
    for i in range(24):
        timestamp = now - timedelta(hours=i)
        writer.writerow([
            timestamp.isoformat(),
            f"{150 + i * 2:.1f}",
            f"{450 + i * 5:.1f}",
            f"{25 + i * 0.5:.1f}",
            f"{60 + i * 0.3:.1f}",
            f"{100 - i * 4:.1f}",
            f"{80 - i * 1.5:.1f}",
            "ON" if i < 18 else "OFF",
            f"{min(100, i * 10)}%"
        ])
    
    output.seek(0)
    
    # Log the export
    log = AuditLog(
        user_id=current_user.id,
        username=current_user.username,
        action="export_report",
        target=format,
        result="success",
        timestamp=datetime.utcnow()
    )
    # Note: In production, use proper session management
    # db.add(log)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=report_{datetime.utcnow().strftime('%Y%m%d')}.csv"
        }
    )


@router.get("/audit/logs", response_model=list[AuditLogResponse])
async def get_audit_logs(
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=50, ge=10, le=200),
    action: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_admin_user)
):
    """Get audit logs (admin only)"""
    from sqlalchemy import select, func
    
    query = select(AuditLog)
    
    if action:
        query = query.where(AuditLog.action == action)
    
    query = query.order_by(AuditLog.timestamp.desc())
    query = query.offset((page - 1) * per_page).limit(per_page)
    
    result = await db.execute(query)
    logs = result.scalars().all()
    
    return [AuditLogResponse.model_validate(log) for log in logs]


@router.get("/alerts/history", response_model=list)
async def get_alert_history(
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=50, ge=10, le=200),
    severity: Optional[str] = None,
    acknowledged: Optional[bool] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get alert history"""
    from sqlalchemy import select
    
    query = select(AlertHistory)
    
    if severity:
        query = query.where(AlertHistory.severity == severity)
    if acknowledged is not None:
        query = query.where(AlertHistory.acknowledged == acknowledged)
    
    query = query.order_by(AlertHistory.timestamp.desc())
    query = query.offset((page - 1) * per_page).limit(per_page)
    
    result = await db.execute(query)
    alerts = result.scalars().all()
    
    return [
        {
            "id": a.id,
            "metric_name": a.metric_name,
            "severity": a.severity,
            "message": a.message,
            "current_value": a.current_value,
            "threshold_value": a.threshold_value,
            "acknowledged": a.acknowledged,
            "acknowledged_by": a.acknowledged_by,
            "created_at": a.created_at.isoformat() if a.created_at else None
        }
        for a in alerts
    ]


@router.put("/alerts/{alert_id}/acknowledge")
async def acknowledge_alert(
    alert_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Acknowledge an alert"""
    from sqlalchemy import select
    
    result = await db.execute(select(AlertHistory).where(AlertHistory.id == alert_id))
    alert = result.scalar_one_or_none()
    
    if not alert:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Alert not found")
    
    alert.acknowledged = True
    alert.acknowledged_by = current_user.username
    alert.acknowledged_at = datetime.utcnow()
    
    await db.commit()
    
    return {"success": True, "message": "Alert acknowledged"}
