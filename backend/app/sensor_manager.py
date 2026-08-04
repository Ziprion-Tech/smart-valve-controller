"""
Sensor Manager for temperature, humidity, and pressure sensors
Designed for Raspberry Pi 5 with DHT22 and ADC pressure sensor
"""
import asyncio
import logging
from datetime import datetime
from typing import Optional, Dict, Any
from app.config import settings

logger = logging.getLogger(__name__)

# Try to import Raspberry Pi libraries
try:
    import board
    import adafruit_dht
    DHT_AVAILABLE = True
except ImportError:
    DHT_AVAILABLE = False
    logger.warning("DHT library not available - running in simulation mode")

try:
    import spidev
    SPI_AVAILABLE = True
except ImportError:
    SPI_AVAILABLE = False
    logger.warning("SPI library not available - running in simulation mode")


class TemperatureHumiditySensor:
    """DHT22 Temperature and Humidity Sensor"""
    
    def __init__(self):
        self.sensor = None
        self.last_reading: Optional[Dict[str, Any]] = None
        self.last_error: Optional[str] = None
        self._initialize()
    
    def _initialize(self):
        """Initialize DHT22 sensor"""
        if DHT_AVAILABLE:
            try:
                self.sensor = adafruit_dht.DHT22(board.D4)  # GPIO 4
                logger.info("DHT22 sensor initialized")
            except Exception as e:
                logger.error(f"DHT22 initialization error: {e}")
                self.sensor = None
    
    async def read(self) -> Optional[Dict[str, Any]]:
        """Read temperature and humidity from DHT22"""
        if self.sensor is None:
            # Return simulated data if sensor not available
            return self._get_simulated_data()
        
        try:
            temperature = self.sensor.temperature
            humidity = self.sensor.humidity
            
            if temperature is None or humidity is None:
                return self._get_simulated_data()
            
            # Calculate heat index
            heat_index = self._calculate_heat_index(temperature, humidity)
            
            reading = {
                "temperature_celsius": round(temperature, 1),
                "temperature_fahrenheit": round(temperature * 9/5 + 32, 1),
                "humidity_percent": round(humidity, 1),
                "heat_index_celsius": round(heat_index, 1),
                "timestamp": datetime.utcnow().isoformat()
            }
            
            self.last_reading = reading
            self.last_error = None
            return reading
            
        except RuntimeError as e:
            self.last_error = str(e)
            logger.warning(f"DHT read error: {e}")
            return self.last_reading or self._get_simulated_data()
        
        except Exception as e:
            self.last_error = str(e)
            logger.error(f"DHT error: {e}")
            return self._get_simulated_data()
    
    def _calculate_heat_index(self, temp_c: float, humidity: float) -> float:
        """Calculate heat index in Celsius"""
        temp_f = temp_c * 9/5 + 32
        
        if temp_f < 80:
            return temp_c
        
        hi = -42.379 + 2.04901523*temp_f + 10.14333127*humidity
        hi -= 0.22475541*temp_f*humidity - 0.00683783*temp_f*temp_f
        hi -= 0.05481717*humidity*humidity + 0.00122874*temp_f*temp_f*humidity
        hi += 0.00085282*temp_f*humidity*humidity - 0.00000199*temp_f*temp_f*humidity*humidity
        
        return round((hi - 32) * 5/9, 1)
    
    def _get_simulated_data(self) -> Dict[str, Any]:
        """Return simulated sensor data when real sensor is not available"""
        import random
        return {
            "temperature_celsius": round(25 + random.uniform(-5, 10), 1),
            "temperature_fahrenheit": round((25 + random.uniform(-5, 10)) * 9/5 + 32, 1),
            "humidity_percent": round(60 + random.uniform(-20, 20), 1),
            "heat_index_celsius": round(27 + random.uniform(-3, 8), 1),
            "timestamp": datetime.utcnow().isoformat()
        }
    
    def cleanup(self):
        """Clean up sensor resources"""
        if self.sensor:
            try:
                self.sensor.exit()
            except:
                pass


