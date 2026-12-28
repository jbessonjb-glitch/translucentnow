from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    GOOGLE_API_KEY: str = ""
    GOOGLE_CSE_ID: str = ""
    GOOGLE_API_DAILY_CAP: int = 50
    # Database
    DATABASE_URL: str
    
    # Authentication
    JWT_SECRET: str
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 10080  # 7 days
    
    # AI/LLM
    OPENAI_API_KEY: str = ""
    ENABLE_LLM_BIAS_DETECTION: bool = False
    LLM_MODEL: str = "gpt-4o-mini"
    
    # External APIs
    GOOGLE_PLACES_API_KEY: str = ""
    GUARDIAN_API_KEY: str = ""
    OPEN_METEO_BASE_URL: str = "https://api.open-meteo.com/v1"
    IP_GEO_BASE_URL: str = "http://ip-api.com/json"
    fred_api_key: str = ""
    ollama_host: str = "http://" + "host.docker.internal" + ":11434"
    guardian_api_key: str = ""
    massive_api_key: str = "0V_Yj2KPxOnBS63dijQ5524uudKl00BE"
   
    
    # File Uploads
    MAX_FILE_SIZE: int = 10485760  # 10MB
    UPLOAD_DIR: str = "./uploads"
    
    class Config:
        extra = "ignore"
        env_file = ".env"
        env_file_encoding = "utf-8"
        

@lru_cache()
def get_settings() -> Settings:
    return Settings()