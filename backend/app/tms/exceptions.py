from typing import Any


class TMSError(Exception):
    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        response_body: Any = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.response_body = response_body


class TMSConfigError(TMSError):
    pass


class TMSAuthError(TMSError):
    pass


class TMSValidationError(TMSError):
    pass


class TMSNotFoundError(TMSError):
    pass


class TMSConflictError(TMSError):
    pass


class TMSRateLimitError(TMSError):
    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = 429,
        response_body: Any = None,
        retry_after: float | None = None,
    ) -> None:
        super().__init__(message, status_code=status_code, response_body=response_body)
        self.retry_after = retry_after


class TMSServerError(TMSError):
    pass


class TMSTransportError(TMSError):
    pass


class TMSUnserviceablePincodeError(TMSValidationError):
    pass