class PressureSensor:
    """Analog Pressure Sensor via ADC (MCP3008 or similar)"""
    
    def __init__(self):
        self.spi = None
        self.last_reading: Optional[Dict[str, Any]] = None
        self._initialize()
    
    def _initialize(self):
        """Initialize SPI for ADC"""
        if SPI_AVAILABLE:
            try:
                self.spi = spidev.SpiDev()
                self.spi.open(0, 0)  # Bus 0, Device 0
                self.spi.max_speed_hz = 1000000
                logger.info("SPI ADC initialized")
            except Exception as e:
                logger.error(f"SPI initialization error: {e}")
                self.spi = None
    
    def _read_adc(self, channel: int) -> int:
        """Read ADC value from MCP3008"""
        if self.spi is None:
            return 512  # Simulated mid-range value
        
        try:
            # MCP3008 protocol
            cmd = [1, (8 + channel) << 4, 0]
            response = self.spi.xfer2(cmd)
            adc_value = ((response[1] & 3) << 8) + response[2]
            return adc_value
        except Exception as e:
            logger.error(f"ADC read error: {e}")
            return 512
    
    async def read(self) -> Optional[Dict[str, Any]]:
        """Read pressure in PSI, BAR, and MPa"""
        try:
            # Read raw ADC value
            raw_value = self._read_adc(settings.PRESSURE_SENSOR_CHANNEL)
            
            # Convert to voltage (0-5V for 10-bit ADC)
            voltage = (raw_value / 1023.0) * settings.PRESSURE_SENSOR_MAX_VOLTAGE
            
            # Convert voltage to PSI (linear scaling: 0-5V = 0-1000 PSI)
            psi = (voltage / settings.PRESSURE_SENSOR_MAX_VOLTAGE) * settings.PRESSURE_SENSOR_MAX_PSI
            
            # Convert to other units
            bar = psi * 0.0689476
            mpa = bar * 0.1
            
            reading = {
                "value_psi": round(psi, 1),
                "value_bar": round(bar, 2),
                "value_mpa": round(mpa, 3),
                "raw_adc": raw_value,
                "voltage": round(voltage, 3),
                "timestamp": datetime.utcnow().isoformat()
            }
            
            self.last_reading = reading
            return reading
            
        except Exception as e:
            logger.error(f"Pressure sensor error: {e}")
            return self.last_reading or {
                "value_psi": 450.0,
                "value_bar": 31.0,
                "value_mpa": 3.1,
                "raw_adc": 512,
                "voltage": 2.5,
                "timestamp": datetime.utcnow().isoformat()
            }
    
    def cleanup(self):
        """Clean up SPI resources"""
        if self.spi:
            try:
                self.spi.close()
            except:
                pass


