"""
As contas dos jogos do Especial de Natal, para conferir as fases publicadas no painel.

São as mesmas regras do app (apps/mobile/src/domain/games/natal/*.ts): uma fase só passa se
o desafio tem solução (o trenó entrega em todas as chaminés com a solução dada, a máquina da
fábrica tem uma montagem que funciona, o mistério tem um só culpado…). Mudou lá, mude aqui;
os casos de content_cases.json rodam nos dois lados.
"""

import re
from collections.abc import Sequence
from itertools import pairwise, permutations
from typing import Any

Obj = dict[str, Any]

# ── Trenó Programado ─────────────────────────────────────────────────────────────────────

SLEIGH_DIRS = ("N", "L", "S", "O")
SLEIGH_CMDS = ("frente", "esquerda", "direita", "entregar")
SLEIGH_MAX_TIMES = 9
SLEIGH_MAX_REPEAT = 5
SLEIGH_MAX_GRID = 7
SLEIGH_MAX_ACTIONS = 300
_STEP = {"N": (0, -1), "L": (1, 0), "S": (0, 1), "O": (-1, 0)}
_LEFT = {"N": "O", "O": "S", "S": "L", "L": "N"}
_RIGHT = {"N": "L", "L": "S", "S": "O", "O": "N"}


def sleigh_ok(cols: int, rows: int, start: Obj, chimneys: list[Obj], trees: list[Obj], program: Obj) -> bool:
    """O programa entrega em todas as chaminés sem bater, sair do mapa ou errar a entrega?"""
    blocks: list[Obj] = program["blocks"]
    repeat: int = program["repeat"]
    if repeat * sum(b["times"] for b in blocks) > SLEIGH_MAX_ACTIONS:
        return False
    tree_set = {(t["x"], t["y"]) for t in trees}
    chimney_set = {(c["x"], c["y"]) for c in chimneys}
    done: set[tuple[int, int]] = set()
    x, y, d = start["x"], start["y"], start["dir"]
    for _ in range(repeat):
        for b in blocks:
            for _ in range(b["times"]):
                cmd = b["cmd"]
                if cmd == "frente":
                    x, y = x + _STEP[d][0], y + _STEP[d][1]
                    if not (0 <= x < cols and 0 <= y < rows) or (x, y) in tree_set:
                        return False
                elif cmd == "esquerda":
                    d = _LEFT[d]
                elif cmd == "direita":
                    d = _RIGHT[d]
                else:
                    if (x, y) not in chimney_set or (x, y) in done:
                        return False
                    done.add((x, y))
    return done == chimney_set


# ── Fábrica do Duende ────────────────────────────────────────────────────────────────────

OP_PATTERN = re.compile(r"[+\-x/][1-9]")
FACTORY_MAX_SLOTS = 3


def is_op(value: object) -> bool:
    return isinstance(value, str) and OP_PATTERN.fullmatch(value) is not None


def apply_op(op: str, n: int) -> int | None:
    k = int(op[1:])
    if op[0] == "+":
        return n + k
    if op[0] == "-":
        return n - k
    if op[0] == "x":
        return n * k
    return n // k if n % k == 0 else None


def machine_output(ops: Sequence[str], value: int) -> int | None:
    out: int | None = value
    for op in ops:
        if out is None:
            return None
        out = apply_op(op, out)
    return out


def find_ops(palette: Sequence[str], slots: int, examples: list[Obj]) -> list[str] | None:
    """Alguma montagem com as peças (pode repetir) transforma cada entrada na saída?"""
    combos: list[list[str]] = [[]]
    for _ in range(slots):
        combos = [[*c, op] for c in combos for op in palette]
    for ops in combos:
        if all(machine_output(ops, int(e["input"])) == e["output"] for e in examples):
            return ops
    return None


# ── Pisca-pisca ──────────────────────────────────────────────────────────────────────────

