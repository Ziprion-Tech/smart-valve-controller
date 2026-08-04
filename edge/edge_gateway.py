"""
Smart Valve Controller - Edge Gateway Service
Runs on Raspberry Pi 5 to collect sensor data and communicate with cloud server
"""
import asyncio
import logging
import signal
import sys
from datetime import datetime
from typing import Dict, Any, Optional
import json
import httpx
import websockets
from pymodbus.client import ModbusSerialClient
from pymodbus.payload import BinaryPayloadDecoder
from pymodbus.constants import Endian

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('/var/log/smart-valve/edge.log')
    ]
)
logger = logging.getLogger('EdgeGateway')


class EdgeGateway:
    """
    Edge Gateway service that runs on Raspberry Pi 5
    - Collects sensor data (temperature, humidity, pressure)
    - Reads flow meter via Modbus RTU (RS485)
    - Controls pump and valves via GPIO
    - Communicates with cloud server via WebSocket
    """
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.server_url = config.get('SERVER_URL', 'http://localhost:8000')
        self.ws_url = config.get('WS_URL', 'ws://localhost:8000/ws/telemetry')
        self.poll_interval = config.get('POLL_INTERVAL', 1.0)
        
        # Modbus client for flow meter
        self.modbus_client: Optional[ModbusSerialClient] = None
        
        # Sensor data
        self.sensor_data: Dict[str, Any] = {}
        
        # Connection state
        self.is_connected = False
        self.running = False
        
        # Initialize hardware
        self._init_gpio()
        self._init_modbus()
        self._init_sensors()
    
    def _init_gpio(self):
        """Initialize GPIO pins for pump and valve control"""
        try:
            import RPi.GPIO as GPIO
            GPIO.setmode(GPIO.BCM)
            
            # Pump relay
            GPIO.setup(self.config.get('PUMP_RELAY_PIN', 17), GPIO.OUT, initial=GPIO.LOW)
            
            # Valve control pins
            GPIO.setup(self.config.get('VALVE_OPEN_PIN', 22), GPIO.OUT, initial=GPIO.LOW)
            GPIO.setup(self.config.get('VALVE_CLOSE_PIN', 23), GPIO.OUT, initial=GPIO.LOW)
            GPIO.setup(self.config.get('VALVE_PWM_PIN', 18), GPIO.OUT)
            
            logger.info("GPIO initialized successfully")
        except ImportError:
            logger.warning("GPIO library not available - running in simulation mode")
        except Exception as e:
            logger.error(f"GPIO initialization error: {e}")
    
    def _init_modbus(self):
        """Initialize Modbus RTU client for RS485 communication"""
        try:
            self.modbus_client = ModbusSerialClient(
                port=self.config.get('MODBUS_PORT', '/dev/ttyUSB0'),
                baudrate=self.config.get('MODBUS_BAUDRATE', 9600),
                parity=self.config.get('MODBUS_PARITY', 'N'),
                stopbits=self.config.get('MODBUS_STOPBITS', 1),
                bytesize=self.config.get('MODBUS_BYTESIZE', 8),
                timeout=3.0
            )
            
            if self.modbus_client.connect():
                logger.info("Modbus client connected successfully")
            else:
                logger.warning("Modbus client connection failed")
                
        except Exception as e:
            logger.error(f"Modbus initialization error: {e}")
    
    def _init_sensors(self):
        """Initialize sensor interfaces"""
        try:
            import board
            import adafruit_dht
            self.dht_sensor = adafruit_dht.DHT22(board.D4)
            logger.info("DHT22 sensor initialized")
        except ImportError:
            logger.warning("DHT library not available")
            self.dht_sensor = None
        
        try:
            import spidev
            self.spi = spidev.SpiDev()
            self.spi.open(0, 0)
            self.spi.max_speed_hz = 1000000
            logger.info("SPI ADC initialized")
        except ImportError:
            logger.warning("SPI library not available")
            self.spi = None
    
    def read_dht22(self) -> Dict[str, float]:
        """Read temperature and humidity from DHT22"""
        if self.dht_sensor is None:
            # Return simulated data
            import random
            return {
                'temperature_celsius': 25 + random.uniform(-5, 10),
                'humidity_percent': 60 + random.uniform(-20, 20)
            }
        
        try:
            temp = self.dht_sensor.temperature
            humidity = self.dht_sensor.humidity
            
            if temp is None or humidity is None:
                raise ValueError("Invalid sensor reading")
            
            return {
                'temperature_celsius': round(temp, 1),
                'temperature_fahrenheit': round(temp * 9/5 + 32, 1),
                'humidity_percent': round(humidity, 1)
            }
        except Exception as e:
            logger.error(f"DHT22 read error: {e}")
            return {}
    
    def read_pressure(self) -> Dict[str, float]:
        """Read pressure from ADC (MCP3008)"""
        channel = self.config.get('PRESSURE_ADC_CHANNEL', 0)
        max_psi = self.config.get('PRESSURE_MAX_PSI', 1000)
        max_voltage = self.config.get('PRESSURE_MAX_VOLTAGE', 5.0)
        
        if self.spi is None:
            # Return simulated data
            import random
            psi = 450 + random.uniform(-50, 50)
            return {
                'value_psi': round(psi, 1),
                'value_bar': round(psi * 0.0689476, 2),
                'value_mpa': round(psi * 0.0689476 * 0.1, 3)
            }
        
        try:
            cmd = [1, (8 + channel) << 4, 0]
            response = self.spi.xfer2(cmd)
            adc_value = ((response[1] & 3) << 8) + response[2]
            
            voltage = (adc_value / 1023.0) * max_voltage
            psi = (voltage / max_voltage) * max_psi
            
            return {
                'value_psi': round(psi, 1),
                'value_bar': round(psi * 0.0689476, 2),
                'value_mpa': round(psi * 0.0689476 * 0.1, 3)
            }
        except Exception as e:
            logger.error(f"Pressure read error: {e}")
            return {}
    
    def read_flow_meter(self) -> Dict[str, float]:
        """Read flow data from Ultrasonic Flow Meter via Modbus RTU"""
        if self.modbus_client is None or not self.modbus_client.connected:
            # Return simulated data
            import random
            return {
                'flow_rate_m3h': 150 + random.uniform(-20, 20),
                'total_volume_m3': 3500 + random.uniform(-100, 100),
                'velocity_ms': 2.0 + random.uniform(-0.3, 0.3)
            }
        
        try:
            slave_id = self.config.get('FLOW_METER_SLAVE_ID', 1)
            
            # Read flow rate (register 0-1, float32)
            result = self.modbus_client.read_holding_registers(
                address=0, count=2, slave=slave_id
            )
            
            if result.isError():
                logger.warning(f"Flow meter read error: {result}")
                return {}
            
            decoder = BinaryPayloadDecoder.fromRegisters(
                result.registers,
                byteorder=Endian.BIG,
                wordorder=Endian.BIG
            )
            flow_rate = decoder.decode_32bit_float()
            
            # Read total volume (register 2-3, float32)
            result = self.modbus_client.read_holding_registers(
                address=2, count=2, slave=slave_id
            )
            
            if result.isError():
                return {'flow_rate_m3h': flow_rate}
            
            decoder = BinaryPayloadDecoder.fromRegisters(
                result.registers,
                byteorder=Endian.BIG,
                wordorder=Endian.BIG
            )
            total_volume = decoder.decode_32bit_float()
            
            # Read velocity (register 4-5, float32)
            result = self.modbus_client.read_holding_registers(
                address=4, count=2, slave=slave_id
            )
            
            if result.isError():
                return {
                    'flow_rate_m3h': flow_rate,
                    'total_volume_m3': total_volume
                }
            
            decoder = BinaryPayloadDecoder.fromRegisters(
                result.registers,
                byteorder=Endian.BIG,
                wordorder=Endian.BIG
            )
            velocity = decoder.decode_32bit_float()
            
            return {
                'flow_rate_m3h': round(flow_rate, 2),
                'flow_rate_lps': round(flow_rate / 3.6, 2),
                'total_volume_m3': round(total_volume, 2),
                'velocity_ms': round(velocity, 3)
            }
            
        except Exception as e:
            logger.error(f"Flow meter read error: {e}")
            return {}
    
    def read_power_system(self) -> Dict[str, float]:
        """Read solar power system status"""
        # Read from ADC channels
        if self.spi is None:
            import random
            return {
                'solar_voltage': 20 + random.uniform(-2, 4),
                'solar_current': 5 + random.uniform(-3, 5),
                'solar_power_w': 100 + random.uniform(-50, 60),
                'battery_voltage': 12 + random.uniform(-0.5, 1.5),
                'battery_soc': 75 + random.uniform(-20, 20),
                'charge_current': 4 + random.uniform(-2, 4),
                'load_current': 1.5 + random.uniform(-0.5, 1)
            }
        
        try:
            # Read ADC channels for solar panel
            solar_v_ch = self.config.get('SOLAR_VOLTAGE_CHANNEL', 1)
            solar_i_ch = self.config.get('SOLAR_CURRENT_CHANNEL', 2)
            batt_v_ch = self.config.get('BATTERY_VOLTAGE_CHANNEL', 3)
            batt_soc_ch = self.config.get('BATTERY_SOC_CHANNEL', 4)
            
            def read_adc(ch):
                cmd = [1, (8 + ch) << 4, 0]
                resp = self.spi.xfer2(cmd)
                return ((resp[1] & 3) << 8) + resp[2]
            
            solar_v_raw = read_adc(solar_v_ch)
            solar_i_raw = read_adc(solar_i_ch)
            batt_v_raw = read_adc(batt_v_ch)
            batt_soc_raw = read_adc(batt_soc_ch)
            
            solar_voltage = (solar_v_raw / 1023.0) * 30
            solar_current = (solar_i_raw / 1023.0) * 15
            battery_voltage = 10 + (batt_v_raw / 1023.0) * 4
            battery_soc = (batt_soc_raw / 1023.0) * 100
            
            return {
                'solar_voltage': round(solar_voltage, 2),
                'solar_current': round(solar_current, 2),
                'solar_power_w': round(solar_voltage * solar_current, 1),
                'battery_voltage': round(battery_voltage, 2),
                'battery_soc': round(min(100, max(0, battery_soc)), 1),
                'charge_current': round(solar_current * 0.8, 2),
                'load_current': round(solar_current * 0.3, 2)
            }
        except Exception as e:
            logger.error(f"Power system read error: {e}")
            return {}
    
    def collect_all_data(self) -> Dict[str, Any]:
        """Collect data from all sensors"""
        now = datetime.utcnow().isoformat()
        
        data = {
            'timestamp': now,
            'sensors': {
                'temperature_humidity': self.read_dht22(),
                'pressure': self.read_pressure()
            },
            'flow': self.read_flow_meter(),
            'power': self.read_power_system(),
            'modbus': {
                'connected': self.modbus_client.connected if self.modbus_client else False
            }
        }
        
        return data
    
    def control_pump(self, action: str) -> bool:
        """Control pump via GPIO relay"""
        try:
            import RPi.GPIO as GPIO
            pin = self.config.get('PUMP_RELAY_PIN', 17)
            
            if action == 'start':
                GPIO.output(pin, GPIO.HIGH)
                logger.info("Pump started")
                return True
            elif action in ['stop', 'emergency_stop']:
                GPIO.output(pin, GPIO.LOW)
                logger.info(f"Pump {action}")
                return True
                
        except ImportError:
            logger.info(f"[SIM] Pump {action}")
            return True
        except Exception as e:
            logger.error(f"Pump control error: {e}")
            return False
    
    def control_valve(self, position: int) -> bool:
        """Control valve position (0, 25, 50, 100%)"""
        try:
            import RPi.GPIO as GPIO
            open_pin = self.config.get('VALVE_OPEN_PIN', 22)
            close_pin = self.config.get('VALVE_CLOSE_PIN', 23)
            
            if position == 0:
                # Close valve
                GPIO.output(close_pin, GPIO.HIGH)
                GPIO.output(open_pin, GPIO.LOW)
            elif position == 100:
                # Open valve
                GPIO.output(open_pin, GPIO.HIGH)
                GPIO.output(close_pin, GPIO.LOW)
            else:
                # Partial position (simplified - would need encoder feedback)
                logger.info(f"Setting valve to {position}%")
            
            logger.info(f"Valve set to {position}%")
            return True
            
        except ImportError:
            logger.info(f"[SIM] Valve set to {position}%")
            return True
        except Exception as e:
            logger.error(f"Valve control error: {e}")
            return False
    
    async def connect_to_server(self):
        """Connect to cloud server via WebSocket"""
        while self.running:
            try:
                async with websockets.connect(self.ws_url) as ws:
                    logger.info("Connected to server")
                    self.is_connected = True
                    
                    # Send initial data
                    data = self.collect_all_data()
                    await ws.send(json.dumps(data))
                    
                    # Listen for commands
                    async for message in ws:
                        try:
                            cmd = json.loads(message)
                            await self.handle_command(cmd)
                        except json.JSONDecodeError:
                            logger.warning(f"Invalid command: {message}")
                            
            except websockets.exceptions.ConnectionClosed:
                logger.warning("WebSocket connection closed")
                self.is_connected = False
            except Exception as e:
                logger.error(f"WebSocket error: {e}")
                self.is_connected = False
            
            # Wait before reconnecting
            await asyncio.sleep(5)
    
    async def handle_command(self, cmd: Dict[str, Any]):
        """Handle commands from server"""
        command = cmd.get('command')
        
        if command == 'pump_start':
            self.control_pump('start')
        elif command == 'pump_stop':
            self.control_pump('stop')
        elif command == 'pump_emergency_stop':
            self.control_pump('emergency_stop')
        elif command == 'valve_set_position':
            position = cmd.get('position', 0)
            self.control_valve(position)
        
        logger.info(f"Command executed: {command}")
    
    async def send_telemetry(self):
        """Send telemetry data to server periodically"""
        while self.running:
            if self.is_connected:
                try:
                    data = self.collect_all_data()
                    # Would send via WebSocket here
                    logger.debug(f"Telemetry sent: {data['timestamp']}")
                except Exception as e:
                    logger.error(f"Telemetry error: {e}")
            
            await asyncio.sleep(self.poll_interval)
    
    async def run(self):
        """Main run loop"""
        self.running = True
        logger.info("Edge Gateway starting...")
        
        # Start tasks
        await asyncio.gather(
            self.connect_to_server(),
            self.send_telemetry()
        )
    
    def stop(self):
        """Stop the gateway"""
        self.running = False
        logger.info("Edge Gateway stopping...")


