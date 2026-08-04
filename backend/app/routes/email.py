"""
Email Routes - Send reports via email
Uses Resend API (free tier: 100 emails/day)
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict, Any
import logging
import os
from datetime import datetime
from html import escape

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/email", tags=["email"])


class EmailReportRequest(BaseModel):
    email: EmailStr
    subject: Optional[str] = None
    reportData: Optional[Dict[str, Any]] = None


class EmailResponse(BaseModel):
    success: bool
    message: str
    messageId: Optional[str] = None


def generate_report_html(report_data: Dict[str, Any]) -> str:
    """Generate HTML email content from report data"""
    
    # Extract data with defaults and sanitize
    pump = report_data.get("pump", {})
    sensors = report_data.get("sensors", {})
    flow = report_data.get("flow", {})
    power = report_data.get("power", {})
    
    temp_humidity = sensors.get("temperature_humidity", {})
    pressure = sensors.get("pressure", {})
    
    pump_state = escape(str(pump.get("state", "unknown")).upper())
    pump_power = float(pump.get("power_kw", 0) or 0)
    pump_runtime = float(pump.get("runtime_hours", 0) or 0)
    
    temp = float(temp_humidity.get("temperature_celsius", 0) or 0)
    humidity = float(temp_humidity.get("humidity_percent", 0) or 0)
    pressure_psi = float(pressure.get("value_psi", 0) or 0)
    
    flow_rate = float(flow.get("flow_rate_m3h", 0) or 0)
    total_volume = float(flow.get("total_volume_m3", 0) or 0)
    
    battery_soc = float(power.get("battery_soc", 0) or 0)
    solar_power = float(power.get("solar_power_w", 0) or 0)
    
    report_date = escape(datetime.now().strftime("%B %d, %Y"))
    report_time = escape(datetime.now().strftime("%I:%M %p"))
    
    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px; }}
            .container {{ max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }}
            .header {{ background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; padding: 30px; text-align: center; }}
            .header h1 {{ margin: 0; font-size: 24px; font-weight: 600; }}
            .header p {{ margin: 8px 0 0; opacity: 0.9; font-size: 14px; }}
            .content {{ padding: 30px; }}
            .section {{ margin-bottom: 25px; }}
            .section-title {{ font-size: 16px; font-weight: 600; color: #1e293b; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 2px solid #e2e8f0; }}
            .metric {{ display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; }}
            .metric:last-child {{ border-bottom: none; }}
            .metric-label {{ color: #64748b; font-size: 14px; }}
            .metric-value {{ font-weight: 600; color: #1e293b; font-family: 'Courier New', monospace; }}
            .status-badge {{ display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }}
            .status-on {{ background: #dcfce7; color: #166534; }}
            .status-off {{ background: #f1f5f9; color: #64748b; }}
            .status-fault {{ background: #fee2e2; color: #991b1b; }}
            .footer {{ background: #f8fafc; padding: 20px; text-align: center; color: #64748b; font-size: 12px; border-top: 1px solid #e2e8f0; }}
            .highlight {{ background: #eff6ff; padding: 15px; border-radius: 8px; border-left: 4px solid #3b82f6; margin: 15px 0; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>📊 SCADA System Report</h1>
                <p>Smart Valve Controller - Water Management System</p>
            </div>
            
            <div class="content">
                <div class="highlight">
                    <strong>📅 Report Generated:</strong> {report_date} at {report_time}
                </div>
                
                <div class="section">
                    <div class="section-title">🔧 Pump Operations</div>
                    <div class="metric">
                        <span class="metric-label">Status</span>
                        <span class="metric-value">
                            <span class="status-badge status-{'on' if pump_state == 'ON' else 'fault' if pump_state == 'FAULT' else 'off'}">{pump_state}</span>
                        </span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Power Consumption</span>
                        <span class="metric-value">{pump_power:.1f} kW</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Runtime</span>
                        <span class="metric-value">{pump_runtime:.1f} hours</span>
                    </div>
                </div>
                
                <div class="section">
                    <div class="section-title">🌊 Flow Statistics</div>
                    <div class="metric">
                        <span class="metric-label">Current Flow Rate</span>
                        <span class="metric-value">{flow_rate:.1f} m³/h</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Total Volume</span>
                        <span class="metric-value">{total_volume:,.1f} m³</span>
                    </div>
                </div>
                
                <div class="section">
                    <div class="section-title">🌡️ Environmental Conditions</div>
                    <div class="metric">
                        <span class="metric-label">Temperature</span>
                        <span class="metric-value">{temp:.1f}°C</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Humidity</span>
                        <span class="metric-value">{humidity:.1f}%</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Pressure</span>
                        <span class="metric-value">{pressure_psi:.1f} PSI</span>
                    </div>
                </div>
                
                <div class="section">
                    <div class="section-title">⚡ Power System</div>
                    <div class="metric">
                        <span class="metric-label">Battery Level</span>
                        <span class="metric-value">{battery_soc:.1f}%</span>
                    </div>
                    <div class="metric">
                        <span class="metric-label">Solar Generation</span>
                        <span class="metric-value">{solar_power:.1f} W</span>
                    </div>
                </div>
            </div>
            
            <div class="footer">
                <p>Smart Valve Controller - IoT SCADA System</p>
                <p>Generated automatically • Do not reply to this email</p>
            </div>
        </div>
    </body>
    </html>
    """
    return html


