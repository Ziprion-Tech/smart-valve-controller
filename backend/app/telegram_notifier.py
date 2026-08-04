"""
Telegram Bot Integration for sending alerts and notifications
"""
import logging
from typing import Optional
import httpx
from datetime import datetime

from app.config import settings

logger = logging.getLogger(__name__)


class TelegramNotifier:
    """Send alerts and notifications via Telegram Bot"""
    
    def __init__(self):
        self.bot_token = settings.TELEGRAM_BOT_TOKEN
        self.chat_id = settings.TELEGRAM_CHAT_ID
        self.base_url = f"https://api.telegram.org/bot{self.bot_token}"
    
    @property
    def is_configured(self) -> bool:
        """Check if Telegram is properly configured"""
        return bool(self.bot_token and self.chat_id)
    
    async def send_message(
        self, 
        text: str, 
        parse_mode: str = "HTML",
        disable_notification: bool = False
    ) -> bool:
        """Send a message via Telegram"""
        if not self.is_configured:
            logger.warning("Telegram not configured - skipping notification")
            return False
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/sendMessage",
                    json={
                        "chat_id": self.chat_id,
                        "text": text,
                        "parse_mode": parse_mode,
                        "disable_notification": disable_notification
                    },
                    timeout=10.0
                )
                
                if response.status_code == 200:
                    logger.info("Telegram message sent successfully")
                    return True
                else:
                    logger.error(f"Telegram send failed: {response.text}")
                    return False
                    
        except Exception as e:
            logger.error(f"Telegram error: {e}")
            return False
    
    async def send_alert(
        self,
        severity: str,
        title: str,
        message: str,
        value: Optional[float] = None,
        threshold: Optional[float] = None
    ) -> bool:
        """Send a formatted alert message"""
        
        # Severity emoji mapping
        emoji_map = {
            "info": "ℹ️",
            "warning": "⚠️",
            "critical": "🚨"
        }
        
        emoji = emoji_map.get(severity, "📢")
        
        # Build message
        text = f"""
{emoji} <b>{severity.upper()} ALERT</b>

<b>{title}</b>

{message}
"""
        
        if value is not None and threshold is not None:
            text += f"\n<b>Current Value:</b> {value:.1f}"
            text += f"\n<b>Threshold:</b> {threshold:.1f}"
        
        text += f"\n\n⏰ {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}"
        
        return await self.send_message(text)
    
    async def send_pump_alert(self, event: str, details: str) -> bool:
        """Send pump-related alert"""
        severity = "critical" if "emergency" in event.lower() else "warning"
        
        text = f"""
⚡ <b>PUMP ALERT</b>

<b>Event:</b> {event}
<b>Details:</b> {details}

⏰ {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}
"""
        
        return await self.send_message(text)
    
    async def send_valve_alert(
        self, 
        device_id: str, 
        position: float, 
        status: str
    ) -> bool:
        """Send valve status alert"""
        text = f"""
🔧 <b>VALVE STATUS</b>

<b>Device:</b> {device_id}
<b>Position:</b> {position}%
<b>Status:</b> {status}

⏰ {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}
"""
        
        return await self.send_message(text, disable_notification=True)
    
    async def send_system_status(self, status: dict) -> bool:
        """Send daily system status summary"""
        text = f"""
📊 <b>DAILY SYSTEM STATUS</b>

<b>Pump State:</b> {status.get('pump_state', 'Unknown')}
<b>Pump Runtime:</b> {status.get('pump_runtime', 0):.1f} hours

<b>Flow Rate:</b> {status.get('flow_rate', 0):.1f} m³/h
<b>Total Volume:</b> {status.get('total_volume', 0):.1f} m³

<b>Pressure:</b> {status.get('pressure', 0):.1f} PSI
<b>Temperature:</b> {status.get('temperature', 0):.1f}°C
<b>Humidity:</b> {status.get('humidity', 0):.1f}%

<b>Battery SOC:</b> {status.get('battery_soc', 0):.1f}%
<b>Solar Power:</b> {status.get('solar_power', 0):.1f} W

<b>Active Alerts:</b> {status.get('active_alerts', 0)}

📅 {datetime.utcnow().strftime('%Y-%m-%d')}
"""
        
        return await self.send_message(text)
    
    async def test_connection(self) -> bool:
        """Test Telegram bot connection"""
        if not self.is_configured:
            return False
        
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(
                    f"{self.base_url}/getMe",
                    timeout=10.0
                )
                
                if response.status_code == 200:
                    bot_info = response.json().get("result", {})
                    logger.info(f"Telegram bot connected: @{bot_info.get('username')}")
                    
                    # Send test message
                    await self.send_message("✅ <b>Smart Valve Controller</b>\n\nTelegram notifications configured successfully!")
                    return True
                else:
                    logger.error(f"Telegram bot test failed: {response.text}")
                    return False
                    
        except Exception as e:
            logger.error(f"Telegram connection test error: {e}")
            return False


# Global notifier instance
telegram_notifier = TelegramNotifier()