BULB_COLORS = ("vermelho", "verde", "dourado", "azul", "branco")
BLINK_MAX_EVERY = 6
BLINK_MIN_STEPS = 4
BLINK_MAX_STEPS = 12


def valid_rule(rule: object) -> bool:
    if not isinstance(rule, dict):
        return False
    every, offset = rule.get("every"), rule.get("offset")
    return (
        isinstance(every, int)
        and not isinstance(every, bool)
        and isinstance(offset, int)
        and not isinstance(offset, bool)
        and 1 <= every <= BLINK_MAX_EVERY
        and 0 <= offset < every
    )


def blink_pattern(rule: Obj, steps: int) -> tuple[bool, ...]:
    return tuple(s % rule["every"] == rule["offset"] for s in range(steps))


# ── Lista do Bom Velhinho ────────────────────────────────────────────────────────────────

TEXT_OPS = ("=", "!=")
NUMBER_OPS = ("=", "!=", ">", "<", ">=", "<=")


def _holds(value: Any, op: str, target: Any) -> bool:
    if op == "=":
        return bool(value == target)
    if op == "!=":
        return bool(value != target)
    if op == ">":
        return bool(value > target)
    if op == "<":
        return bool(value < target)
    if op == ">=":
        return bool(value >= target)
    return bool(value <= target)


def find_filter(columns: list[Obj], rows: list[Obj], target: Sequence[str], max_conds: int) -> bool:
    """Algum WHERE com até `max_conds` condições devolve exatamente as linhas do alvo?"""
    want = frozenset(target)
    singles: list[frozenset[str]] = []
    for col in columns:
        values = {r["cells"][col["id"]] for r in rows}
        ops = NUMBER_OPS if col["kind"] == "number" else TEXT_OPS
        for value in values:
            for op in ops:
                hit = frozenset(r["id"] for r in rows if _holds(r["cells"][col["id"]], op, value))
                if hit == want:
                    return True
                singles.append(hit)
    if max_conds < 2:
        return False
    for i, a in enumerate(singles):
        for b in singles[i + 1 :]:
            if a & b == want or a | b == want:
                return True
    return False


# ── Rota da Noite de Natal ───────────────────────────────────────────────────────────────

ROUTE_MIN_NODES = 3
ROUTE_MAX_NODES = 7


def best_tour(node_ids: Sequence[str], edges: list[Obj]) -> int | None:
    """A volta mais curta saindo do primeiro ponto, passando por todos e voltando (ou None)."""
    km = {frozenset((e["a"], e["b"])): e["km"] for e in edges}
    home, *rest = node_ids
    best: int | None = None
    for order in permutations(rest):
        path = [home, *order, home]
        legs = [km.get(frozenset((a, b))) for a, b in pairwise(path)]
        if all(leg is not None for leg in legs):
            total = sum(leg for leg in legs if leg is not None)
            best = total if best is None else min(best, total)
    return best


# ── Meias na Lareira ─────────────────────────────────────────────────────────────────────

STOCKING_MAX_CANDIES = 20
STOCKING_MIN_VARS = 2
STOCKING_MAX_VARS = 4
_NAME = re.compile(r"[a-z_][a-z0-9_]*")
_TOKEN = re.compile(r"\s*([a-z_][a-z0-9_]*|\d+|[+\-*])\s*")


def _evaluate(expr: str, variables: dict[str, int]) -> int:
    tokens = [t.strip() for t in _TOKEN.findall(expr)]
    if not tokens or "".join(tokens) != re.sub(r"\s+", "", expr):
        raise ValueError(expr)

    def value(t: str) -> int:
        if t.isdigit():
            return int(t)
        if not _NAME.fullmatch(t) or t not in variables:
            raise ValueError(t)
        return variables[t]

    if len(tokens) % 2 == 0:
        raise ValueError(expr)
    terms = [value(tokens[0])]
    signs: list[str] = []
    for i in range(1, len(tokens), 2):
        op, v = tokens[i], value(tokens[i + 1])
        if op == "*":
            terms[-1] *= v
        elif op in "+-":
            signs.append(op)
            terms.append(v)
        else:
            raise ValueError(op)
    total = terms[0]
    for sign, t in zip(signs, terms[1:], strict=True):
        total = total + t if sign == "+" else total - t
    return total


