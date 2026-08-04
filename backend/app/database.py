"""
Database connection and session management
"""
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import sessionmaker
from app.config import settings
from app.models import Base
import os


# Create async engine for SQLite
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    connect_args={"check_same_thread": False}  # SQLite specific
)


# Create async session factory
async_session_factory = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)


async def get_db() -> AsyncSession:
    """Dependency to get database session"""
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db():
    """Initialize database tables"""
    async with engine.begin() as conn:
        # Create all tables
        await conn.run_sync(Base.metadata.create_all)
    
    # Seed default data
    async with async_session_factory() as session:
        await seed_default_data(session)


async def seed_default_data(session: AsyncSession):
    """Seed default configuration and admin user"""
    from app.models import SystemConfig, AlertThreshold, User
    from app.security import hash_password
    from sqlalchemy import select
    
    # Check if admin user exists
    result = await session.execute(select(User).where(User.username == "admin"))
    admin_exists = result.scalar_one_or_none() is not None
    
    if not admin_exists:
        # Create admin user
        admin = User(
            username="admin",
            email="admin@smartvalve.local",
            full_name="System Administrator",
            role="admin",
            hashed_password=hash_password("admin123"),
            is_active=True
        )
        session.add(admin)
        
        # Create operator user
        operator = User(
            username="operator",
            email="operator@smartvalve.local",
            full_name="System Operator",
            role="operator",
            hashed_password=hash_password("operator123"),
            is_active=True
        )
        session.add(operator)
    
    # Check if system config exists
    result = await session.execute(select(SystemConfig).limit(1))
    config_exists = result.scalar_one_or_none() is not None
    
    if not config_exists:
        # Create default system configurations
        default_configs = [
            SystemConfig(
                config_key="system_name",
                config_value="Smart Water Management System",
                config_type="string",
                description="Name of the water management system"
            ),
            SystemConfig(
                config_key="pump_max_pressure_psi",
                config_value="800",
                config_type="float",
                description="Maximum safe pressure for pump operation"
            ),
            SystemConfig(
                config_key="telemetry_interval_ms",
                config_value="1000",
                config_type="int",
                description="Telemetry update interval in milliseconds"
            ),
            SystemConfig(
                config_key="telegram_notifications_enabled",
                config_value="true",
                config_type="bool",
                description="Enable Telegram notifications"
            ),
        ]
        
        for config in default_configs:
            session.add(config)
    
    # Check if alert thresholds exist
    result = await session.execute(select(AlertThreshold).limit(1))
    alerts_exists = result.scalar_one_or_none() is not None
    
    if not alerts_exists:
        # Create default alert thresholds
        default_alerts = [
            AlertThreshold(
                metric_name="pressure_psi",
                display_name="Pipeline Pressure",
                min_value=50.0,
                max_value=800.0,
                alert_enabled=True,
                telegram_notify=True
            ),
            AlertThreshold(
                metric_name="flow_rate_m3h",
                display_name="Flow Rate",
                min_value=0.1,
                max_value=500.0,
                alert_enabled=True,
                telegram_notify=True
            ),
            AlertThreshold(
                metric_name="battery_soc",
                display_name="Main Battery SOC",
                min_value=20.0,
                max_value=100.0,
                alert_enabled=True,
                telegram_notify=True
            ),
            AlertThreshold(
                metric_name="secondary_battery_soc",
                display_name="Flow Meter Battery SOC",
                min_value=15.0,
                max_value=100.0,
                alert_enabled=True,
                telegram_notify=True
            ),
            AlertThreshold(
                metric_name="temperature_celsius",
                display_name="Ambient Temperature",
                min_value=-10.0,
                max_value=50.0,
                alert_enabled=True,
                telegram_notify=False
            ),
            AlertThreshold(
                metric_name="humidity_percent",
                display_name="Ambient Humidity",
                min_value=10.0,
                max_value=95.0,
                alert_enabled=True,
                telegram_notify=False
            ),
        ]
        
        for alert in default_alerts:
            session.add(alert)
    
    await session.commit()