class PowerMonitor:
    """Solar power system monitoring via ADC channels"""
    
    def __init__(self):
        self.spi = None
        self.last_reading: Optional[Dict[str, Any]] = None
        self._initialize()
    
    def _initialize(self):
        """Initialize SPI for ADC"""
        if SPI_AVAILABLE:
            try:
                self.spi = spidev.SpiDev()
                self.spi.open(0, 0)
                self.spi.max_speed_hz = 1000000
            except Exception as e:
                logger.error(f"SPI initialization error: {e}")
                self.spi = None
    
    def _read_adc(self, channel: int) -> int:
        """Read ADC value"""
        if self.spi is None:
            return 512
        
        try:
            cmd = [1, (8 + channel) << 4, 0]
            response = self.spi.xfer2(cmd)
            return ((response[1] & 3) << 8) + response[2]
        except:
            return 512
    
    async def read_main_system(self) -> Optional[Dict[str, Any]]:
        """Read main solar power system (160W panel, 70AH battery)"""
        try:
            # Read ADC channels for main system
            solar_voltage_raw = self._read_adc(settings.SOLAR_VOLTAGE_PIN)
            solar_current_raw = self._read_adc(settings.SOLAR_CURRENT_PIN)
            battery_voltage_raw = self._read_adc(settings.BATTERY_VOLTAGE_PIN)
            battery_soc_raw = self._read_adc(settings.BATTERY_SOC_PIN)
            
            # Convert to real values (calibration needed per installation)
            solar_voltage = (solar_voltage_raw / 1023.0) * 30  # 0-30V range
            solar_current = (solar_current_raw / 1023.0) * 15  # 0-15A range
            battery_voltage = 10 + (battery_voltage_raw / 1023.0) * 4  # 10-14V range
            battery_soc = (battery_soc_raw / 1023.0) * 100  # 0-100%
            
            # Calculate power
            solar_power = solar_voltage * solar_current
            
            reading = {
                "solar_voltage": round(solar_voltage, 2),
                "solar_current": round(solar_current, 2),
                "solar_power_w": round(solar_power, 1),
                "battery_voltage": round(battery_voltage, 2),
                "battery_soc": round(min(100, max(0, battery_soc)), 1),
                "charge_current": round(solar_current * 0.8, 2),  # Approximation
                "load_current": round(solar_current * 0.3, 2),  # Approximation
                "timestamp": datetime.utcnow().isoformat()
            }
            
            self.last_reading = reading
            return reading
            
        except Exception as e:
            logger.error(f"Power monitor error: {e}")
            return self.last_reading or self._get_simulated_data()
    
    async def read_secondary_system(self) -> Optional[Dict[str, Any]]:
        """Read secondary system for flow meter (40W panel, 26AH battery)"""
        try:
            # Simulated for now - would use additional ADC channels
            import random
            return {
                "secondary_solar_voltage": round(18 + random.uniform(-2, 3), 2),
                "secondary_battery_voltage": round(11.5 + random.uniform(-0.5, 1.5), 2),
                "secondary_battery_soc": round(75 + random.uniform(-20, 20), 1),
                "timestamp": datetime.utcnow().isoformat()
            }
        except:
            return None
    
    def _get_simulated_data(self) -> Dict[str, Any]:
        """Return simulated power data"""
        import random
        return {
            "solar_voltage": round(20 + random.uniform(-2, 4), 2),
            "solar_current": round(5 + random.uniform(-3, 5), 2),
            "solar_power_w": round(100 + random.uniform(-50, 60), 1),
            "battery_voltage": round(12.2 + random.uniform(-0.5, 1.5), 2),
            "battery_soc": round(75 + random.uniform(-20, 20), 1),
            "charge_current": round(4 + random.uniform(-2, 4), 2),
            "load_current": round(1.5 + random.uniform(-0.5, 1), 2),
            "timestamp": datetime.utcnow().isoformat()
        }
    
    def cleanup(self):
        """Clean up resources"""
        if self.spi:
            try:
                self.spi.close()
            except:
                pass


# Global sensor instances
temp_humidity_sensor = TemperatureHumiditySensor()
pressure_sensor = PressureSensor()
power_monitor = PowerMonitor()


class SensorManager:
    """Central manager for all sensors"""
    
    def __init__(self):
        self.temp_humidity = temp_humidity_sensor
        self.pressure = pressure_sensor
        self.power = power_monitor
        self.is_running = False
        self._task: Optional[asyncio.Task] = None
    
    async def start_polling(self, interval: float = 1.0):
        """Start continuous sensor polling"""
        self.is_running = True
        self._task = asyncio.create_task(self._poll_loop(interval))
        logger.info(f"Sensor polling started with {interval}s interval")
    
    async def stop_polling(self):
        """Stop sensor polling"""
        self.is_running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        logger.info("Sensor polling stopped")
    
    async def _poll_loop(self, interval: float):
        """Continuous polling loop for all sensors"""
        while self.is_running:
            try:
                # Read all sensors concurrently
                temp_data, pressure_data, power_data = await asyncio.gather(
                    self.temp_humidity.read(),
                    self.pressure.read(),
                    self.power.read_main_system(),
                    return_exceptions=True
                )
                
                # Store latest readings
                self.latest_temp = temp_data
                self.latest_pressure = pressure_data
                self.latest_power = power_data
                
            except Exception as e:
                logger.error(f"Sensor polling error: {e}")
            
            await asyncio.sleep(interval)
    
    def get_all_readings(self) -> Dict[str, Any]:
        """Get latest readings from all sensors"""
        return {
            "temperature_humidity": getattr(self, 'latest_temp', None),
            "pressure": getattr(self, 'latest_pressure', None),
            "power": getattr(self, 'latest_power', None),
            "timestamp": datetime.utcnow().isoformat()
        }
    
    def cleanup(self):
        """Clean up all sensor resources"""
        self.temp_humidity.cleanup()
        self.pressure.cleanup()
        self.power.cleanup()


# Global sensor manager instance
sensor_manager = SensorManager()