def run_stockings(lines: Sequence[str]) -> tuple[list[dict[str, int]], list[str]] | None:
    """Os valores depois de cada linha e as variáveis na ordem (None se não entende)."""
    variables: dict[str, int] = {}
    names: list[str] = []
    snapshots: list[dict[str, int]] = []
    try:
        for raw in lines:
            line = raw.strip()
            aug = re.fullmatch(r"([a-z_][a-z0-9_]*)\s*([+\-*])=\s*(.+)", line)
            if aug:
                name, op, expr = aug.groups()
                if name not in variables:
                    return None
                variables[name] = _evaluate(f"{name} {op} {expr}", variables)
            else:
                parts = line.split("=")
                if len(parts) != 2:
                    return None
                left = [s.strip() for s in parts[0].split(",")]
                right = [s.strip() for s in parts[1].split(",")]
                if len(left) != len(right) or not all(_NAME.fullmatch(n) for n in left):
                    return None
                values = [_evaluate(e, variables) for e in right]
                for n, v in zip(left, values, strict=True):
                    if n not in names:
                        names.append(n)
                    variables[n] = v
            snapshots.append(dict(variables))
    except ValueError:
        return None
    return snapshots, names


# ── Esteira de Presentes ─────────────────────────────────────────────────────────────────

GIFT_COLORS = ("vermelho", "verde", "azul", "dourado")
GIFT_SIZES = ("P", "M", "G")
BELT_MAX_WEIGHT = 20


def _belt_value_ok(field: str, value: object) -> bool:
    if field == "cor":
        return value in GIFT_COLORS
    if field == "tamanho":
        return value in GIFT_SIZES
    if field == "peso":
        return isinstance(value, int) and not isinstance(value, bool) and 1 <= value <= BELT_MAX_WEIGHT
    return isinstance(value, bool)


def belt_cond_ok(cond: object, depth: int = 0) -> bool:
    if not isinstance(cond, dict):
        return False
    if "all" in cond or "any" in cond:
        parts = cond.get("all", cond.get("any"))
        return (
            depth == 0
            and isinstance(parts, list)
            and 2 <= len(parts) <= 3
            and all(belt_cond_ok(p, depth + 1) for p in parts)
        )
    field = cond.get("field")
    if field not in ("cor", "tamanho", "peso", "fragil"):
        return False
    ops = NUMBER_OPS_BELT if field == "peso" else ("==", "!=")
    return cond.get("op") in ops and _belt_value_ok(field, cond.get("value"))


NUMBER_OPS_BELT = ("==", "!=", ">", "<", ">=", "<=")


# ── Prateleira de Brinquedos ─────────────────────────────────────────────────────────────

TOYS = ("urso", "bola", "trem", "boneca", "robo", "piao", "carrinho", "pipa", "livro", "tambor")
SHELF_MAX = 6


def _toy(arg: str) -> str:
    m = re.fullmatch(r'"([a-z]+)"', arg.strip())
    if not m:
        raise ValueError(arg)
    return m.group(1)


def _int(arg: str) -> int:
    if not re.fullmatch(r"-?\d+", arg.strip()):
        raise ValueError(arg)
    return int(arg.strip())


