"""
Configuration settings for Smart Valve Controller
"""
from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # Application
    APP_NAME: str = "Smart Valve Controller"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    
    # Database (SQLite for users/config)
    DATABASE_URL: str = "sqlite+aiosqlite:///./data/smart_valve.db"
    
    # InfluxDB (Time-series telemetry)
    INFLUXDB_URL: str = "http://localhost:8086"
    INFLUXDB_TOKEN: str = ""
    INFLUXDB_ORG: str = "smart-valve"
    INFLUXDB_BUCKET: str = "telemetry"
    
    # Modbus RTU Configuration
    MODBUS_PORT: str = "/dev/ttyUSB0"  # RS485 adapter
    MODBUS_BAUDRATE: int = 9600
    MODBUS_PARITY: str = "N"
    MODBUS_STOPBITS: int = 1
    MODBUS_BYTESIZE: int = 8
    MODBUS_TIMEOUT: float = 3.0
    
    # Flow Meter Modbus Settings
    FLOW_METER_SLAVE_ID: int = 1
    FLOW_METER_REGISTER_FLOW_RATE: int = 0
    FLOW_METER_REGISTER_TOTAL_VOLUME: int = 2
    FLOW_METER_REGISTER_VELOCITY: int = 4
    
    # Pump Control
    PUMP_RELAY_GPIO: int = 17  # GPIO pin for pump relay
    PUMP_MAX_PRESSURE_PSI: float = 800.0  # Failsafe pressure limit
    
    # Valve Control
    VALVE_1_GPIO_PWM: int = 18  # PWM pin for valve 1
    VALVE_1_OPEN_PIN: int = 22  # Direction pin
    VALVE_1_CLOSE_PIN: int = 23
    VALVE_MOTOR_SPEED: int = 50  # PWM duty cycle (0-100)
    
    # Sensors
    DHT_SENSOR_PIN: int = 4  # GPIO for DHT22
    PRESSURE_SENSOR_CHANNEL: int = 0  # ADC channel for pressure sensor
    PRESSURE_SENSOR_MAX_PSI: float = 1000.0
    PRESSURE_SENSOR_MAX_VOLTAGE: float = 5.0
    
    # Solar Power System Monitoring
    SOLAR_VOLTAGE_PIN: int = 1  # ADC channel
    SOLAR_CURRENT_PIN: int = 2
    BATTERY_VOLTAGE_PIN: int = 3
    BATTERY_SOC_PIN: int = 4
    
    # Telegram Bot Integration
    TELEGRAM_BOT_TOKEN: str = ""
    TELEGRAM_CHAT_ID: str = ""
    
    # WebSocket Configuration
    WS_HEARTBEAT_INTERVAL: int = 30  # seconds
    TELEMETRY_UPDATE_INTERVAL: float = 1.0  # seconds
    
    # CORS
    CORS_ORIGINS: list = ["http://localhost:3000", "http://localhost:5173"]
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


# Create global settings instance
settings = Settings()


# Ensure data directory exists
os.makedirs("data", exist_ok=True)
