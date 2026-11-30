"""
Device Controller for pump and valve actuation
Handles GPIO control for Raspberry Pi 5
"""
import asyncio
import logging
from datetime import datetime
from typing import Optional, Dict, Any, List
from enum import Enum
from app.config import settings

logger = logging.getLogger(__name__)

# Try to import GPIO library
try:
    import RPi.GPIO as GPIO
    GPIO_AVAILABLE = True
except ImportError:
    GPIO_AVAILABLE = False
    logger.warning("GPIO library not available - running in simulation mode")


class PumpState(Enum):
    OFF = "off"
    ON = "on"
    FAULT = "fault"
    STARTING = "starting"
    STOPPING = "stopping"


class PumpController:
    """Controller for 40-50 HP Master Pump via 10kW relay"""
    
    def __init__(self):
        self.state = PumpState.OFF
        self.relay_pin = settings.PUMP_RELAY_GPIO
        self.power_kw: Optional[float] = None
        self.voltage: Optional[float] = None
        self.current: Optional[float] = None
        self.fault_code: Optional[int] = None
        self.fault_message: Optional[str] = None
        self.runtime_hours: float = 0.0
        self.last_start_time: Optional[datetime] = None
        self.last_stop_time: Optional[datetime] = None
        self._start_time: Optional[datetime] = None
        self._initialize()
    
    def _initialize(self):
        """Initialize GPIO for pump relay control"""
        if GPIO_AVAILABLE:
            try:
                GPIO.setmode(GPIO.BCM)
                GPIO.setup(self.relay_pin, GPIO.OUT, initial=GPIO.LOW)
                logger.info(f"Pump relay initialized on GPIO {self.relay_pin}")
            except Exception as e:
                logger.error(f"GPIO initialization error: {e}")
    
    async def start(self) -> Dict[str, Any]:
        """Start the master pump"""
        # Safety check: Do not start if pressure too high
        if hasattr(self, '_current_pressure') and self._current_pressure > settings.PUMP_MAX_PRESSURE_PSI:
            return {
                "success": False,
                "error": f"Cannot start pump: Pressure {self._current_pressure} PSI exceeds limit {settings.PUMP_MAX_PRESSURE_PSI} PSI",
                "state": self.state.value
            }
        
        if self.state == PumpState.ON:
            return {
                "success": False,
                "error": "Pump is already running",
                "state": self.state.value
            }
        
        if self.state == PumpState.FAULT:
            return {
                "success": False,
                "error": f"Pump in fault state: {self.fault_message}",
                "state": self.state.value
            }
        
        self.state = PumpState.STARTING
        logger.info("Starting pump...")
        
        try:
            # Activate relay
            if GPIO_AVAILABLE:
                GPIO.output(self.relay_pin, GPIO.HIGH)
            else:
                logger.info("[SIM] Activating pump relay")
            
            # Wait for motor to start
            await asyncio.sleep(2.0)
            
            self.state = PumpState.ON
            self.last_start_time = datetime.utcnow()
            self._start_time = self.last_start_time
            self.fault_code = None
            self.fault_message = None
            
            logger.info("Pump started successfully")
            
            return {
                "success": True,
                "message": "Pump started",
                "state": self.state.value,
                "timestamp": self.last_start_time.isoformat()
            }
            
        except Exception as e:
            self.state = PumpState.FAULT
            self.fault_code = 99
            self.fault_message = str(e)
            logger.error(f"Failed to start pump: {e}")
            
            # Ensure relay is off on failure
            if GPIO_AVAILABLE:
                GPIO.output(self.relay_pin, GPIO.LOW)
            
            return {
                "success": False,
                "error": str(e),
                "state": self.state.value
            }
    
    async def stop(self) -> Dict[str, Any]:
        """Stop the master pump"""
        if self.state == PumpState.OFF:
            return {
                "success": True,
                "message": "Pump is already off",
                "state": self.state.value
            }
        
        self.state = PumpState.STOPPING
        logger.info("Stopping pump...")
        
        try:
            # Deactivate relay
            if GPIO_AVAILABLE:
                GPIO.output(self.relay_pin, GPIO.LOW)
            else:
                logger.info("[SIM] Deactivating pump relay")
            
            # Wait for motor to stop
            await asyncio.sleep(2.0)
            
            self.state = PumpState.OFF
            self.last_stop_time = datetime.utcnow()
            
            # Calculate runtime
            if self._start_time:
                runtime = (self.last_stop_time - self._start_time).total_seconds() / 3600
                self.runtime_hours += runtime
                self._start_time = None
            
            logger.info("Pump stopped successfully")
            
            return {
                "success": True,
                "message": "Pump stopped",
                "state": self.state.value,
                "runtime_hours": round(self.runtime_hours, 2)
            }
            
        except Exception as e:
            self.state = PumpState.FAULT
            self.fault_code = 99
            self.fault_message = str(e)
            logger.error(f"Failed to stop pump: {e}")
            
            return {
                "success": False,
                "error": str(e),
                "state": self.state.value
            }
    
    async def emergency_stop(self) -> Dict[str, Any]:
        """Emergency stop - immediate cutoff"""
        logger.warning("EMERGENCY STOP ACTIVATED")
        
        try:
            if GPIO_AVAILABLE:
                GPIO.output(self.relay_pin, GPIO.LOW)
            else:
                logger.info("[SIM] EMERGENCY: Deactivating pump relay")
            
            self.state = PumpState.OFF
            self.last_stop_time = datetime.utcnow()
            self.fault_code = 1
            self.fault_message = "Emergency stop activated"
            
            return {
                "success": True,
                "message": "Emergency stop activated",
                "state": self.state.value
            }
            
        except Exception as e:
            logger.error(f"Emergency stop error: {e}")
            return {
                "success": False,
                "error": str(e),
                "state": self.state.value
            }
    
    def get_status(self) -> Dict[str, Any]:
        """Get current pump status"""
        return {
            "state": self.state.value,
            "power_kw": self.power_kw,
            "voltage": self.voltage,
            "current": self.current,
            "fault_code": self.fault_code,
            "fault_message": self.fault_message,
            "runtime_hours": round(self.runtime_hours, 2),
            "last_start_time": self.last_start_time.isoformat() if self.last_start_time else None,
            "last_stop_time": self.last_stop_time.isoformat() if self.last_stop_time else None
        }
    
    def cleanup(self):
        """Release GPIO on shutdown, leaving the pump relay de-energised (pump off)"""
        if GPIO_AVAILABLE:
            try:
                GPIO.output(self.relay_pin, GPIO.LOW)
            except Exception as e:
                logger.error(f"Pump GPIO cleanup error: {e}")

    def update_pressure(self, pressure_psi: float):
        """Update current pressure for safety interlock"""
        self._current_pressure = pressure_psi