def run_shelf(lines: Sequence[str]) -> list[list[str]] | None:
    """A lista depois de cada linha (None se não entende ou dá erro)."""
    states: list[list[str]] = []
    items: list[str] | None = None
    name = ""

    def at(current: list[str], i: int, insert: bool = False) -> int:
        k = len(current) + i if i < 0 else i
        if insert:
            return max(0, min(len(current), k))
        if not 0 <= k < len(current):
            raise ValueError(i)
        return k

    try:
        for raw in lines:
            line = raw.strip()
            if items is None:
                m = re.fullmatch(r"([a-z_][a-z0-9_]*)\s*=\s*\[(.*)\]", line)
                if not m:
                    return None
                name = m.group(1)
                items = [] if not m.group(2).strip() else [_toy(a) for a in m.group(2).split(",")]
            else:
                call = re.fullmatch(rf"{name}\.(append|insert|pop|remove|reverse)\((.*)\)", line)
                assign = re.fullmatch(rf"{name}\[(-?\d+)\]\s*=\s*(.+)", line)
                if call:
                    method, args = call.groups()
                    parts = [] if not args.strip() else args.split(",")
                    if method == "append" and len(parts) == 1:
                        items.append(_toy(parts[0]))
                    elif method == "insert" and len(parts) == 2:
                        items.insert(at(items, _int(parts[0]), insert=True), _toy(parts[1]))
                    elif method == "pop" and len(parts) <= 1:
                        if not items:
                            return None
                        items.pop(at(items, _int(parts[0])) if parts else len(items) - 1)
                    elif method == "remove" and len(parts) == 1:
                        items.remove(_toy(parts[0]))
                    elif method == "reverse" and not parts:
                        items.reverse()
                    else:
                        return None
                elif assign:
                    items[at(items, int(assign.group(1)))] = _toy(assign.group(2))
                else:
                    return None
            states.append(list(items))
    except ValueError:
        return None
    return states if items is not None else None


# ── Quem Comeu os Biscoitos? ─────────────────────────────────────────────────────────────

SUSPECT_KINDS = ("duende", "rena", "gato", "boneco")


def claim_ok(claim: object, ids: Sequence[str], depth: int = 0) -> bool:
    if not isinstance(claim, dict) or depth > 2:
        return False
    if "is" in claim:
        return claim["is"] in ids
    if "not" in claim:
        return claim["not"] in ids
    parts = claim.get("and", claim.get("or"))
    return isinstance(parts, list) and len(parts) == 2 and all(claim_ok(p, ids, depth + 1) for p in parts)


def claim_true(claim: Obj, culprit: str) -> bool:
    if "is" in claim:
        return bool(claim["is"] == culprit)
    if "not" in claim:
        return bool(claim["not"] != culprit)
    if "and" in claim:
        return all(claim_true(p, culprit) for p in claim["and"])
    return any(claim_true(p, culprit) for p in claim["or"])


def culprits(suspects: Sequence[str], statements: list[Obj], liars: int) -> list[str]:
    return [s for s in suspects if sum(not claim_true(st["claim"], s) for st in statements) == liars]


# ── Promoção ou Golpe? ───────────────────────────────────────────────────────────────────

LINK_CHANNELS = ("sms", "email", "whatsapp", "anuncio")
SUFFIXES = (
    "com.br",
    "net.br",
    "org.br",
    "gov.br",
    "app.br",
    "com",
    "net",
    "org",
    "br",
    "shop",
    "store",
    "online",
    "site",
    "xyz",
    "top",
    "info",
    "club",
)
_LABEL = re.compile(r"[a-z0-9]([a-z0-9-]*[a-z0-9])?")


def link_domain(url: str) -> str | None:
    """O dono + o final do endereço (ex.: "ofertas.shop"), ou None se o jogo não entende."""
    m = re.fullmatch(r"(https?)://([^/?#]+)([/?#].*)?", url)
    if not m:
        return None
    labels = m.group(2).split(".")
    if len(labels) < 2 or not all(_LABEL.fullmatch(label) for label in labels):
        return None
    for suffix in SUFFIXES:
        parts = suffix.split(".")
        if len(labels) <= len(parts) or ".".join(labels[-len(parts) :]) != suffix:
            continue
        return ".".join(labels[-len(parts) - 1 :])
    return None


# ── Suéter Pixelado ──────────────────────────────────────────────────────────────────────

