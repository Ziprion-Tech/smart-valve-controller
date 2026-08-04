"""
Database models for Smart Valve Controller
"""
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime

Base = declarative_base()


class User(Base):
    """User model for authentication and authorization"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100))
    role = Column(String(20), default="viewer")  # admin, operator, viewer
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    audit_logs = relationship("AuditLog", back_populates="user")


class SystemConfig(Base):
    """System configuration parameters"""
    __tablename__ = "system_config"
    
    id = Column(Integer, primary_key=True, index=True)
    config_key = Column(String(50), unique=True, nullable=False, index=True)
    config_value = Column(Text)
    config_type = Column(String(20), default="string")  # string, int, float, bool
    description = Column(String(200))
    is_sensitive = Column(Boolean, default=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class AlertThreshold(Base):
    """Alert threshold configuration for metrics"""
    __tablename__ = "alert_thresholds"
    
    id = Column(Integer, primary_key=True, index=True)
    metric_name = Column(String(50), nullable=False, index=True)
    display_name = Column(String(100))
    min_value = Column(Float)
    max_value = Column(Float)
    alert_enabled = Column(Boolean, default=True)
    telegram_notify = Column(Boolean, default=True)
    email_notify = Column(Boolean, default=False)
    webhook_url = Column(String(200))
    cooldown_minutes = Column(Integer, default=5)  # Minimum time between alerts
    last_alert_time = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)


class AuditLog(Base):
    """Audit log for tracking all user actions"""
    __tablename__ = "audit_log"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    username = Column(String(50))
    action = Column(String(50), nullable=False)  # login, pump_start, valve_set, etc.
    target = Column(String(50))  # pump, valve_1, valve_2, etc.
    value = Column(String(100))  # Action value (e.g., "50%" for valve)
    ip_address = Column(String(45))
    user_agent = Column(String(200))
    result = Column(String(20), default="success")  # success, failure, error
    error_message = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Relationships
    user = relationship("User", back_populates="audit_logs")


class AlertHistory(Base):
    """History of all triggered alerts"""
    __tablename__ = "alert_history"
    
    id = Column(Integer, primary_key=True, index=True)
    threshold_id = Column(Integer, ForeignKey("alert_thresholds.id"))
    metric_name = Column(String(50), nullable=False)
    severity = Column(String(20), default="warning")  # info, warning, critical
    message = Column(Text, nullable=False)
    current_value = Column(Float)
    threshold_value = Column(Float)
    acknowledged = Column(Boolean, default=False)
    acknowledged_by = Column(String(50))
    acknowledged_at = Column(DateTime)
    telegram_sent = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)


class DeviceConfig(Base):
    """Configuration for IoT devices"""
    __tablename__ = "device_config"
    
    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(String(50), unique=True, nullable=False, index=True)
    device_name = Column(String(100), nullable=False)
    device_type = Column(String(30), nullable=False)  # pump, valve, sensor, flow_meter
    location = Column(String(100))
    description = Column(Text)
    modbus_slave_id = Column(Integer)
    modbus_register_start = Column(Integer)
    gpio_pin = Column(Integer)
    is_enabled = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ValveConfiguration(Base):
    """Specific configuration for valve controllers"""
    __tablename__ = "valve_configurations"
    
    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(String(50), ForeignKey("device_config.device_id"), unique=True)
    valve_type = Column(String(30))  # butterfly, gate
    size_mm = Column(Integer)  # Valve size in mm (80-500)
    position_steps = Column(String(50), default="0,25,50,100,100")  # Allowed positions
    open_time_seconds = Column(Float, default=30.0)  # Time to fully open
    close_time_seconds = Column(Float, default=30.0)  # Time to fully close
    current_position = Column(Float, default=0.0)  # Current position percentage
    last_command_time = Column(DateTime)
