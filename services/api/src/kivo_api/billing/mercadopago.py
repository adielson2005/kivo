"""
Cliente da API do Mercado Pago (https://api.mercadopago.com) e conferência dos avisos (webhooks).

Usado só com o Access Token do servidor; nunca no app. Toda criação leva X-Idempotency-Key:
repetir a mesma chamada (rede instável) não cria uma segunda cobrança.
"""

import hashlib
import hmac
from typing import Any
from urllib.parse import urlencode

import httpx

API = "https://api.mercadopago.com"
TIMEOUT = httpx.Timeout(15.0, connect=5.0)


class MercadoPagoError(Exception):
    """A API do Mercado Pago recusou ou não respondeu. A mensagem nunca leva o token."""

    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.status = status


class MercadoPago:
    def __init__(self, access_token: str, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self._client = httpx.AsyncClient(
            base_url=API,
            timeout=TIMEOUT,
            transport=transport,
            headers={"Authorization": f"Bearer {access_token}", "Accept": "application/json"},
        )

    async def _call(
        self, method: str, path: str, body: dict[str, Any] | None = None, idempotency: str | None = None
    ) -> dict[str, Any]:
        headers = {"X-Idempotency-Key": idempotency} if idempotency else {}
        try:
            response = await self._client.request(method, path, json=body, headers=headers)
        except httpx.HTTPError as error:
            raise MercadoPagoError(0, "Mercado Pago não respondeu.") from error
        if response.status_code >= 400:
            raise MercadoPagoError(response.status_code, f"Mercado Pago recusou ({response.status_code}).")
        data: dict[str, Any] = response.json()
        return data

    # Checkout Pro (pagamento único: Pix, cartão, boleto) ----------------------------------
    async def create_preference(self, body: dict[str, Any], idempotency: str) -> dict[str, Any]:
        return await self._call("POST", "/checkout/preferences", body, idempotency)

    async def get_payment(self, payment_id: str) -> dict[str, Any]:
        return await self._call("GET", f"/v1/payments/{payment_id}")

    async def search_payments(self, external_reference: str) -> list[dict[str, Any]]:
        """Pagamentos de uma compra (referência nossa), do mais novo para o mais antigo."""
        query = urlencode(
            {
                "external_reference": external_reference,
                "sort": "date_created",
                "criteria": "desc",
                "limit": 10,
            }
        )
        data = await self._call("GET", f"/v1/payments/search?{query}")
        results = data.get("results")
        return [item for item in results if isinstance(item, dict)] if isinstance(results, list) else []

    async def refund(self, payment_id: str, idempotency: str) -> dict[str, Any]:
        return await self._call("POST", f"/v1/payments/{payment_id}/refunds", {}, idempotency)

    # Assinaturas (mensal recorrente no cartão) --------------------------------------------
    async def create_preapproval(self, body: dict[str, Any], idempotency: str) -> dict[str, Any]:
        return await self._call("POST", "/preapproval", body, idempotency)

    async def get_preapproval(self, preapproval_id: str) -> dict[str, Any]:
        return await self._call("GET", f"/preapproval/{preapproval_id}")

    async def cancel_preapproval(self, preapproval_id: str) -> dict[str, Any]:
        return await self._call("PUT", f"/preapproval/{preapproval_id}", {"status": "cancelled"})

    async def get_authorized_payment(self, authorized_id: str) -> dict[str, Any]:
        return await self._call("GET", f"/authorized_payments/{authorized_id}")

    async def aclose(self) -> None:
        await self._client.aclose()


def verify_signature(
    secret: str, x_signature: str | None, x_request_id: str | None, data_id: str | None
) -> bool:
    """
    Confere o cabeçalho `x-signature` de um aviso do Mercado Pago ("ts=...,v1=...").

    O texto assinado é `id:<data.id>;request-id:<x-request-id>;ts:<ts>;` (partes ausentes ficam
    de fora; um data.id alfanumérico vai em minúsculas), com HMAC-SHA256 e a assinatura secreta
    do painel. Comparação em tempo constante.
    """
    if not secret or not x_signature:
        return False
    parts: dict[str, str] = {}
    for piece in x_signature.split(","):
        key, sep, value = piece.strip().partition("=")
        if sep:
            parts[key.strip()] = value.strip()
    ts, v1 = parts.get("ts"), parts.get("v1")
    if not ts or not v1:
        return False
    manifest = ""
    if data_id:
        manifest += f"id:{data_id.lower() if data_id.isalnum() else data_id};"
    if x_request_id:
        manifest += f"request-id:{x_request_id};"
    manifest += f"ts:{ts};"
    expected = hmac.new(secret.encode(), manifest.encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, v1)