YARNS = ("B", "V", "G", "D", "A", "P")
SWEATER_MIN = 3
SWEATER_MAX = 10


def decode_row(row: str) -> list[str] | None:
    out: list[str] = []
    for part in row.strip().split():
        m = re.fullmatch(r"(\d{1,2})([A-Z])", part)
        if not m or m.group(2) not in YARNS or int(m.group(1)) < 1:
            return None
        out.extend([m.group(2)] * int(m.group(1)))
    return out or None


# ── Saco do Noel ─────────────────────────────────────────────────────────────────────────

GIFT_ICONS = ("bicicleta", "boneca", "livro", "bola", "jogo", "urso", "patins", "violao", "trem", "tinta")
SACK_MIN_GIFTS = 3
SACK_MAX_GIFTS = 7
SACK_MAX_GIFT_WEIGHT = 20
SACK_MAX_JOY = 50
SACK_MAX_CAPACITY = 60

# ── Kivo e o Vírus da Nevasca (batalha) ──────────────────────────────────────────────────

BATTLE_SKILLS = ("raio", "antivirus", "firewall", "checar", "doisfatores", "escanear", "atualizar", "backup")
BATTLE_ENEMIES = ("verme", "impostor", "troia", "avalanche", "glitch")
BATTLE_SPEAKERS = ("noel", "mamae", "elfo", "rena", "kivo", "glitch")
BATTLE_PLACES = ("oficina", "correio", "estabulo", "servidores")
BATTLE_MIN_ENERGY = 3
BATTLE_MAX_ENERGY = 5
BATTLE_MAX_START_ENEMIES = 3
SCENE_MAX_LINES = 8
# Cada inimigo precisa da habilidade que o vence (senão a luta não tem saída).
BATTLE_NEEDS = {"impostor": "checar", "troia": "escanear", "glitch": "backup"}

# ── Cerco à Vila do Noel (defesa) ────────────────────────────────────────────────────────

DEFENSE_COLS = 7
DEFENSE_ROWS = 6
DEFENSE_FOES = ("boneco", "pinguim", "blindado", "colosso")
DEFENSE_ARMORED = ("blindado", "colosso")
DEFENSE_AMMO = ("bola", "chocolate", "sino")
DEFENSE_CONDS = ("blindado", "rapido", "chefe")
DEFENSE_PRIORITIES = ("primeiro", "forte", "fraco")
DEFENSE_TOWER_COST = 5
DEFENSE_MAX_COOKIES = 40
DEFENSE_MAX_LIVES = 7
DEFENSE_MAX_WAVES = 4
DEFENSE_MAX_WAVE_FOES = 12
DEFENSE_MIN_PATH = 6
DEFENSE_MAX_SLOTS = 8


def _in_grid(c: Sequence[int]) -> bool:
    return 0 <= c[0] < DEFENSE_COLS and 0 <= c[1] < DEFENSE_ROWS


def defense_map_problem(path: list[list[int]], slots: list[list[int]]) -> str | None:
    """Trilha contínua (passos de uma casa, sem repetir) e vagas ao lado dela; como no app."""
    if len(path) < DEFENSE_MIN_PATH or not all(_in_grid(c) for c in path):
        return "path"
    for a, b in pairwise(path):
        if abs(a[0] - b[0]) + abs(a[1] - b[1]) != 1:
            return "path"
    if len({tuple(c) for c in path}) != len(path):
        return "path"
    if not 1 <= len(slots) <= DEFENSE_MAX_SLOTS or not all(_in_grid(c) for c in slots):
        return "slots"
    if len({tuple(c) for c in slots}) != len(slots):
        return "slots"
    path_set = {tuple(c) for c in path}
    for s in slots:
        near = any(max(abs(s[0] - p[0]), abs(s[1] - p[1])) <= 1 for p in path)
        if tuple(s) in path_set or not near:
            return "slots"
    return None
