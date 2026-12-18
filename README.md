# Smart Valve Controller - IoT SCADA Web Application

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLOUD / SERVER                           │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐   │
│  │   FastAPI   │  │   InfluxDB   │  │     React Frontend  │   │
│  │  Backend    │  │  Time Series │  │  SCADA Dashboard    │   │
│  │  (REST+WS)  │  │   Database   │  │  (Port 3000)        │   │
│  └──────┬──────┘  └──────────────┘  └─────────────────────┘   │
│         │                                                       │
└─────────┼───────────────────────────────────────────────────────┘
          │ WebSocket / REST API
          │
┌─────────┼───────────────────────────────────────────────────────┐
│         │          EDGE GATEWAY (Raspberry Pi 5)                │
│  ┌──────┴──────┐  ┌──────────────┐  ┌─────────────────────┐   │
│  │ IoT Client  │  │   Modbus     │  │   Sensor Manager    │   │
│  │  Service    │  │   RTU Client │  │   (Temp/Humidity)   │   │
│  └──────┬──────┘  └──────┬───────┘  └──────────┬──────────┘   │
│         │                │                      │               │
└─────────┼────────────────┼──────────────────────┼───────────────┘
          │                │                      │
┌─────────┼────────────────┼──────────────────────┼───────────────┐
│         │          FIELD DEVICES                 │               │
│  ┌──────┴──────┐  ┌──────┴───────┐  ┌──────────┴──────────┐   │
│  │ Ultrasonic  │  │   Butterfly  │  │   Temperature &     │   │
│  │ Flow Meter  │  │   Valve      │  │   Humidity Sensor   │   │
│  │ (RS485)     │  │   (400mm)    │  │   (DHT22)           │   │
│  └─────────────┘  └──────────────┘  └─────────────────────┘   │
│                                                                 │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐   │
│  │ Water       │  │   Master     │  │   Solar Power       │   │
│  │ Pressure    │  │   Pump       │  │   System            │   │
│  │ Sensor      │  │   (40-50HP)  │  │   (160W/70AH)       │   │
│  └─────────────┘  └──────────────┘  └─────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Technology Stack

### Backend
- **Python 3.11+** with **FastAPI** - High-performance async API
- **pymodbus** - Modbus RTU communication via RS485
- **SQLAlchemy** - ORM for user management and configuration
- **SQLite/PostgreSQL** - Relational database for users, settings, audit logs
- **InfluxDB** - Time-series database for telemetry data
- **python-telegram-bot** - Telegram alert integration
- **uvicorn** - ASGI server

### Frontend
- **React 18** with **TypeScript**
- **Vite** - Fast build tool
- **Recharts** - Data visualization charts
- **Socket.io** - Real-time WebSocket communication
- **Tailwind CSS** - Styling framework
- **Lucide React** - Icons

### Edge (Raspberry Pi 5)
- **Python 3** with **pymodbus** - Modbus RTU master
- **RPi.GPIO** - GPIO control for relays and actuators
- **Adafruit DHT** - Temperature/humidity sensor reading
- **SPIDEv** - SPI communication for ADC

## Database Schema

### SQLite (Relational - Users & Config)
```sql
-- Users table for authentication
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'viewer',  -- admin, operator, viewer
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- System configuration
CREATE TABLE system_config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    config_key VARCHAR(50) UNIQUE NOT NULL,
    config_value TEXT,
    description VARCHAR(200),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Alert thresholds
CREATE TABLE alert_thresholds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    metric_name VARCHAR(50) NOT NULL,
    min_value FLOAT,
    max_value FLOAT,
    alert_enabled BOOLEAN DEFAULT TRUE,
    telegram_notify BOOLEAN DEFAULT TRUE,
    email_notify BOOLEAN DEFAULT FALSE,
    webhook_url VARCHAR(200)
);

-- Audit log for all commands
CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action VARCHAR(50) NOT NULL,
    target VARCHAR(50),
    value TEXT,
    ip_address VARCHAR(45),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### InfluxDB (Time-Series - Telemetry)
```
Measurement: sensor_data
  tags: device_id, device_type, location
  fields: value (float)
  timestamp: nanosecond precision

