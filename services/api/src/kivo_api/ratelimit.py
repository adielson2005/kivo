"""
Limite de tentativas de senha erradas (janela deslizante), por e-mail + IP.

Fica em memória: serve para um processo. Com várias instâncias, a mesma interface
passa a usar Redis (Fase 5); quem chama não muda.

A memória é limitada: consultar não cria registro, cada chave guarda no máximo
`max_attempts` horários e há um teto de chaves (as mais antigas saem primeiro).
"""

import time
from collections import deque


class LoginLimiter:
    def __init__(self, max_attempts: int, window_seconds: int, max_keys: int = 50_000) -> None:
        self.max_attempts = max_attempts
        self.window = window_seconds
        self.max_keys = max_keys
        self._failures: dict[str, deque[float]] = {}

    def __len__(self) -> int:
        """Quantas chaves estão sendo acompanhadas agora."""
        return len(self._failures)

    def _recent(self, key: str, now: float) -> deque[float] | None:
        hits = self._failures.get(key)
        if hits is None:
            return None
        while hits and now - hits[0] >= self.window:
            hits.popleft()
        if not hits:
            del self._failures[key]
            return None
        return hits

    def retry_after(self, key: str, now: float | None = None) -> int | None:
        """Segundos até poder tentar de novo, ou None se não está bloqueado."""
        t = time.monotonic() if now is None else now
        hits = self._recent(key, t)
        if hits is None or len(hits) < self.max_attempts:
            return None
        return max(1, int(self.window - (t - hits[0])) + 1)

    def fail(self, key: str, now: float | None = None) -> None:
        t = time.monotonic() if now is None else now
        hits = self._recent(key, t)
        if hits is None:
            while len(self._failures) >= self.max_keys:
                # Teto de memória: descarta a chave mais antiga (ordem de inserção).
                del self._failures[next(iter(self._failures))]
            hits = self._failures[key] = deque(maxlen=self.max_attempts)
        hits.append(t)

    def reset(self, key: str) -> None:
        self._failures.pop(key, None)
