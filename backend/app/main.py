"""
Smart Valve Controller - Main FastAPI Application
IoT SCADA System for Water Management
"""
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import logging
from contextlib import asynccontextmanager

from app.config import settings
from app.database import init_db
from app.routes import auth, devices, sensors, analytics, websocket, email
from app.sensor_manager import sensor_manager
from app.device_controller import cleanup_all_devices

# Configure logging
logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager - startup and shutdown events"""
    # Startup
    logger.info("Starting Smart Valve Controller...")
    
    # Initialize database
    await init_db()
    logger.info("Database initialized")
    
    # Start sensor polling
    await sensor_manager.start_polling(interval=settings.TELEMETRY_UPDATE_INTERVAL)
    logger.info("Sensor polling started")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Smart Valve Controller...")
    
    # Stop sensor polling
    await sensor_manager.stop_polling()
    
    # Clean up device resources
    cleanup_all_devices()
    
    logger.info("Shutdown complete")


# Create FastAPI application
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="""
    # Smart Valve Controller - IoT SCADA System
    
    A comprehensive web application for monitoring and controlling an IoT-based 
    SMART Valve Controller and Water Management System.
    
    ## Features
    - Real-time monitoring dashboard (SCADA style)
    - Remote pump and valve control
    - Historical data analytics
    - Telegram notifications
    - Role-based access control
    
    ## Hardware
    - Raspberry Pi 5 Edge Gateway
    - Ultrasonic Flow Meter (RS485 Modbus)
    - 40-50 HP Master Pump
    - 400mm Butterfly Valve (Gear-motorized)
    - Solar Power System (160W/70AH)
    """,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(devices.router)
app.include_router(sensors.router)
app.include_router(analytics.router)
app.include_router(websocket.router)
app.include_router(email.router)


@app.get("/")
async def root():
    """Root endpoint - API information"""
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/api/docs",
        "status": "running"
    }


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "version": settings.APP_VERSION,
        "services": {
            "database": "connected",
            "modbus": "connected" if True else "disconnected",  # Check actual status
            "sensors": "polling"
        }
    }


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler"""
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "Internal server error",
            "detail": str(exc) if settings.DEBUG else "An error occurred"
        }
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
        log_level="debug" if settings.DEBUG else "info"
    )
