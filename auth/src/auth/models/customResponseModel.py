from pydantic import BaseModel, Field
from typing import Optional, Any

class ValidateTokenRequest(BaseModel):
    token: str = Field(min_length=1, max_length=8192)

class CustomResponseModel (BaseModel):
    status_code: int
    message: Optional[str] = None 
    data: Optional [Any] =  None # main payload
    errors: Optional[Any] = None

class SessionTokenResponse(BaseModel):
    access_token: Optional[str] = None # JWT token
    token_type: str = "bearer"
    expires_in: Optional[int] = 3600

    