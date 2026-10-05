"""Environment configuration with a fail-closed fixture boundary."""

import os
from dataclasses import dataclass
from typing import Literal


@dataclass(frozen=True)
class Settings:
    environment: Literal["production", "development", "test"] = "production"
    data_mode: Literal["live", "fixture"] = "live"
    allowed_origins: tuple[str, ...] = ()

    def __post_init__(self) -> None:
        if self.environment not in ("production", "development", "test"):
            raise ValueError("SE214_ENV must be production, development, or test")
        if self.data_mode not in ("live", "fixture"):
            raise ValueError("SE214_DATA_MODE must be live or fixture")
        if self.environment == "production" and self.data_mode == "fixture":
            raise ValueError("Fixture data is forbidden in production")

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            environment=os.getenv("SE214_ENV", "production"),
            data_mode=os.getenv("SE214_DATA_MODE", "live"),
            allowed_origins=tuple(
                origin.strip()
                for origin in os.getenv("SE214_ALLOWED_ORIGINS", "").split(",")
                if origin.strip()
            ),
        )
