"""
Modbus RTU Client for communicating with Ultrasonic Flow Meter
via RS485 interface on Raspberry Pi 5
"""
from pymodbus.client import ModbusSerialClient
from pymodbus.exceptions import ModbusException, ConnectionException
from pymodbus.payload import BinaryPayloadDecoder
from pymodbus.constants import Endian
import asyncio
import logging
from datetime import datetime
from typing import Optional, Dict, Any
from app.config import settings

logger = logging.getLogger(__name__)


class ModbusFlowMeterClient:
    """Modbus RTU client for Ultrasonic Flow Meter communication"""
    
    def __init__(self):
        self.client: Optional[ModbusSerialClient] = None
        self.is_connected = False
        self.last_reading: Optional[Dict[str, Any]] = None
        self.last_error: Optional[str] = None
        self._lock = asyncio.Lock()
    
    async def connect(self) -> bool:
        """Establish Modbus RTU connection via RS485"""
        try:
            # Create Modbus serial client
            self.client = ModbusSerialClient(
                port=settings.MODBUS_PORT,
                baudrate=settings.MODBUS_BAUDRATE,
                parity=settings.MODBUS_PARITY,
                stopbits=settings.MODBUS_STOPBITS,
                bytesize=settings.MODBUS_BYTESIZE,
                timeout=settings.MODBUS_TIMEOUT
            )
            
            # Connect to the device
            if self.client.connect():
                self.is_connected = True
                self.last_error = None
                logger.info(f"Modbus connected on {settings.MODBUS_PORT}")
                return True
            else:
                self.last_error = "Failed to establish Modbus connection"
                logger.error(self.last_error)
                return False
                
        except Exception as e:
            self.last_error = str(e)
            logger.error(f"Modbus connection error: {e}")
            return False
    
    async def disconnect(self):
        """Disconnect Modbus client"""
        if self.client:
            self.client.close()
            self.is_connected = False
            logger.info("Modbus disconnected")
    
    async def read_flow_data(self) -> Optional[Dict[str, Any]]:
        """Read flow rate, total volume, and velocity from flow meter"""
        async with self._lock:
            if not self.is_connected or not self.client:
                await self.connect()
                if not self.is_connected:
                    return None
            
            try:
                # Read flow rate (register 0-1, float32)
                result = self.client.read_holding_registers(
                    address=settings.FLOW_METER_REGISTER_FLOW_RATE,
                    count=2,
                    slave=settings.FLOW_METER_SLAVE_ID
                )
                
                if result.isError():
                    logger.warning(f"Flow rate read error: {result}")
                    return None
                
                # Decode float32 from registers
                decoder = BinaryPayloadDecoder.fromRegisters(
                    result.registers,
                    byteorder=Endian.BIG,
                    wordorder=Endian.BIG
                )
                flow_rate = decoder.decode_32bit_float()
                
                # Read total volume (register 2-3, float32)
                result = self.client.read_holding_registers(
                    address=settings.FLOW_METER_REGISTER_TOTAL_VOLUME,
                    count=2,
                    slave=settings.FLOW_METER_SLAVE_ID
                )
                
                if result.isError():
                    logger.warning(f"Volume read error: {result}")
                    return None
                
                decoder = BinaryPayloadDecoder.fromRegisters(
                    result.registers,
                    byteorder=Endian.BIG,
                    wordorder=Endian.BIG
                )
                total_volume = decoder.decode_32bit_float()
                
                # Read velocity (register 4-5, float32)
                result = self.client.read_holding_registers(
                    address=settings.FLOW_METER_REGISTER_VELOCITY,
                    count=2,
                    slave=settings.FLOW_METER_SLAVE_ID
                )
                
                if result.isError():
                    logger.warning(f"Velocity read error: {result}")
                    return None
                
                decoder = BinaryPayloadDecoder.fromRegisters(
                    result.registers,
                    byteorder=Endian.BIG,
                    wordorder=Endian.BIG
                )
                velocity = decoder.decode_32bit_float()
                
                # Build reading
                reading = {
                    "flow_rate_m3h": round(flow_rate, 2),
                    "flow_rate_lps": round(flow_rate / 3.6, 2),  # Convert m³/h to L/s
                    "total_volume_m3": round(total_volume, 2),
                    "velocity_ms": round(velocity, 3),
                    "timestamp": datetime.utcnow().isoformat(),
                    "quality": "good"
                }
                
                self.last_reading = reading
                self.last_error = None
                
                return reading
                
            except ConnectionException as e:
                self.is_connected = False
                self.last_error = f"Connection lost: {e}"
                logger.error(self.last_error)
                # Try to reconnect
                await self.connect()
                return None
                
            except Exception as e:
                self.last_error = str(e)
                logger.error(f"Modbus read error: {e}")
                return None
    
    async def write_register(self, register: int, value: int) -> bool:
        """Write a value to a Modbus register (for configuration)"""
        async with self._lock:
            if not self.is_connected or not self.client:
                return False
            
            try:
                result = self.client.write_register(
                    address=register,
                    value=value,
                    slave=settings.FLOW_METER_SLAVE_ID
                )
                
                if result.isError():
                    logger.error(f"Write error: {result}")
                    return False
                
                return True
                
            except Exception as e:
                logger.error(f"Modbus write error: {e}")
                return False
    
    def get_status(self) -> Dict[str, Any]:
        """Get current Modbus client status"""
        return {
            "connected": self.is_connected,
            "port": settings.MODBUS_PORT,
            "baudrate": settings.MODBUS_BAUDRATE,
            "slave_id": settings.FLOW_METER_SLAVE_ID,
            "last_error": self.last_error,
            "last_reading": self.last_reading
        }


# Global Modbus client instance
modbus_client = ModbusFlowMeterClient()