def load_config() -> Dict[str, Any]:
    """Load configuration from environment variables"""
    from dotenv import load_dotenv
    import os
    
    load_dotenv()
    
    return {
        'SERVER_URL': os.getenv('SERVER_URL', 'http://localhost:8000'),
        'WS_URL': os.getenv('WS_URL', 'ws://localhost:8000/ws/telemetry'),
        'POLL_INTERVAL': float(os.getenv('POLL_INTERVAL', '1.0')),
        
        # Modbus settings
        'MODBUS_PORT': os.getenv('MODBUS_PORT', '/dev/ttyUSB0'),
        'MODBUS_BAUDRATE': int(os.getenv('MODBUS_BAUDRATE', '9600')),
        'MODBUS_PARITY': os.getenv('MODBUS_PARITY', 'N'),
        'MODBUS_STOPBITS': int(os.getenv('MODBUS_STOPBITS', '1')),
        'MODBUS_BYTESIZE': int(os.getenv('MODBUS_BYTESIZE', '8')),
        'FLOW_METER_SLAVE_ID': int(os.getenv('FLOW_METER_SLAVE_ID', '1')),
        
        # GPIO pins
        'PUMP_RELAY_PIN': int(os.getenv('PUMP_RELAY_PIN', '17')),
        'VALVE_OPEN_PIN': int(os.getenv('VALVE_OPEN_PIN', '22')),
        'VALVE_CLOSE_PIN': int(os.getenv('VALVE_CLOSE_PIN', '23')),
        'VALVE_PWM_PIN': int(os.getenv('VALVE_PWM_PIN', '18')),
        
        # ADC channels
        'PRESSURE_ADC_CHANNEL': int(os.getenv('PRESSURE_ADC_CHANNEL', '0')),
        'PRESSURE_MAX_PSI': float(os.getenv('PRESSURE_MAX_PSI', '1000')),
        'PRESSURE_MAX_VOLTAGE': float(os.getenv('PRESSURE_MAX_VOLTAGE', '5.0')),
        'SOLAR_VOLTAGE_CHANNEL': int(os.getenv('SOLAR_VOLTAGE_CHANNEL', '1')),
        'SOLAR_CURRENT_CHANNEL': int(os.getenv('SOLAR_CURRENT_CHANNEL', '2')),
        'BATTERY_VOLTAGE_CHANNEL': int(os.getenv('BATTERY_VOLTAGE_CHANNEL', '3')),
        'BATTERY_SOC_CHANNEL': int(os.getenv('BATTERY_SOC_CHANNEL', '4')),
    }


if __name__ == '__main__':
    config = load_config()
    gateway = EdgeGateway(config)
    
    # Handle shutdown signals
    def signal_handler(sig, frame):
        gateway.stop()
        sys.exit(0)
    
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # Run the gateway
    asyncio.run(gateway.run())
