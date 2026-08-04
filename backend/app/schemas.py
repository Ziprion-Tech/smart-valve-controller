"""
Pydantic schemas for request/response validation
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ============ Enums ============
class UserRole(str, Enum):
    ADMIN = "admin"
    OPERATOR = "operator"
    VIEWER = "viewer"


class PumpState(str, Enum):
    OFF = "off"
    ON = "on"
    FAULT = "fault"
    STARTING = "starting"
    STOPPING = "stopping"


class ValvePosition(str, Enum):
    CLOSED = "closed"
    QUARTER = "25"
    HALF = "50"
    FULL = "100"


class AlertSeverity(str, Enum):
    INFO = "info"
    WARNING = "warning"
    CRITICAL = "critical"


class DeviceType(str, Enum):
    PUMP = "pump"
    VALVE = "valve"
    SENSOR = "sensor"
    FLOW_METER = "flow_meter"


# ============ Authentication Schemas ============
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    full_name: Optional[str] = None
    role: UserRole = UserRole.VIEWER


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class LoginRequest(BaseModel):
    username: str
    password: str


# ============ Device Schemas ============
class DeviceBase(BaseModel):
    device_id: str
    device_name: str
    device_type: DeviceType
    location: Optional[str] = None
    description: Optional[str] = None


class DeviceCreate(DeviceBase):
    modbus_slave_id: Optional[int] = None
    gpio_pin: Optional[int] = None


class DeviceResponse(DeviceBase):
    id: int
    is_enabled: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


# ============ Pump Schemas ============
class PumpStatus(BaseModel):
    state: PumpState
    power_kw: Optional[float] = None
    voltage: Optional[float] = None
    current: Optional[float] = None
    fault_code: Optional[int] = None
    fault_message: Optional[str] = None
    runtime_hours: Optional[float] = None
    last_start_time: Optional[datetime] = None
    last_stop_time: Optional[datetime] = None


class PumpCommand(BaseModel):
    command: str = Field(..., pattern="^(start|stop|emergency_stop)$")


# ============ Valve Schemas ============
class ValveStatus(BaseModel):
    device_id: str
    position_percent: float = Field(..., ge=0, le=100)
    position_label: str  # "Closed", "25%", "50%", "100%", "Open"
    motor_current: Optional[float] = None
    is_moving: bool = False
    target_position: Optional[float] = None
    valve_type: Optional[str] = None
    size_mm: Optional[int] = None
    last_command_time: Optional[datetime] = None


class ValveCommand(BaseModel):
    position: float = Field(..., ge=0, le=100)  # 0, 25, 50, 100


class ValvePositionStep(BaseModel):
    position: float = Field(..., ge=0, le=100)
    label: str


# ============ Sensor Schemas ============
class SensorReading(BaseModel):
    sensor_id: str
    sensor_type: str
    value: float
    unit: str
    timestamp: datetime
    quality: str = "good"  # good, uncertain, bad


class TemperatureHumidity(BaseModel):
    temperature_celsius: float
    temperature_fahrenheit: float
    humidity_percent: float
    heat_index_celsius: float
    timestamp: datetime


class PressureReading(BaseModel):
    value_psi: float
    value_bar: float
    value_mpa: float
    timestamp: datetime


class FlowMeterData(BaseModel):
    flow_rate_m3h: float
    flow_rate_lps: float  # liters per second
    total_volume_m3: float
    velocity_ms: float
    pipe_fill_percent: Optional[float] = None
    timestamp: datetime


# ============ Power System Schemas ============
class PowerSystemStatus(BaseModel):
    # Main Solar System (160W/70AH)
    solar_voltage: float
    solar_current: float
    solar_power_w: float
    battery_voltage: float
    battery_soc: float  # State of Charge (0-100%)
    charge_current: float
    load_current: float
    # Secondary System (for Flow Meter)
    secondary_solar_voltage: Optional[float] = None
    secondary_battery_voltage: Optional[float] = None
    secondary_battery_soc: Optional[float] = None
    timestamp: datetime


# ============ Telemetry Schemas ============
class TelemetryData(BaseModel):
    timestamp: datetime
    pump: Optional[PumpStatus] = None
    valves: List[ValveStatus] = []
    sensors: List[SensorReading] = []
    flow: Optional[FlowMeterData] = None
    power: Optional[PowerSystemStatus] = None
    temperature_humidity: Optional[TemperatureHumidity] = None


class HistoricalDataPoint(BaseModel):
    timestamp: datetime
    value: float


class HistoricalDataResponse(BaseModel):
    metric: str
    unit: str
    data: List[HistoricalDataPoint]
    start_time: datetime
    end_time: datetime


# ============ Alert Schemas ============
class AlertThresholdCreate(BaseModel):
    metric_name: str
    display_name: Optional[str] = None
    min_value: Optional[float] = None
    max_value: Optional[float] = None
    alert_enabled: bool = True
    telegram_notify: bool = True
    cooldown_minutes: int = 5


class AlertThresholdResponse(AlertThresholdCreate):
    id: int
    last_alert_time: Optional[datetime]
    created_at: datetime
    
    class Config:
        from_attributes = True


class AlertHistoryResponse(BaseModel):
    id: int
    metric_name: str
    severity: AlertSeverity
    message: str
    current_value: Optional[float]
    threshold_value: Optional[float]
    acknowledged: bool
    acknowledged_by: Optional[str]
    created_at: datetime
    
    class Config:
        from_attributes = True


# ============ Audit Log Schemas ============
class AuditLogResponse(BaseModel):
    id: int
    username: Optional[str]
    action: str
    target: Optional[str]
    value: Optional[str]
    result: str
    timestamp: datetime
    
    class Config:
        from_attributes = True


# ============ System Config Schemas ============
class SystemConfigResponse(BaseModel):
    config_key: str
    config_value: Optional[str]
    config_type: str
    description: Optional[str]
    
    class Config:
        from_attributes = True


class SystemConfigUpdate(BaseModel):
    config_value: str
    config_type: Optional[str] = None
    description: Optional[str] = None


# ============ API Response Wrappers ============
class ApiResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None


class PaginatedResponse(BaseModel):
    items: List[dict]
    total: int
    page: int
    per_page: int
    pages: int


# ============ WebSocket Messages ============
class WSMessage(BaseModel):
    type: str  # telemetry, status, alert, command_response
    data: dict
    timestamp: datetime = Field(default_factory=datetime.utcnow)


# ============ Analytics Schemas ============
class FlowAnalytics(BaseModel):
    total_volume_m3: float
    average_flow_rate: float
    peak_flow_rate: float
    flow_duration_hours: float
    efficiency_percent: Optional[float] = None


class PowerAnalytics(BaseModel):
    total_solar_generation_kwh: float
    total_energy_consumed_kwh: float
    average_battery_soc: float
    min_battery_soc: float
    battery_cycles: int
    efficiency_percent: Optional[float] = None


class DailyReport(BaseModel):
    date: str
    flow_data: FlowAnalytics
    power_data: PowerAnalytics
    pump_runtime_hours: float
    valve_operations: int
    alerts_triggered: int
    alerts_acknowledged: int