Measurement: pump_status
  tags: pump_id, location
  fields: state (int), power_kw (float), fault_code (int)

Measurement: valve_position
  tags: valve_id, valve_type, location
  fields: position_percent (float), motor_current (float)

Measurement: power_system
  tags: system_id
  fields: solar_voltage (float), solar_current (float), 
          battery_voltage (float), battery_soc (float),
          charge_current (float)

Measurement: flow_data
  tags: meter_id, pipe_size
  fields: flow_rate (float), total_volume (float), 
          velocity (float), temperature (float)
```

## API Endpoints

### Authentication
```
POST   /api/auth/login          - Login and get JWT token
POST   /api/auth/register       - Register new user (admin only)
POST   /api/auth/refresh        - Refresh JWT token
GET    /api/auth/me             - Get current user info
```

### Real-Time Data (WebSocket)
```
WS     /ws/telemetry            - Live sensor data stream
WS     /ws/status               - Live device status updates
WS     /ws/alerts               - Real-time alert notifications
```

### Device Management
```
GET    /api/devices              - List all devices
GET    /api/devices/:id          - Get device details
POST   /api/devices/:id/command  - Send command to device
GET    /api/devices/:id/status   - Get device status
GET    /api/devices/:id/history  - Get device history
```

### Pump Control
```
GET    /api/pump/status          - Get pump status
POST   /api/pump/start           - Start pump
POST   /api/pump/stop            - Stop pump
POST   /api/pump/emergency-stop  - Emergency stop
```

### Valve Control
```
GET    /api/valves                - List all valves
GET    /api/valves/:id/status     - Get valve position/status
POST   /api/valves/:id/position   - Set valve position (0/25/50/100%)
POST   /api/valves/:id/open       - Open valve fully
POST   /api/valves/:id/close      - Close valve fully
```

### Sensor Data
```
GET    /api/sensors               - List all sensors
GET    /api/sensors/:type         - Get sensor by type (temp/humidity/pressure)
GET    /api/sensors/:id/current   - Get current reading
GET    /api/sensors/:id/history   - Get historical data
```

### Analytics & Reports
```
GET    /api/analytics/flow        - Flow rate analytics
GET    /api/analytics/power       - Power system analytics
GET    /api/analytics/consumption - Water consumption summary
GET    /api/reports/daily         - Daily report
GET    /api/reports/export        - Export data (CSV/PDF)
```

### Alerts & Configuration
```
GET    /api/alerts                - Get alert history
PUT    /api/alerts/:id/acknowledge - Acknowledge alert
GET    /api/config                - Get system configuration
PUT    /api/config                - Update system configuration
POST   /api/config/test-telegram  - Test Telegram notification
```

## Setup Instructions

### Backend Setup
```bash
cd smart-valve-controller/backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
cp .env.example .env  # Configure your settings
alembic upgrade head  # Run migrations
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Setup
```bash
cd smart-valve-controller/frontend
npm install
npm run dev  # Starts on http://localhost:3000
```

### Edge Gateway Setup (Raspberry Pi 5)
```bash
cd smart-valve-controller/edge
pip install -r requirements.txt
sudo cp smart-valve.service /etc/systemd/system/
sudo systemctl enable smart-valve.service
sudo systemctl start smart-valve.service
```

## Default Credentials
- **Admin:** admin / admin123 (change immediately!)
- **Operator:** operator / operator123

## Safety Features
- Failsafe logic: Pump won't start if pressure > configured max
- Emergency stop button available on dashboard
- All commands logged with user attribution
- Role-based access control (Admin, Operator, Viewer)
- Telegram alerts for critical events

---

## Credits

**Developed by [Ziprion](https://ziprion.com)** — Kolkata, India  
📩 support@ziprion.com · 🌐 [ziprion.com](https://ziprion.com)
