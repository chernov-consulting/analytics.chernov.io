"""Logging utilities for invoke tasks."""

from enum import StrEnum

from loguru import logger


class LogLevel(StrEnum):
    DEBUG = "DEBUG"
    INFO = "INFO"
    WARNING = "WARNING"
    ERROR = "ERROR"


def configure_logging(log_level: LogLevel = LogLevel.INFO) -> tuple[bool, str | bool]:
    """Configure logging and return echo/hide settings for invoke commands.

    Args:
        log_level: Logging level to use

    Returns:
        Tuple of (echo, hide) settings for invoke c.run()
    """
    logger.remove()
    logger.add(
        lambda msg: print(msg, end=""),
        format="<level>{message}</level>",
        level=log_level.value,
        colorize=True,
    )

    if log_level == LogLevel.DEBUG:
        return True, False
    elif log_level == LogLevel.INFO:
        return False, "out"
    else:
        return False, True


def header(message: str) -> None:
    """Print a header message."""
    logger.info(f"\n{'=' * 60}")
    logger.info(f"  {message}")
    logger.info(f"{'=' * 60}\n")


def info(message: str) -> None:
    """Print an info message."""
    logger.info(f"  {message}")


def success(message: str) -> None:
    """Print a success message."""
    logger.success(f"  {message}")


def warning(message: str) -> None:
    """Print a warning message."""
    logger.warning(f"  {message}")


def error(message: str) -> None:
    """Print an error message."""
    logger.error(f"  {message}")
