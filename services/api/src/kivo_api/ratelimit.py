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

    def count(self, key: str, now: float | None = None) -> int:
        """Quantas tentativas contam agora (dentro da janela)."""
        hits = self._recent(key, time.monotonic() if now is None else now)
        return 0 if hits is None else len(hits)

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


class RequestCounter:
    """
    Pedidos por chave numa janela fixa (ex.: por IP, por minuto). Um contador por chave, e não
    um horário por pedido: aguenta milhares de pedidos por minuto com memória pequena e fixa.
    """

    def __init__(self, limit: int, window_seconds: int, max_keys: int = 100_000) -> None:
        self.limit = limit
        self.window = window_seconds
        self.max_keys = max_keys
        self._slot = -1
        self._counts: dict[str, int] = {}

    def __len__(self) -> int:
        return len(self._counts)

    def hit(self, key: str, now: float | None = None) -> int | None:
        """Conta um pedido. Devolve os segundos até a próxima janela se passou do limite, senão None."""
        t = time.monotonic() if now is None else now
        slot = int(t // self.window)
        if slot != self._slot:
            # Janela nova: tudo zera de uma vez (nada de varrer chave por chave).
            self._slot = slot
            self._counts.clear()
        count = self._counts.get(key, 0) + 1
        if count == 1 and len(self._counts) >= self.max_keys:
            # Teto de memória (muitos IPs diferentes): sai o mais antigo.
            del self._counts[next(iter(self._counts))]
        self._counts[key] = count
        if count <= self.limit:
            return None
        return max(1, int((slot + 1) * self.window - t) + 1)
