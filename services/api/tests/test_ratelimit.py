"""Limite de tentativas de senha: janela deslizante e memória limitada."""

from kivo_api.ratelimit import LoginLimiter


def test_blocks_after_max_failures_until_the_window_passes() -> None:
    limiter = LoginLimiter(max_attempts=3, window_seconds=60)
    for t in (0, 1, 2):
        assert limiter.retry_after("ana", now=t) is None
        limiter.fail("ana", now=t)
    assert limiter.retry_after("ana", now=3) == 58
    assert limiter.retry_after("bia", now=3) is None
    assert limiter.retry_after("ana", now=60) is None  # a 1ª falha saiu da janela


def test_reset_clears_the_failures() -> None:
    limiter = LoginLimiter(max_attempts=2, window_seconds=60)
    limiter.fail("ana", now=0)
    limiter.fail("ana", now=1)
    assert limiter.retry_after("ana", now=2) is not None
    limiter.reset("ana")
    assert limiter.retry_after("ana", now=2) is None


def test_checking_does_not_use_memory() -> None:
    limiter = LoginLimiter(max_attempts=3, window_seconds=60)
    for i in range(100):
        limiter.retry_after(f"conta-{i}", now=0)
    assert len(limiter) == 0


def test_old_entries_are_dropped() -> None:
    limiter = LoginLimiter(max_attempts=3, window_seconds=60)
    limiter.fail("ana", now=0)
    assert limiter.retry_after("ana", now=61) is None
    assert len(limiter) == 0


def test_memory_has_a_ceiling() -> None:
    limiter = LoginLimiter(max_attempts=3, window_seconds=60, max_keys=100)
    for i in range(1000):
        limiter.fail(f"conta-{i}", now=0)
    assert len(limiter) == 100
    assert limiter.retry_after("conta-999", now=0) is None  # 1 falha só: ainda não bloqueia
