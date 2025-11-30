"""
Configuration handler for Neo4j Deep Agent
"""
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()


class Config:
    """Configuration class for the application"""
    
    # Neo4j Configuration
    NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
    NEO4J_USER = os.getenv("NEO4J_USERNAME", "neo4j")
    NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "password")
    NEO4J_DATABASE = os.getenv("NEO4J_DATABASE", "neo4j")
    
    # Model Configuration
    MODEL = os.getenv("MODEL", "claude-sonnet-4-5-20250929")  # Default to Claude
    MODEL_TEMPERATURE = float(os.getenv("MODEL_TEMPERATURE", "0"))
    
    # Performance Configuration
    MAX_PARALLEL_CLAIMS = int(os.getenv("MAX_PARALLEL_CLAIMS", "5"))  # Max concurrent claim checks
    
    # API Keys
    ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY")
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")  # For Gemini
    PERPLEXITY_API_KEY = os.getenv("PERPLEXITY_API_KEY")
    
    # Ollama Configuration
    OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
    
    @classmethod
    def get_model_provider(cls) -> str:
        """Detect model provider from model name"""
        model = cls.MODEL.lower()
        
        if "gpt" in model or "o1" in model or "o3" in model:
            return "openai"
        elif "claude" in model or "anthropic" in model:
            return "anthropic"
        elif "gemini" in model or "google" in model:
            return "google"
        elif "gemma" in model or "llama" in model or "mistral" in model or "ollama" in model:
            return "ollama"
        else:
            # Default to anthropic if unclear
            return "anthropic"
    
    @classmethod
    def validate(cls):
        """Validate that all required configuration is present"""
        errors = []
        warnings = []
        
        # Check model provider and corresponding API key
        provider = cls.get_model_provider()
        
        if provider == "openai" and not cls.OPENAI_API_KEY:
            errors.append(f"OPENAI_API_KEY is required for model '{cls.MODEL}'")
        elif provider == "anthropic" and not cls.ANTHROPIC_API_KEY:
            errors.append(f"ANTHROPIC_API_KEY is required for model '{cls.MODEL}'")
        elif provider == "google" and not cls.GOOGLE_API_KEY:
            errors.append(f"GOOGLE_API_KEY is required for model '{cls.MODEL}'")
        elif provider == "ollama":
            # Ollama doesn't require API key, just check if base URL is set
            if not cls.OLLAMA_BASE_URL:
                warnings.append(f"OLLAMA_BASE_URL not set, using default: http://localhost:11434")
        
        if not cls.PERPLEXITY_API_KEY:
            warnings.append("PERPLEXITY_API_KEY is not set - search functionality may be limited")
        
        if not cls.NEO4J_PASSWORD or cls.NEO4J_PASSWORD == "password":
            warnings.append("NEO4J_PASSWORD should be configured for graph storage")
        
        if errors:
            raise ValueError(
                "Configuration errors:\n" + "\n".join(f"- {e}" for e in errors)
            )
        
        if warnings:
            print("Configuration warnings:")
            for w in warnings:
                print(f"  - {w}")
        
        return True


# Validate configuration on import
try:
    Config.validate()
except ValueError as e:
    print(f"Warning: {e}")
    print("\nPlease create a .env file with the required configuration.")
    print("See .env.example for the template.")