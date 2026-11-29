from fastapi import Depends, Header, HTTPException, status

from app.schemas import Actor, UserRole


def get_current_actor(
    x_user_id: str | None = Header(default=None),
    x_user_role: str | None = Header(default=None),
) -> Actor | None:
    """Resolve the current caller from auth headers (replace with JWT/session auth)."""
    if not x_user_id or not x_user_role:
        return None
    try:
        return Actor(user_id=x_user_id, role=UserRole(x_user_role))
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials.",
        ) from exc


def require_admin_actor(
    actor: Actor | None = Depends(get_current_actor),
) -> Actor:
    """Ensure the authenticated caller has admin privileges."""
    if actor is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    if actor.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required.",
        )
    return actor