@router.post("/send-report", response_model=EmailResponse)
async def send_report_email(request: EmailReportRequest):
    """
    Send SCADA report via email using Resend API
    Free tier: 100 emails/day
    """
    try:
        # Check for Resend API key
        api_key = os.getenv("RESEND_API_KEY")
        
        if not api_key:
            # Demo mode - log the email but don't actually send
            logger.info(f"[DEMO MODE] Would send report to: {request.email}")
            logger.info(f"[DEMO MODE] Subject: {request.subject or 'SCADA Report'}")
            
            return EmailResponse(
                success=True,
                message=f"[Demo Mode] Report would be sent to {request.email}. Configure RESEND_API_KEY to enable actual email sending.",
                messageId=f"demo_{datetime.now().timestamp()}"
            )
        
        # Import Resend only if API key is available
        from resend import Emails
        
        # Generate HTML content
        report_data = request.reportData or {}
        html_content = generate_report_html(report_data)
        
        # Send email via Resend
        emails = Emails(api_key)
        result = emails.send({
            "from": "SCADA System <reports@yourdomain.com>",
            "to": [request.email],
            "subject": request.subject or f"SCADA Report - {datetime.now().strftime('%Y-%m-%d')}",
            "html": html_content
        })
        
        logger.info(f"Email sent successfully to {request.email}: {result}")
        
        return EmailResponse(
            success=True,
            message=f"Report sent successfully to {request.email}",
            messageId=str(result.get("id", ""))
        )
        
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to send email: {str(e)}"
        )


@router.post("/send-alert")
async def send_alert_email(email: str, alert_type: str, message: str):
    """Send alert notification via email"""
    try:
        api_key = os.getenv("RESEND_API_KEY")
        
        if not api_key:
            logger.info(f"[DEMO MODE] Would send alert to: {email}")
            return {"success": True, "message": "[Demo Mode] Alert email logged"}
        
        from resend import Emails
        
        html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body {{ font-family: sans-serif; background: #f5f5f5; padding: 20px; }}
                .alert {{ background: white; border-radius: 8px; padding: 20px; border-left: 4px solid {'#ef4444' if alert_type == 'critical' else '#f59e0b' if alert_type == 'warning' else '#3b82f6'}; }}
                h2 {{ color: {'#991b1b' if alert_type == 'critical' else '#92400e' if alert_type == 'warning' else '#1e40af'}; margin-top: 0; }}
            </style>
        </head>
        <body>
            <div class="alert">
                <h2>⚠️ SCADA Alert: {alert_type.upper()}</h2>
                <p>{message}</p>
                <p><small>Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</small></p>
            </div>
        </body>
        </html>
        """
        
        emails = Emails(api_key)
        emails.send({
            "from": "SCADA Alerts <alerts@yourdomain.com>",
            "to": [email],
            "subject": f"🚨 SCADA Alert: {alert_type.upper()}",
            "html": html
        })
        
        return {"success": True, "message": "Alert sent successfully"}
        
    except Exception as e:
        logger.error(f"Failed to send alert: {e}")
        raise HTTPException(status_code=500, detail=str(e))
