from decimal import Decimal, ROUND_HALF_UP


SCORE_PRECISION = Decimal("0.01")


class DomainError(Exception):
    status_code: int = 400


class NotFoundError(DomainError):
    status_code = 404


class ConflictError(DomainError):
    status_code = 409


class ForbiddenError(DomainError):
    status_code = 403


class ValidationError(DomainError):
    status_code = 422


def quantize_score(value: Decimal) -> Decimal:
    """Round scores consistently to 2 decimal places on the backend."""
    return value.quantize(SCORE_PRECISION, rounding=ROUND_HALF_UP)