class ValveController:
    """Controller for gear-motorized butterfly/gate valves"""
    
    def __init__(self, device_id: str, pwm_pin: int, open_pin: int, close_pin: int):
        self.device_id = device_id
        self.pwm_pin = pwm_pin
        self.open_pin = open_pin
        self.close_pin = close_pin
        
        self.current_position: float = 0.0  # 0% = closed, 100% = open
        self.target_position: Optional[float] = None
        self.is_moving: bool = False
        self.motor_current: Optional[float] = None
        self.valve_type: str = "butterfly"
        self.size_mm: int = 400
        self.open_time: float = 30.0  # seconds to fully open
        self.close_time: float = 30.0  # seconds to fully close
        
        self.last_command_time: Optional[datetime] = None
        self.pwm = None
        self._task: Optional[asyncio.Task] = None
        
        self._initialize()
    
    def _initialize(self):
        """Initialize GPIO pins for valve control"""
        if GPIO_AVAILABLE:
            try:
                GPIO.setmode(GPIO.BCM)
                GPIO.setup(self.open_pin, GPIO.OUT, initial=GPIO.LOW)
                GPIO.setup(self.close_pin, GPIO.OUT, initial=GPIO.LOW)
                GPIO.setup(self.pwm_pin, GPIO.OUT)
                self.pwm = GPIO.PWM(self.pwm_pin, 1000)  # 1kHz
                self.pwm.start(0)
                logger.info(f"Valve {self.device_id} initialized")
            except Exception as e:
                logger.error(f"Valve GPIO error: {e}")
    
    async def set_position(self, position: float) -> Dict[str, Any]:
        """Set valve to specific position (0-100%)"""
        # Validate position
        if position not in [0, 25, 50, 100]:
            return {
                "success": False,
                "error": "Position must be 0, 25, 50, or 100 percent",
                "current_position": self.current_position
            }
        
        if self.is_moving:
            return {
                "success": False,
                "error": "Valve is currently moving",
                "current_position": self.current_position
            }
        
        self.target_position = position
        self.last_command_time = datetime.utcnow()
        
        # Calculate movement time
        position_diff = abs(position - self.current_position)
        if position > self.current_position:
            # Opening
            move_time = (position_diff / 100) * self.open_time
            direction = "open"
        else:
            # Closing
            move_time = (position_diff / 100) * self.close_time
            direction = "close"
        
        logger.info(f"Moving valve {self.device_id} to {position}% ({direction})")
        
        try:
            self.is_moving = True
            
            # Start motor in appropriate direction
            if direction == "open":
                self._start_motor_open()
            else:
                self._start_motor_close()
            
            # Wait for movement to complete
            await asyncio.sleep(move_time)
            
            # Stop motor
            self._stop_motor()
            
            self.current_position = position
            self.target_position = None
            self.is_moving = False
            
            logger.info(f"Valve {self.device_id} moved to {position}%")
            
            return {
                "success": True,
                "message": f"Valve set to {position}%",
                "position": self.current_position,
                "position_label": self._get_position_label(position),
                "timestamp": self.last_command_time.isoformat()
            }
            
        except Exception as e:
            self._stop_motor()
            self.is_moving = False
            self.target_position = None
            logger.error(f"Valve movement error: {e}")
            
            return {
                "success": False,
                "error": str(e),
                "current_position": self.current_position
            }
    
    def _start_motor_open(self):
        """Start motor in open direction"""
        if GPIO_AVAILABLE:
            GPIO.output(self.open_pin, GPIO.HIGH)
            GPIO.output(self.close_pin, GPIO.LOW)
            if self.pwm:
                self.pwm.ChangeDutyCycle(settings.VALVE_MOTOR_SPEED)
        else:
            logger.info(f"[SIM] Valve {self.device_id} motor opening")
    
    def _start_motor_close(self):
        """Start motor in close direction"""
        if GPIO_AVAILABLE:
            GPIO.output(self.open_pin, GPIO.LOW)
            GPIO.output(self.close_pin, GPIO.HIGH)
            if self.pwm:
                self.pwm.ChangeDutyCycle(settings.VALVE_MOTOR_SPEED)
        else:
            logger.info(f"[SIM] Valve {self.device_id} motor closing")
    
    def _stop_motor(self):
        """Stop motor"""
        if GPIO_AVAILABLE:
            GPIO.output(self.open_pin, GPIO.LOW)
            GPIO.output(self.close_pin, GPIO.LOW)
            if self.pwm:
                self.pwm.ChangeDutyCycle(0)
        else:
            logger.info(f"[SIM] Valve {self.device_id} motor stopped")
    
    def _get_position_label(self, position: float) -> str:
        """Get human-readable position label"""
        labels = {
            0: "Closed",
            25: "25% Open",
            50: "50% Open",
            100: "Fully Open"
        }
        return labels.get(position, f"{position}%")
    
    async def open_full(self) -> Dict[str, Any]:
        """Open valve to 100%"""
        return await self.set_position(100)
    
    async def close_full(self) -> Dict[str, Any]:
        """Close valve to 0%"""
        return await self.set_position(0)
    
    def get_status(self) -> Dict[str, Any]:
        """Get current valve status"""
        return {
            "device_id": self.device_id,
            "position_percent": self.current_position,
            "position_label": self._get_position_label(self.current_position),
            "is_moving": self.is_moving,
            "target_position": self.target_position,
            "motor_current": self.motor_current,
            "valve_type": self.valve_type,
            "size_mm": self.size_mm,
            "last_command_time": self.last_command_time.isoformat() if self.last_command_time else None
        }
    
    def cleanup(self):
        """Clean up GPIO resources"""
        self._stop_motor()
        if self.pwm:
            self.pwm.stop()


# Initialize pump controller
pump_controller = PumpController()

# Initialize valve controllers (400mm butterfly valve as specified)
valve_controllers = {
    "valve_1": ValveController(
        device_id="valve_1",
        pwm_pin=settings.VALVE_1_GPIO_PWM,
        open_pin=settings.VALVE_1_OPEN_PIN,
        close_pin=settings.VALVE_1_CLOSE_PIN
    )
}


def get_valve_controller(device_id: str) -> Optional[ValveController]:
    """Get valve controller by device ID"""
    return valve_controllers.get(device_id)


def get_all_valves() -> List[Dict[str, Any]]:
    """Get status of all valves"""
    return [v.get_status() for v in valve_controllers.values()]


def cleanup_all_devices():
    """Clean up all device resources"""
    pump_controller.cleanup()
    for valve in valve_controllers.values():
        valve.cleanup()
    logger.info("All devices cleaned up")
