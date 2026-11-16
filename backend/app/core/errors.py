"""Safe public error codes; do not expose upstream payloads or secrets."""

from typing import Any


class ApiError(Exception):
    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        *,
        retryable: bool = False,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.retryable = retryable
        self.details = details or {}


class ProviderNotConfigured(ApiError):
    def __init__(self) -> None:
        super().__init__(
            503,
            "PROVIDER_UNAVAILABLE",
            "Nguồn dữ liệu thực chưa được cấu hình; không thể tạo lịch trình live.",
            retryable=False,
        )


class ProviderQuotaExhausted(ApiError):
    def __init__(self) -> None:
        super().__init__(
            503,
            "PROVIDER_QUOTA_EXHAUSTED",
            "Nguồn dữ liệu đã hết hạn mức miễn phí. Vui lòng thử lại sau.",
            retryable=True,
        )


class ProviderTimeout(ApiError):
    def __init__(self) -> None:
        super().__init__(
            504,
            "PROVIDER_TIMEOUT",
            "Nguồn dữ liệu phản hồi quá chậm. Vui lòng thử lại sau.",
            retryable=True,
        )


class LocationAmbiguous(ApiError):
    def __init__(self, field: str) -> None:
        super().__init__(
            422,
            "LOCATION_AMBIGUOUS",
            "Tên địa điểm chưa đủ rõ. Hãy thêm tỉnh hoặc quận/huyện.",
            details={"field": field},
        )


class LocationNeedsClarification(ApiError):
    """v2 ambiguity error; details match the frontend disambiguation modal."""

    def __init__(self, field: str, query: str, suggestions: list[dict[str, str]]) -> None:
        if suggestions:
            message = (
                f"Địa danh '{query}' có nhiều kết quả phù hợp. "
                "Vui lòng chọn một địa điểm cụ thể để tiếp tục."
            )
        else:
            message = (
                f"Không tìm thấy địa danh '{query}'. "
                "Hãy kiểm tra chính tả hoặc thêm tỉnh/thành phố."
            )
        super().__init__(
            422,
            "LOCATION_AMBIGUOUS",
            message,
            details={"field": field, "ambiguous_query": query, "suggestions": suggestions},
        )


class OutsideVietnam(ApiError):
    def __init__(self, field: str) -> None:
        super().__init__(
            422,
            "OUTSIDE_VIETNAM",
            "Điểm xuất phát và điểm đến phải thuộc Việt Nam.",
            details={"field": field},
        )


class RequestLimitReached(ApiError):
    """HTTP 429 admission/rate cap error with Retry-After support."""

    def __init__(self, *, retry_after_seconds: int = 5) -> None:
        self.retry_after_seconds = retry_after_seconds
        super().__init__(
            429,
            "REQUEST_LIMIT_REACHED",
            "Máy chủ đang xử lý tối đa số yêu cầu lập lịch đồng thời. Vui lòng thử lại sau.",
            retryable=True,
            details={"retry_after_seconds": retry_after_seconds},
        )


class ResourceBudgetExhausted(ApiError):
    """HTTP 503 error when request-wide resource limits are exhausted."""

    def __init__(self) -> None:
        super().__init__(
            503,
            "RESOURCE_BUDGET_EXHAUSTED",
            "Yêu cầu đã dùng hết ngân sách tài nguyên cho phép trước khi tạo được lịch trình "
            "hợp lệ.",
            retryable=False,
        )


class RequestDeadlineExceeded(ApiError):
    """HTTP 504 error when request exceeds the warm 90s processing deadline."""

    def __init__(self) -> None:
        super().__init__(
            504,
            "REQUEST_DEADLINE_EXCEEDED",
            "Yêu cầu vượt quá thời gian xử lý tối đa (90 giây). Vui lòng thử lại.",
            retryable=True,
        )
