"""Limite de tentativas de senha: janela deslizante e memória limitada."""

from kivo_api.ratelimit import LoginLimiter, RequestCounter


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


def test_count_sees_only_the_window() -> None:
    limiter = LoginLimiter(max_attempts=5, window_seconds=60)
    limiter.fail("ana", now=0)
    limiter.fail("ana", now=30)
    assert limiter.count("ana", now=31) == 2
    assert limiter.count("ana", now=61) == 1
    assert limiter.count("bia", now=61) == 0


def test_request_counter_limits_each_key_per_window() -> None:
    counter = RequestCounter(limit=3, window_seconds=60)
    assert [counter.hit("1.2.3.4", now=t) for t in (0, 1, 2)] == [None, None, None]
    assert counter.hit("1.2.3.4", now=10) == 51  # até a próxima janela
    assert counter.hit("5.6.7.8", now=10) is None  # outro IP não divide a conta
    assert counter.hit("1.2.3.4", now=60) is None  # janela nova


def test_request_counter_memory_has_a_ceiling() -> None:
    counter = RequestCounter(limit=10, window_seconds=60, max_keys=50)
    for i in range(1000):
        counter.hit(f"10.0.{i // 256}.{i % 256}", now=1)
    assert len(counter) == 50
