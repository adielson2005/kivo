"""
O formato que cada item do catálogo precisa ter para o app conseguir mostrar.

Porte de apps/mobile/src/content/schema.ts, função por função: o app confere o item antes
de usar (e ignora o que estiver fora do formato); a API confere ao salvar, para o painel
avisar quem está editando. Os dois lados passam pelos mesmos casos de teste
(tests/content_cases.json). Mudou uma regra aqui? Mude lá também.

As regras garantem o formato (o app nunca quebra); se o texto está bom, quem diz é a revisão.
"""

import math
import re
import unicodedata
from collections.abc import Callable
from typing import Any, TypeGuard

from . import natal_games as ng
from .rules import LIGHTNING_GAME_ID, MAX_LIGHTNING_QUESTIONS
from .rules import MAX_GAME_LEVEL_BASE_XP as MAX_LEVEL_XP

#: Jogos com fases jogáveis (o id da fase no catálogo é `jogo:fase`).
PLAYABLE_GAMES = (
    "algorithm",
    "bug-hunt",
    "complete-code",
    "memory",
    LIGHTNING_GAME_ID,
    "database",
    "binary",
    "trace",
    "gates",
    "guess",
    "sort",
    "pattern",
    "robot",
    "hanoi",
    "graph",
    "cipher",
    "rgb",
    "detective",
    "network",
    "ui-builder",
    "ai-review",
    "password",
    "phishing",
    "stack",
    "flow",
    "pixels",
    "terminal",
    "types",
    "bst",
    "states",
    "natal-treno",
    "natal-fabrica",
    "natal-pisca",
    "natal-lista",
    "natal-rota",
    "natal-meias",
    "natal-esteira",
    "natal-prateleira",
    "natal-biscoitos",
    "natal-golpe",
    "natal-sueter",
    "natal-saco",
    "natal-batalha",
    "natal-defesa",
)

LEVELS = ("Básico", "Intermediário", "Avançado")
CODE_LANGS = ("python", "javascript", "sql", "pseudo")
SCENES = (
    "path",
    "blocks",
    "careers",
    "coffee",
    "boxes",
    "umbrella",
    "checkpoint",
    "computer",
    "scoreboard",
    "fork",
)
TERM_CATEGORIES = (
    "Programação",
    "Hardware",
    "Redes",
    "Inteligência artificial",
    "Segurança",
    "Cloud",
    "Banco de dados",
    "UX/UI",
    "Infraestrutura",
)
AREAS = ("dev", "ai", "security", "infra", "other")
MODULE_KINDS = ("lesson", "game", "project", "assessment")
BUG_KINDS = ("Sintaxe", "Lógica", "Código de IA")
STEP_KINDS = ("intro", "explain", "steps", "code", "choice", "truefalse", "order", "summary")
#: Para onde o botão "continuar" de uma aula pode levar.
NEXT_PATHS = (
    "/game/algorithm",
    "/game/bug-hunt",
    "/game/complete-code",
    "/game/memory",
    "/game/lightning",
    "/game/database",
    "/game/binary",
    "/game/trace",
    "/game/gates",
    "/game/guess",
    "/game/sort",
    "/game/pattern",
    "/game/robot",
    "/game/hanoi",
    "/game/graph",
    "/game/cipher",
    "/game/rgb",
    "/game/detective",
    "/game/network",
    "/game/ui-builder",
    "/game/ai-review",
    "/game/password",
    "/game/phishing",
    "/game/stack",
    "/game/flow",
    "/game/pixels",
    "/game/terminal",
    "/game/types",
    "/game/bst",
    "/game/states",
    "/game/natal-treno",
    "/game/natal-fabrica",
    "/game/natal-pisca",
    "/game/natal-lista",
    "/game/natal-rota",
    "/game/natal-meias",
    "/game/natal-esteira",
    "/game/natal-prateleira",
    "/game/natal-biscoitos",
    "/game/natal-golpe",
    "/game/natal-sueter",
    "/game/natal-saco",
    "/game/natal-batalha",
    "/game/natal-defesa",
    "/dictionary",
)
NEXT_ROUTES = ("/lesson/[id]", "/dictionary/[id]", "/roadmap/[id]", "/career/[id]")
BLANK = re.compile(r"\{\{([0-9]+)\}\}")

Obj = dict[str, Any]

MISSING = object()


def is_text(value: object) -> TypeGuard[str]:
    return isinstance(value, str) and value.strip() != ""


def is_number(value: object) -> TypeGuard[float]:
    return isinstance(value, int | float) and not isinstance(value, bool)


def is_int(value: object) -> TypeGuard[float]:
    """Inteiro como o JSON entende: 20 e 20.0 valem; verdadeiro/falso não."""
    if isinstance(value, bool):
        return False
    return isinstance(value, int) or (isinstance(value, float) and value.is_integer())


def _options(values: tuple[Any, ...]) -> str:
    return ", ".join(str(v) for v in values)


class Check:
    """Junta os problemas encontrados, pelo caminho do campo (ex.: "data.steps.2.options")."""

    def __init__(self) -> None:
        self.errors: dict[str, str] = {}

    def fail(self, path: str, message: str) -> bool:
        self.errors.setdefault(path, message)
        return False

    def text(self, o: Obj, key: str, path: str) -> bool:
        """Texto obrigatório (não vazio)."""
        return is_text(o.get(key)) or self.fail(f"{path}.{key}", "Falta um texto aqui.")

    def str_(self, o: Obj, key: str, path: str) -> bool:
        """Texto que pode ficar vazio, mas precisa existir."""
        return isinstance(o.get(key), str) or self.fail(
            f"{path}.{key}", 'Precisa ser um texto (pode ficar vazio: "").'
        )

    def opt_str(self, o: Obj, key: str, path: str) -> bool:
        value = o.get(key, MISSING)
        return (
            value is MISSING or isinstance(value, str) or self.fail(f"{path}.{key}", "Precisa ser um texto.")
        )

    def opt_bool(self, o: Obj, key: str, path: str) -> bool:
        value = o.get(key, MISSING)
        return (
            value is MISSING
            or isinstance(value, bool)
            or self.fail(f"{path}.{key}", "Precisa ser true ou false.")
        )

    def one_of(self, o: Obj, key: str, path: str, allowed: tuple[Any, ...]) -> bool:
        value = o.get(key, MISSING)
        # True == 1 em Python: verdadeiro/falso nunca vale como número aqui.
        ok = not isinstance(value, bool) and value in allowed
        return ok or self.fail(f"{path}.{key}", f"Use um destes valores: {_options(allowed)}.")

    def opt_one_of(self, o: Obj, key: str, path: str, allowed: tuple[Any, ...]) -> bool:
        return key not in o or self.one_of(o, key, path, allowed)

    def strings(self, o: Obj, key: str, path: str, minimum: int = 0) -> bool:
        """Lista de textos, com pelo menos `minimum` itens."""
        value = o.get(key)
        ok = isinstance(value, list) and len(value) >= minimum and all(isinstance(i, str) for i in value)
        need = f" com pelo menos {minimum}" if minimum else ""
        return ok or self.fail(f"{path}.{key}", f"Precisa ser uma lista de textos{need}.")

    def list_(self, o: Obj, key: str, path: str, minimum: int = 0) -> list[Obj] | None:
        """Lista de objetos com pelo menos `minimum` itens; devolve os itens para conferir um a um."""
        value = o.get(key)
        if not isinstance(value, list) or len(value) < minimum or not all(isinstance(i, dict) for i in value):
            need = f" com pelo menos {minimum} itens" if minimum else ""
            self.fail(f"{path}.{key}", f"Precisa ser uma lista{need}.")
            return None
        return value

    def ids(self, items: list[Obj], path: str) -> list[str] | None:
        """Itens com `id` de texto, sem repetir. Devolve os ids (ou None se algum estiver errado)."""
        ids: list[str] = []
        ok = True
        for i, item in enumerate(items):
            item_id = item.get("id")
            if not is_text(item_id) or item_id in ids:
                ok = self.fail(f"{path}.{i}.id", "Cada item precisa de um id próprio, sem repetir.")
            else:
                ids.append(item_id)
        return ids if ok else None


def same_pieces(a: list[str], b: list[str]) -> bool:
    """As duas listas têm as mesmas peças, na mesma quantidade (a ordem pode mudar)."""
    return sorted(a) == sorted(b)


def check_id(c: Check, data: Obj, expected: str) -> None:
    # O id do item é o do catálogo. Se vier repetido dentro dos dados, precisa ser o mesmo.
    if "id" in data and data["id"] != expected:
        c.fail("data.id", f'O id dentro dos dados precisa ser "{expected}" (ou pode ficar de fora).')


def check_code(c: Check, value: object, path: str) -> None:
    if not isinstance(value, dict):
        c.fail(path, "O código precisa de lang e lines.")
        return
    c.one_of(value, "lang", path, CODE_LANGS)
    c.strings(value, "lines", path, 1)


def check_options(c: Check, o: Obj, path: str) -> None:
    """Alternativas de uma pergunta: pelo menos duas, e a resposta certa é uma delas."""
    options = c.list_(o, "options", path, 2)
    if options is None:
        return
    for i, option in enumerate(options):
        c.text(option, "text", f"{path}.options.{i}")
    ids = c.ids(options, f"{path}.options")
    if ids is not None and o.get("correct") not in ids:
        c.fail(f"{path}.correct", "A resposta certa precisa ser o id de uma das alternativas.")


def check_step(c: Check, step: Obj, path: str) -> None:
    c.opt_str(step, "say", path)
    kind = step.get("kind")
    if kind == "intro":
        c.text(step, "objective", path)
        c.strings(step, "outline", path)
        c.opt_one_of(step, "art", path, SCENES)
    elif kind == "explain":
        c.str_(step, "eyebrow", path)
        c.text(step, "title", path)
        c.text(step, "body", path)
        c.opt_str(step, "technical", path)
        c.opt_str(step, "analogy", path)
        c.opt_one_of(step, "art", path, SCENES)
    elif kind == "steps":
        c.str_(step, "eyebrow", path)
        c.text(step, "title", path)
        c.strings(step, "steps", path, 1)
        c.str_(step, "caption", path)
        c.opt_one_of(step, "art", path, SCENES)
    elif kind == "code":
        c.str_(step, "eyebrow", path)
        c.text(step, "title", path)
        c.str_(step, "body", path)
        c.one_of(step, "lang", path, CODE_LANGS)
        c.strings(step, "lines", path, 1)
    elif kind == "choice":
        c.str_(step, "eyebrow", path)
        c.text(step, "question", path)
        if "code" in step:
            check_code(c, step["code"], f"{path}.code")
        check_options(c, step, path)
        options = step.get("options")
        if isinstance(options, list):
            for i, option in enumerate(options):
                if isinstance(option, dict):
                    c.opt_str(option, "feedback", f"{path}.options.{i}")
        c.str_(step, "explanation", path)
        c.opt_str(step, "hint", path)
        c.text(step, "conceptId", path)
    elif kind == "truefalse":
        c.str_(step, "eyebrow", path)
        c.text(step, "statement", path)
        if not isinstance(step.get("answer"), bool):
            c.fail(f"{path}.answer", "A resposta precisa ser true ou false.")
        c.str_(step, "explanation", path)
        c.opt_str(step, "hint", path)
        c.text(step, "conceptId", path)
    elif kind == "order":
        c.str_(step, "eyebrow", path)
        c.text(step, "prompt", path)
        items = c.list_(step, "items", path, 2)
        if items is not None:
            for i, item in enumerate(items):
                c.text(item, "text", f"{path}.items.{i}")
                c.opt_one_of(item, "indent", f"{path}.items.{i}", (0, 1))
            ids = c.ids(items, f"{path}.items")
            # A resposta usa todos os itens, cada um uma vez.
            if (
                ids is not None
                and c.strings(step, "solution", path)
                and not same_pieces(step["solution"], ids)
            ):
                c.fail(f"{path}.solution", "A resposta precisa usar todos os itens, cada um uma vez.")
        c.str_(step, "explanation", path)
        c.opt_str(step, "hint", path)
        c.text(step, "conceptId", path)
    elif kind == "summary":
        c.strings(step, "points", path)
        c.str_(step, "whereToUse", path)
    else:
        c.fail(f"{path}.kind", f"Tipo de etapa desconhecido. Use: {_options(STEP_KINDS)}.")


def check_next(c: Check, value: object) -> None:
    if not isinstance(value, dict):
        c.fail("data.next", "O botão de continuar precisa de label e href.")
        return
    c.text(value, "label", "data.next")
    href = value.get("href")
    if isinstance(href, str):
        ok = href in NEXT_PATHS
    else:
        params = href.get("params") if isinstance(href, dict) else None
        ok = (
            isinstance(href, dict)
            and href.get("pathname") in NEXT_ROUTES
            and isinstance(params, dict)
            and is_text(params.get("id"))
        )
    if not ok:
        c.fail(
            "data.next.href",
            "O botão de continuar leva a um jogo ou ao dicionário (ex.: /game/algorithm), ou a uma aula, "
            'termo, trilha ou profissão (ex.: {"pathname": "/lesson/[id]", "params": {"id": "variaveis"}}).',
        )


def is_ratio(value: object) -> bool:
    return is_number(value) and 0 < value <= 1


def check_lesson(c: Check, kind: str, data: Obj) -> None:
    c.text(data, "title", "data")
    c.str_(data, "subtitle", "data")
    minutes = data.get("minutes")
    if not (is_number(minutes) and minutes >= 1):
        c.fail("data.minutes", "A duração em minutos precisa ser um número a partir de 1.")
    c.one_of(data, "level", "data", LEVELS)
    c.one_of(data, "kind", "data", (kind,))
    ratio = data.get("passRatio", MISSING)
    if (not is_ratio(ratio)) if kind == "assessment" else (ratio is not MISSING and not is_ratio(ratio)):
        c.fail("data.passRatio", "A nota de corte precisa ser um número maior que 0 e até 1 (ex.: 0.7).")
    c.opt_str(data, "assessmentId", "data")
    steps = c.list_(data, "steps", "data", 1)
    for i, step in enumerate(steps or []):
        check_step(c, step, f"data.steps.{i}")
    if "next" in data:
        check_next(c, data["next"])


def check_algorithm(c: Check, data: Obj) -> None:
    c.str_(data, "concept", "data")
    c.text(data, "conceptId", "data")
    c.str_(data, "story", "data")
    c.one_of(data, "lang", "data", CODE_LANGS)
    c.str_(data, "success", "data")
    blocks = c.list_(data, "blocks", "data", 2)
    if blocks is None:
        return
    for i, block in enumerate(blocks):
        c.text(block, "text", f"data.blocks.{i}")
        c.str_(block, "hint", f"data.blocks.{i}")
        c.opt_one_of(block, "indent", f"data.blocks.{i}", (0, 1))
        c.opt_bool(block, "distractor", f"data.blocks.{i}")
    ids = c.ids(blocks, "data.blocks")
    if ids is None or not c.strings(data, "solution", "data", 1):
        return
    # A solução usa todos os blocos que fazem parte do algoritmo (os distratores ficam de fora).
    real = [block["id"] for block in blocks if block.get("distractor") is not True]
    solution: list[str] = data["solution"]
    if not same_pieces(solution, real):
        c.fail(
            "data.solution", "A solução precisa usar todos os blocos que não são distração, cada um uma vez."
        )
    if "rules" not in data:
        return
    rules = c.list_(data, "rules", "data")
    for i, rule in enumerate(rules or []):
        for side in ("before", "after"):
            if rule.get(side) not in solution:
                c.fail(f"data.rules.{i}.{side}", "A regra precisa citar o id de um bloco da solução.")
        c.str_(rule, "why", f"data.rules.{i}")


def check_bug_hunt(c: Check, data: Obj) -> None:
    c.one_of(data, "lang", "data", CODE_LANGS)
    c.str_(data, "goal", "data")
    c.str_(data, "concept", "data")
    c.text(data, "conceptId", "data")
    c.one_of(data, "kind", "data", BUG_KINDS)
    c.str_(data, "explanation", "data")
    c.opt_bool(data, "aiGenerated", "data")
    c.strings(data, "hints", "data", 1)
    if c.strings(data, "lines", "data", 1):
        bug_line = data.get("bugLine")
        if not (is_int(bug_line) and 0 <= bug_line < len(data["lines"])):
            c.fail("data.bugLine", "A linha do erro precisa existir no código (a primeira linha é a 0).")
    fixes = c.list_(data, "fixes", "data", 2)
    if fixes is None:
        return
    for i, fix in enumerate(fixes):
        c.str_(fix, "line", f"data.fixes.{i}")
        c.str_(fix, "why", f"data.fixes.{i}")
        c.opt_bool(fix, "correct", f"data.fixes.{i}")
    c.ids(fixes, "data.fixes")
    if sum(1 for fix in fixes if fix.get("correct") is True) != 1:
        c.fail("data.fixes", "Marque exatamente uma correção como certa (correct: true).")


def check_complete_code(c: Check, data: Obj) -> None:
    c.str_(data, "concept", "data")
    c.text(data, "conceptId", "data")
    c.str_(data, "story", "data")
    c.one_of(data, "lang", "data", CODE_LANGS)
    c.str_(data, "hint", "data")
    c.str_(data, "success", "data")
    lines_ok = c.strings(data, "lines", "data", 1)
    answers_ok = c.strings(data, "answers", "data", 1)
    bank_ok = c.strings(data, "bank", "data", 1)
    if not lines_ok or not answers_ok:
        return
    answers: list[str] = data["answers"]
    if any(answer == "" for answer in answers):
        c.fail("data.answers", "Nenhuma resposta pode ficar vazia.")
    # Cada lacuna {{n}} aparece uma vez, e há uma resposta para cada uma.
    blanks = [int(number) for line in data["lines"] for number in BLANK.findall(line)]
    if sorted(blanks) != list(range(len(answers))):
        c.fail(
            "data.lines",
            "Cada lacuna ({{0}}, {{1}}, …) aparece uma vez no código, e cada uma precisa de uma resposta.",
        )
    # O banco de peças tem todas as respostas (cada peça é usada uma vez).
    if bank_ok:
        bank = list(data["bank"])
        for answer in answers:
            if answer not in bank:
                c.fail("data.bank", "O banco de peças precisa ter todas as respostas.")
                break
            bank.remove(answer)


def check_memory(c: Check, data: Obj) -> None:
    c.str_(data, "concept", "data")
    c.text(data, "conceptId", "data")
    c.str_(data, "story", "data")
    c.str_(data, "success", "data")
    pairs = c.list_(data, "pairs", "data", 2)
    if pairs is None:
        return
    for i, pair in enumerate(pairs):
        c.text(pair, "term", f"data.pairs.{i}")
        c.text(pair, "meaning", f"data.pairs.{i}")
        c.opt_str(pair, "termId", f"data.pairs.{i}")
    c.ids(pairs, "data.pairs")


def check_lightning(c: Check, data: Obj) -> None:
    c.str_(data, "concept", "data")
    c.str_(data, "story", "data")
    questions = c.list_(data, "questions", "data", 1)
    if questions is None:
        return
    if len(questions) > MAX_LIGHTNING_QUESTIONS:
        c.fail("data.questions", f"A rodada precisa de 1 a {MAX_LIGHTNING_QUESTIONS} perguntas.")
    for i, question in enumerate(questions):
        path = f"data.questions.{i}"
        c.text(question, "prompt", path)
        if "code" in question:
            check_code(c, question["code"], f"{path}.code")
        check_options(c, question, path)
        c.str_(question, "explanation", path)
        c.text(question, "conceptId", path)
    c.ids(questions, "data.questions")


def check_database(c: Check, data: Obj) -> None:
    c.str_(data, "concept", "data")
    c.text(data, "conceptId", "data")
    c.str_(data, "story", "data")
    c.str_(data, "success", "data")
    table = data.get("table")
    row_ids: list[str] | None = None
    if not isinstance(table, dict):
        c.fail("data.table", "A tabela precisa de name, columns e rows.")
    else:
        c.text(table, "name", "data.table")
        columns_ok = c.strings(table, "columns", "data.table", 1)
        rows = c.list_(table, "rows", "data.table", 1)
        if rows is not None:
            for i, row in enumerate(rows):
                cells = row.get("cells")
                # Cada linha tem uma célula (texto) por coluna.
                ok = isinstance(cells, list) and all(isinstance(cell, str) for cell in cells)
                if not ok or (columns_ok and len(cells or []) != len(table["columns"])):
                    c.fail(f"data.table.rows.{i}.cells", "Cada linha precisa de uma célula por coluna.")
            row_ids = c.ids(rows, "data.table.rows")
    queries = c.list_(data, "queries", "data", 1)
    if queries is None:
        return
    for i, query in enumerate(queries):
        path = f"data.queries.{i}"
        c.text(query, "ask", path)
        c.text(query, "sql", path)
        c.str_(query, "hint", path)
        c.str_(query, "explanation", path)
        # As linhas da resposta existem na tabela, sem repetir (a resposta pode ser vazia).
        answer = query.get("rows")
        ok = (
            isinstance(answer, list)
            and all(isinstance(r, str) and (row_ids is None or r in row_ids) for r in answer)
            and len(set(answer)) == len(answer)
        )
        if not ok:
            c.fail(f"{path}.rows", "A resposta precisa listar ids de linhas da tabela, sem repetir.")
    c.ids(queries, "data.queries")


# Maior fileira de lâmpadas do jogo Código Binário (um byte).
MAX_BITS = 8


def check_binary(c: Check, data: Obj) -> None:
    c.str_(data, "concept", "data")
    c.text(data, "conceptId", "data")
    c.str_(data, "story", "data")
    c.str_(data, "success", "data")
    bits = data.get("bits")
    # Maior número + 1 que a fileira forma (None se a fileira estiver errada).
    limit = 2 ** int(bits) if is_int(bits) and 1 <= bits <= MAX_BITS else None
    if limit is None:
        c.fail("data.bits", f"A fileira precisa de 1 a {MAX_BITS} lâmpadas.")
    targets = c.list_(data, "targets", "data", 1)
    if targets is None:
        return
    for i, target in enumerate(targets):
        path = f"data.targets.{i}"
        # O número cabe nas lâmpadas da fase (de 0 até todas acesas).
        value = target.get("value")
        if not (is_int(value) and value >= 0 and (limit is None or value < limit)):
            c.fail(f"{path}.value", "O número precisa caber nas lâmpadas da fase.")
        c.str_(target, "hint", path)
        c.str_(target, "explanation", path)
    c.ids(targets, "data.targets")


def check_trace(c: Check, data: Obj) -> None:
    c.str_(data, "concept", "data")
    c.text(data, "conceptId", "data")
    c.str_(data, "story", "data")
    c.str_(data, "success", "data")
    questions = c.list_(data, "questions", "data", 1)
    if questions is None:
        return
    for i, question in enumerate(questions):
        path = f"data.questions.{i}"
        check_code(c, question.get("code"), f"{path}.code")
        c.text(question, "ask", path)
        check_options(c, question, path)
        c.str_(question, "hint", path)
        c.strings(question, "steps", path)
        c.str_(question, "explanation", path)
    c.ids(questions, "data.questions")


def check_about(c: Check, data: Obj) -> None:
    """A abertura das fases dos jogos de lógica: conceito, história e fecho."""
    c.str_(data, "concept", "data")
    c.text(data, "conceptId", "data")
    c.str_(data, "story", "data")
    c.str_(data, "success", "data")


def is_int_in(value: object, low: int, high: int) -> TypeGuard[float]:
    return is_int(value) and low <= value <= high


def check_items(c: Check, data: Obj, key: str, each: Callable[[Obj, str], None]) -> None:
    """Lista de desafios com id único; cada um passa por `each`."""
    items = c.list_(data, key, "data", 1)
    if items is None:
        return
    for i, item in enumerate(items):
        each(item, f"data.{key}.{i}")
    c.ids(items, f"data.{key}")


GATE_OPS = ("AND", "OR", "XOR", "NOT")
MAX_GATE_INPUTS = 3
MAX_GATE_DEPTH = 3


def gate_expr_ok(expr: object, inputs: list[str], depth: int = 0) -> bool:
    """Expressão de portas: entrada conhecida, ou porta com o número certo de entradas."""
    if isinstance(expr, str):
        return expr in inputs
    if not isinstance(expr, dict) or depth >= MAX_GATE_DEPTH or expr.get("op") not in GATE_OPS:
        return False
    args = expr.get("args")
    arity = 1 if expr["op"] == "NOT" else 2
    return (
        isinstance(args, list)
        and len(args) == arity
        and all(gate_expr_ok(a, inputs, depth + 1) for a in args)
    )


def gate_value(expr: Any, values: dict[str, bool]) -> bool:
    if isinstance(expr, str):
        return values[expr]
    parts = [gate_value(a, values) for a in expr["args"]]
    op = expr["op"]
    if op == "AND":
        return parts[0] and parts[1]
    if op == "OR":
        return parts[0] or parts[1]
    if op == "XOR":
        return parts[0] != parts[1]
    return not parts[0]


def check_gates(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(p: Obj, path: str) -> None:
        raw = p.get("inputs")
        names: list[str] | None = (
            raw
            if isinstance(raw, list)
            and 1 <= len(raw) <= MAX_GATE_INPUTS
            and all(is_text(n) for n in raw)
            and len(set(raw)) == len(raw)
            else None
        )
        if names is None:
            c.fail(
                f"{path}.inputs", f"De 1 a {MAX_GATE_INPUTS} interruptores, cada um com um nome diferente."
            )
        want = p.get("want")
        if not isinstance(want, bool):
            c.fail(f"{path}.want", "Precisa ser true (acender) ou false (deixar apagada).")
        if names is None or not gate_expr_ok(p.get("expr"), names):
            c.fail(
                f"{path}.expr",
                f"Use portas AND, OR, XOR (duas entradas) e NOT (uma), até {MAX_GATE_DEPTH} níveis, "
                "só com os interruptores da lista.",
            )
        elif isinstance(want, bool):
            # Precisa existir um jeito de ligar os interruptores que deixa a saída como pedido.
            combos = (
                {name: bool((n >> i) & 1) for i, name in enumerate(names)} for n in range(2 ** len(names))
            )
            if not any(gate_value(p["expr"], v) == want for v in combos):
                c.fail(f"{path}.want", "Nenhuma combinação de interruptores deixa a saída assim.")
        c.str_(p, "hint", path)
        c.str_(p, "explanation", path)

    check_items(c, data, "puzzles", each)


GUESS_LIMIT = 1000
MAX_GUESS_TRIES = 20


def check_guess(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(r: Obj, path: str) -> None:
        low, high, secret = r.get("min"), r.get("max"), r.get("secret")
        bounds = (
            (int(low), int(high))
            if is_int_in(low, 0, GUESS_LIMIT) and is_int_in(high, 0, GUESS_LIMIT) and low < high
            else None
        )
        if bounds is None:
            c.fail(f"{path}.max", f"De 0 a {GUESS_LIMIT}, com min menor que max.")
        if not (is_int(secret) and (bounds is None or bounds[0] <= secret <= bounds[1])):
            c.fail(f"{path}.secret", "O número escondido precisa estar entre min e max.")
        # O limite de chutes precisa dar para a busca binária (chutar sempre no meio).
        least = math.ceil(math.log2(bounds[1] - bounds[0] + 1)) if bounds else 1
        if not is_int_in(r.get("maxTries"), least, MAX_GUESS_TRIES):
            c.fail(
                f"{path}.maxTries",
                f"De {least} a {MAX_GUESS_TRIES} chutes (a busca binária precisa de {least}).",
            )
        c.str_(r, "explanation", path)

    check_items(c, data, "rounds", each)


MIN_SORT = 3
MAX_SORT = 7


def check_sort(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(r: Obj, path: str) -> None:
        v = r.get("values")
        ok = (
            isinstance(v, list)
            and MIN_SORT <= len(v) <= MAX_SORT
            and all(is_int_in(n, 0, 999) for n in v)
            and len(set(v)) == len(v)
            # Já em ordem não é desafio.
            and any(v[i - 1] > v[i] for i in range(1, len(v)))
        )
        if not ok:
            c.fail(
                f"{path}.values",
                f"De {MIN_SORT} a {MAX_SORT} números de 0 a 999, sem repetir e fora de ordem.",
            )
        c.str_(r, "explanation", path)

    check_items(c, data, "rounds", each)


def check_pattern(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(q: Obj, path: str) -> None:
        seq = q.get("sequence")
        if not (isinstance(seq, list) and len(seq) >= 3 and all(is_text(i) for i in seq)):
            c.fail(f"{path}.sequence", "A sequência precisa de pelo menos 3 itens, nenhum em branco.")
        check_options(c, q, path)
        c.str_(q, "hint", path)
        c.str_(q, "explanation", path)

    check_items(c, data, "questions", each)


DIRS = ("N", "E", "S", "W")
MAX_GRID = 6
MAX_BLOCKS = 12
STEP = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}


def robot_shortest(
    cols: int, rows: int, start: tuple[int, int, str], goal: tuple[int, int], walls: set[tuple[int, int]]
) -> int | None:
    """Menor programa do robô até a chegada (busca em largura), ou None se não há caminho."""
    seen = {start}
    frontier = [start]
    depth = 0
    while frontier:
        if any((x, y) == goal for x, y, _ in frontier):
            return depth
        nxt: list[tuple[int, int, str]] = []
        for x, y, d in frontier:
            i = DIRS.index(d)
            moves = [(x, y, DIRS[(i + 3) % 4]), (x, y, DIRS[(i + 1) % 4])]
            ax, ay = x + STEP[d][0], y + STEP[d][1]
            if 0 <= ax < cols and 0 <= ay < rows and (ax, ay) not in walls:
                moves.append((ax, ay, d))
            for m in moves:
                if m not in seen:
                    seen.add(m)
                    nxt.append(m)
        frontier = nxt
        depth += 1
    return None


def check_robot(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        cols_raw, rows_raw = m.get("cols"), m.get("rows")
        size = (
            (int(cols_raw), int(rows_raw))
            if is_int_in(cols_raw, 2, MAX_GRID) and is_int_in(rows_raw, 2, MAX_GRID)
            else None
        )
        if size is None:
            c.fail(f"{path}.cols", f"O mapa tem de 2 a {MAX_GRID} colunas e linhas.")

        def cell(v: object) -> tuple[int, int] | None:
            if size is None or not isinstance(v, dict):
                return None
            x, y = v.get("x"), v.get("y")
            return (int(x), int(y)) if is_int_in(x, 0, size[0] - 1) and is_int_in(y, 0, size[1] - 1) else None

        start, goal = m.get("start"), cell(m.get("goal"))
        start_cell = cell(start)
        start_dir = start.get("dir") if isinstance(start, dict) else None
        if start_cell is None or start_dir not in DIRS:
            c.fail(f"{path}.start", "A largada precisa de x, y dentro do mapa e dir (N, E, S ou W).")
        if goal is None:
            c.fail(f"{path}.goal", "A chegada precisa de x e y dentro do mapa.")
        walls = m.get("walls")
        wall_cells = [cell(w) for w in walls] if isinstance(walls, list) else [None]
        walls_set = {w for w in wall_cells if w is not None}
        walls_set_ok = None not in wall_cells and start_cell not in walls_set and goal not in walls_set
        if not walls_set_ok:
            c.fail(f"{path}.walls", "Paredes dentro do mapa, fora da largada e da chegada.")
        max_blocks = m.get("maxBlocks")
        blocks_ok = is_int_in(max_blocks, 1, MAX_BLOCKS)
        if not blocks_ok:
            c.fail(f"{path}.maxBlocks", f"De 1 a {MAX_BLOCKS} blocos.")
        if (
            size
            and start_cell
            and isinstance(start_dir, str)
            and start_dir in DIRS
            and goal
            and walls_set_ok
            and blocks_ok
        ):
            if start_cell == goal:
                c.fail(f"{path}.goal", "A chegada precisa ser diferente da largada.")
            else:
                # O programa mais curto até a chegada precisa caber no limite de blocos.
                least = robot_shortest(*size, (*start_cell, start_dir), goal, walls_set)
                if least is None or least > int(max_blocks):  # type: ignore[arg-type]
                    need = (
                        "não há caminho até a chegada" if least is None else f"o menor programa tem {least}"
                    )
                    c.fail(f"{path}.maxBlocks", f"Não dá para chegar com esse limite: {need}.")
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "maps", each)


MIN_DISCS = 2
MAX_DISCS = 6


def check_hanoi(c: Check, data: Obj) -> None:
    check_about(c, data)
    if not is_int_in(data.get("discs"), MIN_DISCS, MAX_DISCS):
        c.fail("data.discs", f"De {MIN_DISCS} a {MAX_DISCS} discos.")


MIN_NODES = 3
MAX_NODES = 8
MAX_COST = 99


def cheapest_path(nodes: list[str], edges: list[Obj], start: str, end: str) -> int | None:
    """Menor custo entre dois pontos (Dijkstra), ou None se não há caminho."""
    dist: dict[str, float] = {n: math.inf for n in nodes}
    dist[start] = 0
    done: set[str] = set()
    while True:
        open_nodes = [n for n in nodes if n not in done and dist[n] < math.inf]
        if not open_nodes:
            return None
        here = min(open_nodes, key=lambda n: dist[n])
        if here == end:
            return int(dist[here])
        done.add(here)
        for e in edges:
            other = e["to"] if e["from"] == here else e["from"] if e["to"] == here else None
            if other is not None:
                dist[other] = min(dist[other], dist[here] + e["cost"])


def check_graph(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        nodes = c.list_(m, "nodes", path, MIN_NODES)
        ids: list[str] | None = None
        if nodes is not None:
            if len(nodes) > MAX_NODES:
                c.fail(f"{path}.nodes", f"No máximo {MAX_NODES} pontos.")
            for i, n in enumerate(nodes):
                c.text(n, "label", f"{path}.nodes.{i}")
                if not (is_int_in(n.get("x"), 0, 100) and is_int_in(n.get("y"), 0, 100)):
                    c.fail(f"{path}.nodes.{i}.x", "x e y vão de 0 a 100.")
            ids = c.ids(nodes, f"{path}.nodes")
        edges = c.list_(m, "edges", path, 1)
        edges_ok = edges is not None
        for i, e in enumerate(edges or []):
            if not (
                ids is not None
                and e.get("from") in ids
                and e.get("to") in ids
                and e.get("from") != e.get("to")
            ):
                edges_ok = c.fail(
                    f"{path}.edges.{i}.to", "A ligação precisa unir dois pontos diferentes do mapa."
                )
            if not is_int_in(e.get("cost"), 1, MAX_COST):
                edges_ok = c.fail(f"{path}.edges.{i}.cost", f"O custo vai de 1 a {MAX_COST}.")
        start, end = m.get("start"), m.get("end")
        if not (ids is not None and start in ids and end in ids and start != end):
            c.fail(f"{path}.end", "Largada e chegada precisam ser pontos diferentes do mapa.")
        elif edges_ok and edges is not None and cheapest_path(ids, edges, start, end) is None:
            # A chegada precisa ser alcançável a partir da largada.
            c.fail(f"{path}.end", "Não há caminho da largada até a chegada.")
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "maps", each)


def strip_accents(text: str) -> str:
    return "".join(ch for ch in unicodedata.normalize("NFD", text) if not unicodedata.combining(ch))


def check_cipher(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        plain = m.get("plain")
        # Precisa ter pelo menos uma letra (depois de tirar acentos), senão não há o que cifrar.
        if not (is_text(plain) and re.search("[A-Z]", strip_accents(plain).upper())):
            c.fail(f"{path}.plain", "A mensagem precisa ter letras.")
        if not is_int_in(m.get("shift"), 1, 25):
            c.fail(f"{path}.shift", "A chave vai de 1 a 25.")
        c.opt_bool(m, "showKey", path)
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "messages", each)


MAX_RGB_VALUES = 6


def check_rgb(c: Check, data: Obj) -> None:
    check_about(c, data)
    v = data.get("values")
    values_ok = (
        isinstance(v, list)
        and 2 <= len(v) <= MAX_RGB_VALUES
        and all(is_int_in(n, 0, 255) for n in v)
        and all(v[i - 1] < v[i] for i in range(1, len(v)))
    )
    if not values_ok:
        c.fail("data.values", f"De 2 a {MAX_RGB_VALUES} intensidades de 0 a 255, em ordem crescente.")

    def each(t: Obj, path: str) -> None:
        c.text(t, "name", path)
        rgb = t.get("rgb")
        # Cada canal tem que ser uma das intensidades da fase, senão a cor não dá para formar.
        ok = (
            isinstance(rgb, list)
            and len(rgb) == 3
            and all(is_int_in(n, 0, 255) and (not values_ok or n in (v or [])) for n in rgb)
        )
        if not ok:
            c.fail(
                f"{path}.rgb", "Três números [vermelho, verde, azul], cada um entre as intensidades da fase."
            )
        c.opt_bool(t, "hexOnly", path)
        c.str_(t, "explanation", path)

    check_items(c, data, "targets", each)


def check_detective(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(k: Obj, path: str) -> None:
        c.text(k, "ask", path)
        log_ok = c.strings(k, "log", path, 2)
        line = k.get("line")
        if not (is_int(line) and line >= 0 and (not log_ok or line < len(k["log"]))):
            c.fail(f"{path}.line", "O número da linha da pista (a primeira é 0).")
        c.str_(k, "hint", path)
        c.str_(k, "explanation", path)

    check_items(c, data, "cases", each)


NET_KINDS = ("laptop", "phone", "printer", "tv", "server", "office", "internet")


def is_ip(value: object) -> TypeGuard[str]:
    """IPv4: quatro números de 0 a 255 separados por ponto."""
    if not isinstance(value, str):
        return False
    parts = value.split(".")
    return len(parts) == 4 and all(re.fullmatch(r"[0-9]{1,3}", p) and int(p) <= 255 for p in parts)


def is_ip_prefix(value: object) -> bool:
    """Começo de IP ("10.0.1.") ou `*` (qualquer outro)."""
    if value == "*":
        return True
    if not isinstance(value, str) or not value.endswith("."):
        return False
    parts = value[:-1].split(".")
    return len(parts) <= 3 and all(re.fullmatch(r"[0-9]{1,3}", p) and int(p) <= 255 for p in parts)


def check_network(c: Check, data: Obj) -> None:
    check_about(c, data)
    targets = c.list_(data, "targets", "data", 2)
    ids = c.ids(targets, "data.targets") if targets is not None else None
    ips: list[str] = []
    for i, t in enumerate(targets or []):
        path = f"data.targets.{i}"
        c.text(t, "name", path)
        c.one_of(t, "kind", path, NET_KINDS)
        # IP é opcional (as saídas do roteador não têm), mas não repete.
        if "ip" not in t:
            continue
        ip = t["ip"]
        if not is_ip(ip) or ip in ips:
            c.fail(f"{path}.ip", "IP no formato 192.168.0.10, sem repetir.")
        else:
            ips.append(ip)
    routes = c.list_(data, "routes", "data")
    for i, r in enumerate(routes or []):
        if not is_ip_prefix(r.get("prefix")):
            c.fail(f"data.routes.{i}.prefix", 'Começo de IP terminado em ponto (ex.: "10.0.1.") ou "*".')
        if ids is None or r.get("to") not in ids:
            c.fail(f"data.routes.{i}.to", "Precisa ser o id de um dos destinos.")
    dns = c.list_(data, "dns", "data")
    names: list[str] = []
    for i, d in enumerate(dns or []):
        name = d.get("name")
        # Nomes em minúsculas, sem repetir.
        if not is_text(name) or name != name.strip().lower() or name in names:
            c.fail(f"data.dns.{i}.name", "Nome em minúsculas, sem repetir.")
        else:
            names.append(name)
        if not is_ip(d.get("ip")):
            c.fail(f"data.dns.{i}.ip", "IP no formato 192.168.0.10.")

    def each(p: Obj, path: str) -> None:
        c.str_(p, "what", path)
        c.str_(p, "hint", path)
        c.str_(p, "explanation", path)
        to = p.get("to")
        if not is_text(to):
            c.fail(f"{path}.to", "Para onde vai o pacote: um IP ou um nome da agenda.")
            return
        if targets is None or ids is None or routes is None or dns is None:
            return
        # Todo pacote precisa ter para onde ir: um aparelho com o IP, ou uma regra do roteador.
        key = to.strip().lower()
        ip = key if is_ip(key) else next((d.get("ip") for d in dns if d.get("name") == key), None)
        reaches = is_ip(ip) and (
            any(t.get("ip") == ip for t in targets)
            or any(
                (r.get("prefix") == "*" or (isinstance(r.get("prefix"), str) and ip.startswith(r["prefix"])))
                and r.get("to") in ids
                for r in routes
            )
        )
        if not reaches:
            c.fail(f"{path}.to", "O pacote não tem para onde ir: nenhum aparelho, regra ou nome combina.")

    check_items(c, data, "packets", each)


UI_BLOCKS = ("header", "nav", "title", "text", "image", "list", "input", "button", "link", "footer")
MIN_UI_BLOCKS = 2
MAX_UI_BLOCKS = 8
MAX_UI_EXTRA = 4


def ui_blocks(value: object, low: int, high: int) -> bool:
    return isinstance(value, list) and low <= len(value) <= high and all(b in UI_BLOCKS for b in value)


def check_ui_builder(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(s: Obj, path: str) -> None:
        c.text(s, "brief", path)
        if not ui_blocks(s.get("target"), MIN_UI_BLOCKS, MAX_UI_BLOCKS):
            c.fail(
                f"{path}.target",
                f"De {MIN_UI_BLOCKS} a {MAX_UI_BLOCKS} peças, entre: {_options(UI_BLOCKS)}.",
            )
        if not ui_blocks(s.get("extra"), 0, MAX_UI_EXTRA):
            c.fail(f"{path}.extra", f"Até {MAX_UI_EXTRA} peças a mais, entre: {_options(UI_BLOCKS)}.")
        c.opt_bool(s, "sketch", path)
        c.str_(s, "hint", path)
        c.str_(s, "explanation", path)

    check_items(c, data, "screens", each)


def check_ai_review(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(k: Obj, path: str) -> None:
        c.text(k, "prompt", path)
        c.text(k, "reply", path)
        if "code" in k:
            c.strings(k, "code", path, 1)
        c.text(k, "ask", path)
        check_options(c, k, path)
        c.str_(k, "hint", path)
        c.str_(k, "explanation", path)

    check_items(c, data, "cases", each)


# ── Jogos 22 a 30 ─────────────────────────────────────────────────────────


def check_password(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(r: Obj, path: str) -> None:
        c.text(r, "ask", path)
        check_options(c, r, path)
        c.str_(r, "hint", path)
        c.str_(r, "explanation", path)

    check_items(c, data, "rounds", each)


PHISHING_CHANNELS = ("email", "sms", "chat")


def check_phishing(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        c.one_of(m, "channel", path, PHISHING_CHANNELS)
        c.text(m, "from", path)
        c.opt_str(m, "subject", path)
        c.text(m, "body", path)
        c.opt_str(m, "link", path)
        if not isinstance(m.get("scam"), bool):
            c.fail(f"{path}.scam", "Precisa ser true (golpe) ou false (seguro).")
        c.strings(m, "clues", path, 1)
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "messages", each)


STACK_MODES = ("pilha", "fila")
MAX_STACK_OPS = 12
STACK_ITEM = re.compile(r"^[A-Za-z0-9]{1,3}$")


def stack_outputs(mode: object, ops: list[str]) -> list[str] | None:
    """O que sai da pilha (ou da fila), em ordem; None se tirar de um recipiente vazio."""
    box: list[str] = []
    out: list[str] = []
    for op in ops:
        if op != "-":
            box.append(op)
            continue
        if not box:
            return None
        out.append(box.pop() if mode == "pilha" else box.pop(0))
    return out


def check_stack(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(p: Obj, path: str) -> None:
        c.one_of(p, "mode", path, STACK_MODES)
        ops = p.get("ops")
        valid = (
            isinstance(ops, list)
            and 2 <= len(ops) <= MAX_STACK_OPS
            and all(isinstance(op, str) and (op == "-" or STACK_ITEM.match(op)) for op in ops)
        )
        # Itens sem repetir (cada um é um botão), e pelo menos duas saídas para ordenar.
        items = [op for op in ops if op != "-"] if valid and isinstance(ops, list) else []
        out = (
            stack_outputs(p.get("mode"), ops)
            if valid and isinstance(ops, list) and len(set(items)) == len(items)
            else None
        )
        if out is None or len(out) < 2:
            c.fail(
                f"{path}.ops",
                'Itens curtos sem repetir e "-" para tirar; nunca tire de vazio, e tire pelo menos 2.',
            )
        c.str_(p, "hint", path)
        c.str_(p, "explanation", path)

    check_items(c, data, "puzzles", each)


FLOW_KINDS = ("start", "action", "decision", "end")
MAX_FLOW_NODES = 12
MAX_FLOW_STEPS = 20


def check_flow(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(chart: Obj, path: str) -> None:
        c.text(chart, "input", path)
        nodes = c.list_(chart, "nodes", path, 2)
        if nodes is not None and len(nodes) > MAX_FLOW_NODES:
            c.fail(f"{path}.nodes", f"No máximo {MAX_FLOW_NODES} blocos.")
        ids = c.ids(nodes, f"{path}.nodes") if nodes is not None else None
        for i, n in enumerate(nodes or []):
            at = f"{path}.nodes.{i}"
            c.one_of(n, "kind", at, FLOW_KINDS)
            c.text(n, "text", at)
            links = (
                ("yes", "no")
                if n.get("kind") == "decision"
                else ("next",)
                if n.get("kind") in ("start", "action")
                else ()
            )
            for key in links:
                if ids is None or n.get(key) not in ids:
                    c.fail(f"{at}.{key}", "Precisa ser o id de outro bloco.")
            if n.get("kind") == "decision" and not isinstance(n.get("answer"), bool):
                c.fail(f"{at}.answer", "A resposta desta decisão no desafio: true (Sim) ou false (Não).")
        c.str_(chart, "hint", path)
        c.str_(chart, "explanation", path)
        if nodes is None or ids is None:
            return
        if chart.get("start") not in ids:
            c.fail(f"{path}.start", "Precisa ser o id do bloco de início.")
            return
        # Seguindo as respostas, o caminho chega a um fim e passa por pelo menos uma decisão.
        by_id = {n["id"]: n for n in nodes}
        at_node = by_id.get(chart.get("start"))
        steps = decisions = 0
        while at_node is not None and at_node.get("kind") != "end" and steps < MAX_FLOW_STEPS:
            steps += 1
            if at_node.get("kind") == "decision":
                decisions += 1
                to = at_node.get("yes") if at_node.get("answer") else at_node.get("no")
            else:
                to = at_node.get("next")
            at_node = by_id.get(to) if isinstance(to, str) else None
        if at_node is None or at_node.get("kind") != "end" or decisions == 0:
            c.fail(
                f"{path}.nodes",
                "Seguindo as respostas, o caminho precisa chegar a um fim, com pelo menos uma decisão.",
            )

    check_items(c, data, "charts", each)


MIN_PIXELS = 3
MAX_PIXELS = 8
BITS = re.compile(r"^[01]+$")


def check_pixels(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(a: Obj, path: str) -> None:
        c.text(a, "name", path)
        rows = a.get("rows")
        width = len(rows[0]) if isinstance(rows, list) and rows and isinstance(rows[0], str) else 0
        ok = (
            isinstance(rows, list)
            and MIN_PIXELS <= len(rows) <= MAX_PIXELS
            and MIN_PIXELS <= width <= MAX_PIXELS
            and all(isinstance(r, str) and BITS.match(r) and len(r) == width for r in rows)
            and any("1" in r for r in rows)
        )
        if not ok:
            c.fail(
                f"{path}.rows",
                f"De {MIN_PIXELS} a {MAX_PIXELS} linhas de 0 e 1, todas do mesmo tamanho, com algum 1.",
            )
        c.str_(a, "hint", path)
        c.str_(a, "explanation", path)

    check_items(c, data, "arts", each)


MAX_FOLDERS = 12
FOLDER_PATH = re.compile(r"^[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*$")


def check_terminal(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(t: Obj, path: str) -> None:
        c.text(t, "ask", path)
        folders = t.get("folders")
        # Cada pasta dentro de outra precisa que a de fora exista.
        ok_folders = (
            isinstance(folders, list)
            and 1 <= len(folders) <= MAX_FOLDERS
            and all(isinstance(f, str) and FOLDER_PATH.match(f) for f in folders)
            and len(set(folders)) == len(folders)
            and all("/" not in f or f.rsplit("/", 1)[0] in folders for f in folders)
        )
        if not ok_folders:
            c.fail(
                f"{path}.folders",
                'Caminhos como "fotos/praia", sem repetir; a pasta de fora precisa existir.',
            )
        files = c.list_(t, "files", path, 1)
        names: list[str] = []
        for i, f in enumerate(files or []):
            at = f"{path}.files.{i}"
            if not (
                f.get("folder") == ""
                or (ok_folders and isinstance(folders, list) and f.get("folder") in folders)
            ):
                c.fail(f"{at}.folder", 'Uma das pastas, ou "" (a pasta inicial).')
            name = f.get("name")
            if not is_text(name) or re.search(r"\s|/", name) or name in names:
                c.fail(f"{at}.name", "Nome de arquivo sem espaço nem barra, sem repetir.")
            else:
                names.append(name)
        if t.get("target") not in names:
            c.fail(f"{path}.target", "Precisa ser o nome de um dos arquivos.")
        c.str_(t, "hint", path)
        c.str_(t, "explanation", path)

    check_items(c, data, "tasks", each)


VALUE_TYPES = ("int", "float", "str", "bool", "list")


def check_types(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(r: Obj, path: str) -> None:
        values = c.list_(r, "values", path, 1)
        texts: list[str] = []
        for i, v in enumerate(values or []):
            at = f"{path}.values.{i}"
            # O valor aparece na tela e é a chave do item: sem repetir.
            text = v.get("text")
            if not is_text(text) or text in texts:
                c.fail(f"{at}.text", "O valor como aparece no código, sem repetir.")
            else:
                texts.append(text)
            c.one_of(v, "type", at, VALUE_TYPES)
        c.str_(r, "hint", path)
        c.str_(r, "explanation", path)

    check_items(c, data, "rounds", each)


MAX_BST_DEPTH = 4


def bst_depth(values: list[int]) -> int:
    """Altura da árvore de busca montada inserindo os valores nessa ordem."""
    nodes: list[list[int]] = []  # [valor, esquerda, direita]
    deepest = 0
    for v in values:
        depth = 1
        if nodes:
            at = 0
            while True:
                depth += 1
                side = 1 if v < nodes[at][0] else 2
                if nodes[at][side] < 0:
                    nodes[at][side] = len(nodes)
                    break
                at = nodes[at][side]
        nodes.append([v, -1, -1])
        deepest = max(deepest, depth)
    return deepest


def check_bst(c: Check, data: Obj) -> None:
    check_about(c, data)

    def nums(value: object, low: int, high: int) -> bool:
        return (
            isinstance(value, list) and low <= len(value) <= high and all(is_int_in(v, 1, 999) for v in value)
        )

    def each(r: Obj, path: str) -> None:
        ok_tree = nums(r.get("tree"), 1, 7)
        ok_insert = nums(r.get("insert"), 1, 3)
        if not ok_tree:
            c.fail(f"{path}.tree", "De 1 a 7 números inteiros de 1 a 999.")
        if not ok_insert:
            c.fail(f"{path}.insert", "De 1 a 3 números inteiros de 1 a 999.")
        if ok_tree and ok_insert:
            values = [int(v) for v in [*r["tree"], *r["insert"]]]
            if len(set(values)) != len(values) or bst_depth(values) > MAX_BST_DEPTH:
                c.fail(
                    f"{path}.insert", f"Números sem repetir, e a árvore com no máximo {MAX_BST_DEPTH} níveis."
                )
        c.str_(r, "hint", path)
        c.str_(r, "explanation", path)

    check_items(c, data, "rounds", each)


def states_shortest(transitions: list[Obj], start: object, goal: object) -> int | None:
    """Menor número de eventos de `start` até `goal` (None: não chega)."""
    seen: dict[object, int] = {start: 0}
    queue = [start]
    while queue:
        at = queue.pop(0)
        if at == goal:
            return seen[at]
        for t in transitions:
            if t.get("from") != at or t.get("to") in seen:
                continue
            seen[t.get("to")] = seen[at] + 1
            queue.append(t.get("to"))
    return None


def check_states(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        c.text(m, "ask", path)
        states = c.list_(m, "states", path, 2)
        for i, s in enumerate(states or []):
            c.text(s, "label", f"{path}.states.{i}")
        ids = c.ids(states, f"{path}.states") if states is not None else None
        transitions = c.list_(m, "transitions", path, 1)
        seen: list[str] = []
        for i, t in enumerate(transitions or []):
            at = f"{path}.transitions.{i}"
            if ids is None or t.get("from") not in ids:
                c.fail(f"{at}.from", "Precisa ser o id de um estado.")
            if ids is None or t.get("to") not in ids:
                c.fail(f"{at}.to", "Precisa ser o id de um estado.")
            # Um evento leva a um lugar só a partir de cada estado.
            key = f"{t.get('from')}|{t.get('event')}"
            if not is_text(t.get("event")) or key in seen:
                c.fail(f"{at}.event", "Nome do evento; o mesmo evento não sai duas vezes do mesmo estado.")
            else:
                seen.append(key)
        if ids is None or m.get("start") not in ids:
            c.fail(f"{path}.start", "Precisa ser o id de um estado.")
        if ids is None or m.get("goal") not in ids or m.get("goal") == m.get("start"):
            c.fail(f"{path}.goal", "Um estado diferente do inicial.")
        elif transitions is not None and states_shortest(transitions, m.get("start"), m.get("goal")) is None:
            c.fail(f"{path}.goal", "Não dá para chegar a este estado com os eventos.")
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "machines", each)


# ── Especial de Natal (as contas ficam em natal_games.py) ──────────────────────────────────

SOLVE_MESSAGE = "Do jeito que está, o desafio não tem solução."


def _is_pos(p: object, cols: int, rows: int) -> bool:
    return isinstance(p, dict) and is_int_in(p.get("x"), 0, cols - 1) and is_int_in(p.get("y"), 0, rows - 1)


def check_treno(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        ok_size = is_int_in(m.get("cols"), 2, ng.SLEIGH_MAX_GRID) and is_int_in(
            m.get("rows"), 1, ng.SLEIGH_MAX_GRID
        )
        if not ok_size:
            c.fail(
                f"{path}.cols",
                f"Mapa de 2 a {ng.SLEIGH_MAX_GRID} colunas e de 1 a {ng.SLEIGH_MAX_GRID} linhas.",
            )
        cols = int(m["cols"]) if ok_size else 0
        rows = int(m["rows"]) if ok_size else 0
        start = m.get("start")
        ok_start = (
            _is_pos(start, cols, rows) and isinstance(start, dict) and start.get("dir") in ng.SLEIGH_DIRS
        )
        if not ok_start:
            c.fail(f"{path}.start", "Casa de largada dentro do mapa, com dir N, L, S ou O.")

        def cells(key: str, minimum: int) -> list[Obj] | None:
            value = m.get(key)
            if (
                not isinstance(value, list)
                or len(value) < minimum
                or not all(_is_pos(p, cols, rows) for p in value)
            ):
                c.fail(f"{path}.{key}", "Lista de casas dentro do mapa ({x, y}).")
                return None
            return value

        chimneys = cells("chimneys", 1)
        trees = cells("trees", 0)
        if chimneys is not None and trees is not None:
            spots = [(p["x"], p["y"]) for p in chimneys + trees]
            starts_on_tree = (
                ok_start
                and isinstance(start, dict)
                and any((p["x"], p["y"]) == (start["x"], start["y"]) for p in trees)
            )
            if len(set(spots)) != len(spots) or starts_on_tree:
                c.fail(f"{path}.trees", "Pinheiros não podem ficar em chaminés, na largada ou repetidos.")
        ok_max = is_int_in(m.get("maxBlocks"), 1, 8)
        if not ok_max:
            c.fail(f"{path}.maxBlocks", "De 1 a 8 blocos.")
        sol = m.get("solution")
        blocks = sol.get("blocks") if isinstance(sol, dict) else None
        ok_sol = (
            isinstance(sol, dict)
            and is_int_in(sol.get("repeat"), 1, ng.SLEIGH_MAX_REPEAT)
            and isinstance(blocks, list)
            and len(blocks) >= 1
            and all(
                isinstance(b, dict)
                and b.get("cmd") in ng.SLEIGH_CMDS
                and is_int_in(b.get("times"), 1, ng.SLEIGH_MAX_TIMES)
                for b in blocks
            )
        )
        if not ok_sol:
            c.fail(f"{path}.solution", "Solução: {blocks: [{cmd, times}], repeat}.")
        elif (
            ok_size
            and ok_start
            and ok_max
            and chimneys is not None
            and trees is not None
            and isinstance(sol, dict)
            and isinstance(start, dict)
            and isinstance(blocks, list)
            and (
                len(blocks) > int(m["maxBlocks"]) or not ng.sleigh_ok(cols, rows, start, chimneys, trees, sol)
            )
        ):
            c.fail(f"{path}.solution", "A solução precisa caber nos blocos e entregar em todas as chaminés.")
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "maps", each)


def check_fabrica(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        c.text(m, "ask", path)
        examples = c.list_(m, "examples", path, 2)
        ok_examples = (
            examples is not None
            and len(examples) <= 4
            and all(
                is_int_in(e.get("input"), 0, 99) and is_int_in(e.get("output"), -999, 999) for e in examples
            )
            and len({e.get("input") for e in examples}) == len(examples)
        )
        if examples is not None and not ok_examples:
            c.fail(f"{path}.examples", "De 2 a 4 exemplos com entradas diferentes de 0 a 99.")
        palette = m.get("palette")
        ok_palette = (
            isinstance(palette, list)
            and 2 <= len(palette) <= 6
            and all(ng.is_op(op) for op in palette)
            and len(set(palette)) == len(palette)
        )
        if not ok_palette:
            c.fail(f"{path}.palette", 'De 2 a 6 peças diferentes, como "+2", "-1", "x3", "/2".')
        if not is_int_in(m.get("slots"), 1, ng.FACTORY_MAX_SLOTS):
            c.fail(f"{path}.slots", f"De 1 a {ng.FACTORY_MAX_SLOTS} peças.")
        elif (
            ok_examples
            and ok_palette
            and examples is not None
            and isinstance(palette, list)
            and ng.find_ops(palette, int(m["slots"]), examples) is None
        ):
            c.fail(f"{path}.examples", "Nenhuma montagem com essas peças dá essas saídas.")
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "machines", each)


def check_pisca(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(p: Obj, path: str) -> None:
        ok_steps = is_int_in(p.get("steps"), ng.BLINK_MIN_STEPS, ng.BLINK_MAX_STEPS)
        if not ok_steps:
            c.fail(f"{path}.steps", f"De {ng.BLINK_MIN_STEPS} a {ng.BLINK_MAX_STEPS} passos.")
        steps = int(p["steps"]) if ok_steps else ng.BLINK_MAX_STEPS
        choices = p.get("choices")
        ok_choices = (
            isinstance(choices, list)
            and 2 <= len(choices) <= 6
            and all(ng.valid_rule(r) for r in choices)
            and len({ng.blink_pattern(r, steps) for r in choices}) == len(choices)
        )
        if not ok_choices:
            c.fail(f"{path}.choices", "De 2 a 6 regras {every, offset} que piscam diferente.")
        bulbs = c.list_(p, "bulbs", path, 1)
        if bulbs is not None and len(bulbs) > 5:
            c.fail(f"{path}.bulbs", "No máximo 5 lâmpadas.")
        for i, b in enumerate(bulbs or []):
            at = f"{path}.bulbs.{i}"
            c.one_of(b, "color", at, ng.BULB_COLORS)
            rule = b.get("rule")
            if not ng.valid_rule(rule):
                c.fail(f"{at}.rule", "Regra {every, offset}.")
            elif (
                ok_choices
                and isinstance(choices, list)
                and isinstance(rule, dict)
                and ng.blink_pattern(rule, steps) not in {ng.blink_pattern(r, steps) for r in choices}
            ):
                c.fail(f"{at}.rule", "A regra da lâmpada precisa piscar como uma das opções.")
        if bulbs is not None:
            c.ids(bulbs, f"{path}.bulbs")
        c.str_(p, "hint", path)
        c.str_(p, "explanation", path)

    check_items(c, data, "puzzles", each)


def _check_lista_table(c: Check, table: object) -> Obj | None:
    if not isinstance(table, dict):
        c.fail("data.table", "A tabela precisa de name, columns e rows.")
        return None
    ok = c.text(table, "name", "data.table")
    columns = c.list_(table, "columns", "data.table", 2)
    for i, col in enumerate(columns or []):
        c.text(col, "label", f"data.table.columns.{i}")
        c.one_of(col, "kind", f"data.table.columns.{i}", ("text", "number"))
    col_ids = c.ids(columns, "data.table.columns") if columns is not None else None
    if columns is not None and len(columns) > 5:
        c.fail("data.table.columns", "No máximo 5 colunas.")
    rows = c.list_(table, "rows", "data.table", 2)
    if rows is not None and len(rows) > 10:
        c.fail("data.table.rows", "No máximo 10 linhas.")
    ok_rows = rows is not None
    for i, r in enumerate(rows or []):
        cells = r.get("cells")
        good = (
            isinstance(cells, dict)
            and col_ids is not None
            and columns is not None
            and len(cells) == len(col_ids)
            and all(
                (
                    is_int(cells.get(col["id"]))
                    if col.get("kind") == "number"
                    else is_text(cells.get(col["id"]))
                )
                for col in columns
            )
        )
        if not good:
            ok_rows = False
            c.fail(
                f"data.table.rows.{i}.cells", "Uma célula por coluna: número nas de número, texto nas outras."
            )
    row_ids = c.ids(rows, "data.table.rows") if rows is not None else None
    fits = columns is not None and rows is not None and len(columns) <= 5 and len(rows) <= 10
    return table if ok and col_ids and ok_rows and row_ids and fits else None


def check_lista(c: Check, data: Obj) -> None:
    check_about(c, data)
    table = _check_lista_table(c, data.get("table"))

    def each(q: Obj, path: str) -> None:
        c.text(q, "ask", path)
        ok_max = is_int_in(q.get("maxConds"), 1, 2)
        if not ok_max:
            c.fail(f"{path}.maxConds", "1 ou 2 condições.")
        target = q.get("target")
        ids = [r["id"] for r in table["rows"]] if table is not None else []
        ok_target = (
            isinstance(target, list)
            and len(target) >= 1
            and len(set(map(str, target))) == len(target)
            and (table is None or (all(t in ids for t in target) and len(target) < len(ids)))
        )
        if not ok_target:
            c.fail(f"{path}.target", "Ids de linhas da tabela, sem repetir e sem pegar todas.")
        elif (
            table is not None
            and ok_max
            and isinstance(target, list)
            and not ng.find_filter(table["columns"], table["rows"], target, int(q["maxConds"]))
        ):
            c.fail(f"{path}.target", "Nenhum filtro com essas condições devolve exatamente essas linhas.")
        c.str_(q, "hint", path)
        c.str_(q, "explanation", path)

    check_items(c, data, "queries", each)


def check_rota(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        nodes = c.list_(m, "nodes", path, ng.ROUTE_MIN_NODES)
        if nodes is not None and len(nodes) > ng.ROUTE_MAX_NODES:
            c.fail(f"{path}.nodes", f"No máximo {ng.ROUTE_MAX_NODES} pontos.")
        for i, node in enumerate(nodes or []):
            at = f"{path}.nodes.{i}"
            c.text(node, "label", at)
            if not is_int_in(node.get("x"), 0, 100):
                c.fail(f"{at}.x", "De 0 a 100.")
            if not is_int_in(node.get("y"), 0, 100):
                c.fail(f"{at}.y", "De 0 a 100.")
        ids = c.ids(nodes, f"{path}.nodes") if nodes is not None else None
        edges = c.list_(m, "edges", path, 2)
        pairs: list[str] = []
        for i, e in enumerate(edges or []):
            at = f"{path}.edges.{i}"
            a, b = e.get("a"), e.get("b")
            pair = "|".join(sorted([str(a), str(b)]))
            if ids is None or a not in ids or b not in ids or a == b or pair in pairs:
                c.fail(f"{at}.b", "Estrada entre dois pontos diferentes, sem repetir.")
            else:
                pairs.append(pair)
            if not is_int_in(e.get("km"), 1, 99):
                c.fail(f"{at}.km", "De 1 a 99 km.")
        small = nodes is not None and len(nodes) <= ng.ROUTE_MAX_NODES
        if small and ids is not None and edges is not None and ng.best_tour(ids, edges) is None:
            c.fail(f"{path}.edges", "Não há volta que passe por todas as casas e volte ao começo.")
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "maps", each)


def check_meias(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(p: Obj, path: str) -> None:
        if c.strings(p, "lines", path, 1):
            lines: list[str] = p["lines"]
            ran = ng.run_stockings(lines)
            ok = (
                len(lines) <= 8
                and ran is not None
                and ng.STOCKING_MIN_VARS <= len(ran[1]) <= ng.STOCKING_MAX_VARS
                and all(-99 <= v <= 99 for snap in ran[0] for v in snap.values())
                and all(0 <= v <= ng.STOCKING_MAX_CANDIES for v in ran[0][-1].values())
            )
            if not ok:
                c.fail(
                    f"{path}.lines",
                    "Até 8 linhas de Python simples, com 2 a 4 meias e de 0 a "
                    f"{ng.STOCKING_MAX_CANDIES} doces no fim.",
                )
        c.str_(p, "hint", path)
        c.str_(p, "explanation", path)

    check_items(c, data, "programs", each)


def check_esteira(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(b: Obj, path: str) -> None:
        chutes = c.list_(b, "chutes", path, 2)
        if chutes is not None and len(chutes) > 4:
            c.fail(f"{path}.chutes", "No máximo 4 saídas.")
        for i, ch in enumerate(chutes or []):
            c.text(ch, "label", f"{path}.chutes.{i}")
        chute_ids = c.ids(chutes, f"{path}.chutes") if chutes is not None else None
        rules = c.list_(b, "rules", path, 2)
        if rules is not None and len(rules) > 4:
            c.fail(f"{path}.rules", "No máximo 4 regras.")
        for i, r in enumerate(rules or []):
            at = f"{path}.rules.{i}"
            last = rules is not None and i == len(rules) - 1
            if (r.get("when", MISSING) is not None) if last else not ng.belt_cond_ok(r.get("when")):
                c.fail(f"{at}.when", "A última regra é o senão (when: null); as outras têm condição.")
            if chute_ids is None or r.get("to") not in chute_ids:
                c.fail(f"{at}.to", "Precisa ser o id de uma saída.")
        gifts = c.list_(b, "gifts", path, 2)
        if gifts is not None and len(gifts) > 6:
            c.fail(f"{path}.gifts", "No máximo 6 presentes.")
        for i, g in enumerate(gifts or []):
            at = f"{path}.gifts.{i}"
            c.one_of(g, "color", at, ng.GIFT_COLORS)
            c.one_of(g, "size", at, ng.GIFT_SIZES)
            if not is_int_in(g.get("weight"), 1, ng.BELT_MAX_WEIGHT):
                c.fail(f"{at}.weight", f"De 1 a {ng.BELT_MAX_WEIGHT} kg.")
            if not isinstance(g.get("fragile"), bool):
                c.fail(f"{at}.fragile", "Precisa ser true ou false.")
        if gifts is not None:
            c.ids(gifts, f"{path}.gifts")
        c.str_(b, "hint", path)
        c.str_(b, "explanation", path)

    check_items(c, data, "belts", each)


def check_prateleira(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(p: Obj, path: str) -> None:
        box = p.get("box")
        ok_box = (
            isinstance(box, list)
            and 2 <= len(box) <= 8
            and all(t in ng.TOYS for t in box)
            and len(set(box)) == len(box)
        )
        if not ok_box:
            c.fail(f"{path}.box", f"De 2 a 8 brinquedos diferentes entre: {_options(ng.TOYS)}.")
        if c.strings(p, "lines", path, 1):
            lines: list[str] = p["lines"]
            states = ng.run_shelf(lines)
            ok = (
                len(lines) <= 6
                and states is not None
                and all(t in ng.TOYS for s in states for t in s)
                and len(states[-1]) >= 1
                and all(len(s) <= ng.SHELF_MAX for s in states)
            )
            if not ok:
                c.fail(
                    f"{path}.lines", "Até 6 linhas de Python com uma lista de brinquedos que não fica vazia."
                )
            elif (
                ok_box
                and isinstance(box, list)
                and states is not None
                and not all(t in box for t in states[-1])
            ):
                c.fail(f"{path}.box", "A caixa precisa ter todos os brinquedos da lista final.")
        c.str_(p, "hint", path)
        c.str_(p, "explanation", path)

    check_items(c, data, "programs", each)


def check_biscoitos(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(m: Obj, path: str) -> None:
        suspects = c.list_(m, "suspects", path, 3)
        if suspects is not None and len(suspects) > 4:
            c.fail(f"{path}.suspects", "No máximo 4 suspeitos.")
        for i, s in enumerate(suspects or []):
            c.text(s, "name", f"{path}.suspects.{i}")
            c.one_of(s, "kind", f"{path}.suspects.{i}", ng.SUSPECT_KINDS)
        ids = c.ids(suspects, f"{path}.suspects") if suspects is not None else None
        statements = c.list_(m, "statements", path, 2)
        ok_statements = statements is not None and len(statements) <= 4
        if statements is not None and len(statements) > 4:
            c.fail(f"{path}.statements", "No máximo 4 frases.")
        for i, st in enumerate(statements or []):
            at = f"{path}.statements.{i}"
            if ids is None or st.get("by") not in ids:
                ok_statements = False
                c.fail(f"{at}.by", "Precisa ser o id de um suspeito.")
            if not ng.claim_ok(st.get("claim"), ids or []):
                ok_statements = False
                c.fail(
                    f"{at}.claim", "Frase: {is}, {not}, {and: [a, b]} ou {or: [a, b]} com ids de suspeitos."
                )
        if statements is not None and len({str(st.get("by")) for st in statements}) != len(statements):
            c.fail(f"{path}.statements", "Uma frase por suspeito.")
        if not is_int_in(m.get("liars"), 0, len(statements or [])):
            c.fail(f"{path}.liars", "De 0 até o número de frases.")
        elif (
            ids is not None
            and ok_statements
            and statements is not None
            and len(ng.culprits(ids, statements, int(m["liars"]))) != 1
        ):
            c.fail(f"{path}.liars", "Com essas frases e mentiras, o mistério precisa ter um só culpado.")
        c.str_(m, "hint", path)
        c.str_(m, "explanation", path)

    check_items(c, data, "mysteries", each)


def check_golpe(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(k: Obj, path: str) -> None:
        c.one_of(k, "channel", path, ng.LINK_CHANNELS)
        c.text(k, "from", path)
        c.text(k, "message", path)
        url = k.get("url")
        if not isinstance(url, str) or len(url) > 120 or ng.link_domain(url) is None:
            c.fail(f"{path}.url", f"Link http(s) terminado num destes finais: {_options(ng.SUFFIXES)}.")
        official = k.get("official")
        if not isinstance(official, str) or ng.link_domain(f"https://{official}") != official:
            c.fail(f"{path}.official", 'Só o domínio oficial, como "loja.com.br".')
        c.str_(k, "hint", path)
        c.str_(k, "explanation", path)

    check_items(c, data, "cases", each)


def check_sueter(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(s: Obj, path: str) -> None:
        c.text(s, "name", path)
        palette = s.get("palette")
        ok_palette = (
            isinstance(palette, list)
            and 2 <= len(palette) <= 5
            and all(y in ng.YARNS for y in palette)
            and len(set(palette)) == len(palette)
        )
        if not ok_palette:
            c.fail(f"{path}.palette", f"De 2 a 5 cores diferentes entre: {_options(ng.YARNS)}.")
        if c.strings(s, "rows", path, ng.SWEATER_MIN):
            decoded = [ng.decode_row(r) for r in s["rows"]]
            width = len(decoded[0] or [])
            ok = (
                len(decoded) <= ng.SWEATER_MAX
                and ng.SWEATER_MIN <= width <= ng.SWEATER_MAX
                and all(
                    r is not None
                    and len(r) == width
                    and (not ok_palette or not isinstance(palette, list) or all(y in palette for y in r))
                    for r in decoded
                )
            )
            if not ok:
                c.fail(
                    f"{path}.rows",
                    'Linhas como "3B 2V 3B", todas da mesma largura (3 a 10), com as cores da paleta.',
                )
        c.str_(s, "hint", path)
        c.str_(s, "explanation", path)

    check_items(c, data, "sweaters", each)


def check_saco(c: Check, data: Obj) -> None:
    check_about(c, data)

    def each(s: Obj, path: str) -> None:
        gifts = c.list_(s, "gifts", path, ng.SACK_MIN_GIFTS)
        if gifts is not None and len(gifts) > ng.SACK_MAX_GIFTS:
            c.fail(f"{path}.gifts", f"No máximo {ng.SACK_MAX_GIFTS} presentes.")
        ok_gifts = gifts is not None and len(gifts) <= ng.SACK_MAX_GIFTS
        for i, g in enumerate(gifts or []):
            at = f"{path}.gifts.{i}"
            c.text(g, "name", at)
            c.one_of(g, "icon", at, ng.GIFT_ICONS)
            if not is_int_in(g.get("weight"), 1, ng.SACK_MAX_GIFT_WEIGHT):
                ok_gifts = c.fail(f"{at}.weight", f"De 1 a {ng.SACK_MAX_GIFT_WEIGHT} kg.")
            if not is_int_in(g.get("joy"), 1, ng.SACK_MAX_JOY):
                ok_gifts = c.fail(f"{at}.joy", f"De 1 a {ng.SACK_MAX_JOY}.")
        if gifts is not None:
            c.ids(gifts, f"{path}.gifts")
        if not is_int_in(s.get("capacity"), 1, ng.SACK_MAX_CAPACITY):
            c.fail(f"{path}.capacity", f"De 1 a {ng.SACK_MAX_CAPACITY} kg.")
        elif ok_gifts and gifts is not None:
            weights = [int(g["weight"]) for g in gifts]
            cap = int(s["capacity"])
            # Pelo menos um cabe, e nem todos cabem juntos (senão não há escolha a fazer).
            if min(weights) > cap or sum(weights) <= cap:
                c.fail(f"{path}.capacity", "Pelo menos um presente precisa caber, e todos juntos não.")
        c.str_(s, "hint", path)
        c.str_(s, "explanation", path)

    check_items(c, data, "sacks", each)


def _subset(c: Check, o: Obj, key: str, path: str, allowed: tuple[str, ...]) -> list[str] | None:
    """Lista de valores conhecidos, sem repetir, com pelo menos um."""
    v = o.get(key)
    ok = isinstance(v, list) and len(v) >= 1 and all(x in allowed for x in v) and len(set(v)) == len(v)
    if not ok:
        c.fail(f"{path}.{key}", f"Lista sem repetir, com valores de: {_options(allowed)}.")
        return None
    return list(v)  # type: ignore[arg-type]


def _check_lines(c: Check, o: Obj, key: str, path: str) -> None:
    """Falas de uma cena (podem faltar: a cena é pulada)."""
    lines = c.list_(o, key, path)
    if lines is None:
        return
    if len(lines) > ng.SCENE_MAX_LINES:
        c.fail(f"{path}.{key}", f"No máximo {ng.SCENE_MAX_LINES} falas.")
    for i, line in enumerate(lines):
        c.one_of(line, "who", f"{path}.{key}.{i}", ng.BATTLE_SPEAKERS)
        c.text(line, "text", f"{path}.{key}.{i}")


def check_batalha(c: Check, data: Obj) -> None:
    check_about(c, data)
    if not is_int_in(data.get("energy"), ng.BATTLE_MIN_ENERGY, ng.BATTLE_MAX_ENERGY):
        c.fail("data.energy", f"De {ng.BATTLE_MIN_ENERGY} a {ng.BATTLE_MAX_ENERGY}.")
    skills = _subset(c, data, "skills", "data", ng.BATTLE_SKILLS)
    if skills is not None and "raio" not in skills:
        c.fail("data.skills", "O Raio de Dados (raio) precisa estar sempre liberado.")

    def each(b: Obj, path: str) -> None:
        c.one_of(b, "place", path, ng.BATTLE_PLACES)
        value = b.get("enemies")
        enemies: list[Any] = value if isinstance(value, list) else []
        ok = (
            isinstance(value, list)
            and 1 <= len(enemies) <= ng.BATTLE_MAX_START_ENEMIES
            and all(e in ng.BATTLE_ENEMIES for e in enemies)
            and enemies.count("glitch") <= 1
        )
        if not ok:
            most = ng.BATTLE_MAX_START_ENEMIES
            c.fail(f"{path}.enemies", f"De 1 a {most} inimigos, com no máximo um chefe.")
        elif skills is not None and any(ng.BATTLE_NEEDS.get(e, "raio") not in skills for e in enemies):
            c.fail(f"{path}.enemies", "Falta liberar a habilidade que vence um destes inimigos.")
        _check_lines(c, b, "intro", path)
        _check_lines(c, b, "outro", path)
        c.str_(b, "hint", path)
        c.str_(b, "explanation", path)

    check_items(c, data, "battles", each)


def _cell_list(v: object) -> bool:
    return isinstance(v, list) and all(
        isinstance(x, list) and len(x) == 2 and all(is_int(n) for n in x) for x in v
    )


def check_defesa(c: Check, data: Obj) -> None:
    check_about(c, data)
    m = data.get("map")
    if not isinstance(m, dict) or not _cell_list(m.get("path")) or not _cell_list(m.get("slots")):
        c.fail("data.map", "Precisa de path e slots: listas de casas [coluna, linha].")
    else:
        problem = ng.defense_map_problem(m["path"], m["slots"])
        if problem == "path":
            c.fail("data.map.path", "A trilha anda uma casa por vez, sem repetir, no mapa de 7 por 6.")
        elif problem == "slots":
            c.fail("data.map.slots", "Vagas diferentes, fora da trilha e encostadas nela.")
    if not is_int_in(data.get("cookies"), ng.DEFENSE_TOWER_COST, ng.DEFENSE_MAX_COOKIES):
        c.fail("data.cookies", f"De {ng.DEFENSE_TOWER_COST} a {ng.DEFENSE_MAX_COOKIES}.")
    if not is_int_in(data.get("lives"), 1, ng.DEFENSE_MAX_LIVES):
        c.fail("data.lives", f"De 1 a {ng.DEFENSE_MAX_LIVES}.")
    ammo = _subset(c, data, "ammo", "data", ng.DEFENSE_AMMO)
    _subset(c, data, "conds", "data", ng.DEFENSE_CONDS)
    _subset(c, data, "priorities", "data", ng.DEFENSE_PRIORITIES)
    waves = data.get("waves")
    max_foes = ng.DEFENSE_MAX_WAVE_FOES
    if not (
        isinstance(waves, list)
        and 1 <= len(waves) <= ng.DEFENSE_MAX_WAVES
        and all(isinstance(w, list) and 1 <= len(w) <= max_foes for w in waves)
        and all(f in ng.DEFENSE_FOES for w in waves for f in w)
    ):
        c.fail("data.waves", f"De 1 a {ng.DEFENSE_MAX_WAVES} ondas, cada uma com 1 a {max_foes} robôs.")
    else:
        bosses = [w.count("colosso") for w in waves]
        armored = any(f in ng.DEFENSE_ARMORED for w in waves for f in w)
        if any(bosses[:-1]) or bosses[-1] > 1:
            c.fail("data.waves", "O Colosso só aparece na última onda, uma vez.")
        elif ammo is not None and armored and "chocolate" not in ammo:
            c.fail("data.ammo", "Com blindados, libere o chocolate quente.")
    _check_lines(c, data, "intro", "data")
    _check_lines(c, data, "outro", "data")
    c.str_(data, "hint", "data")
    c.str_(data, "explanation", "data")


GAME_CHECKS: dict[str, Callable[[Check, Obj], None]] = {
    "algorithm": check_algorithm,
    "bug-hunt": check_bug_hunt,
    "complete-code": check_complete_code,
    "memory": check_memory,
    LIGHTNING_GAME_ID: check_lightning,
    "database": check_database,
    "binary": check_binary,
    "trace": check_trace,
    "gates": check_gates,
    "guess": check_guess,
    "sort": check_sort,
    "pattern": check_pattern,
    "robot": check_robot,
    "hanoi": check_hanoi,
    "graph": check_graph,
    "cipher": check_cipher,
    "rgb": check_rgb,
    "detective": check_detective,
    "network": check_network,
    "ui-builder": check_ui_builder,
    "ai-review": check_ai_review,
    "password": check_password,
    "phishing": check_phishing,
    "stack": check_stack,
    "flow": check_flow,
    "pixels": check_pixels,
    "terminal": check_terminal,
    "types": check_types,
    "bst": check_bst,
    "states": check_states,
    "natal-treno": check_treno,
    "natal-fabrica": check_fabrica,
    "natal-pisca": check_pisca,
    "natal-lista": check_lista,
    "natal-rota": check_rota,
    "natal-meias": check_meias,
    "natal-esteira": check_esteira,
    "natal-prateleira": check_prateleira,
    "natal-biscoitos": check_biscoitos,
    "natal-golpe": check_golpe,
    "natal-sueter": check_sueter,
    "natal-saco": check_saco,
    "natal-batalha": check_batalha,
    "natal-defesa": check_defesa,
}


def split_level_ref(ref: str) -> tuple[str, str] | None:
    """`jogo:fase` → as duas partes (ou None se o jogo não tem fases jogáveis)."""
    game, separator, level = ref.partition(":")
    return (game, level) if separator and level and game in PLAYABLE_GAMES else None


def check_game_level(c: Check, ref: str, data: Obj) -> None:
    parts = split_level_ref(ref)
    if parts is None:
        c.fail("ref", f"Fase precisa ser 'jogo:fase', com o jogo entre: {_options(PLAYABLE_GAMES)}.")
    else:
        check_id(c, data, parts[1])
    c.text(data, "title", "data")
    xp = data.get("xp")
    if not (is_int(xp) and 1 <= xp <= MAX_LEVEL_XP):
        c.fail("data.xp", f"O XP da fase precisa ser um número inteiro de 1 a {MAX_LEVEL_XP}.")
    if parts is not None:
        GAME_CHECKS[parts[0]](c, data)


def check_term(c: Check, data: Obj) -> None:
    c.text(data, "name", "data")
    c.one_of(data, "category", "data", TERM_CATEGORIES)
    c.text(data, "simple", "data")
    c.str_(data, "technical", "data")
    c.str_(data, "example", "data")
    c.strings(data, "professions", "data")
    c.strings(data, "related", "data")
    c.opt_str(data, "pronunciation", "data")
    translations = data.get("translations")
    if not isinstance(translations, dict):
        c.fail(
            "data.translations",
            'Faltam as traduções: {"en": "", "es": "", "fr": "", "zh": {"hanzi": "", "pinyin": ""}}.',
        )
        return
    c.str_(translations, "en", "data.translations")
    c.str_(translations, "es", "data.translations")
    c.str_(translations, "fr", "data.translations")
    chinese = translations.get("zh")
    if not isinstance(chinese, dict):
        c.fail("data.translations.zh", 'O chinês precisa de {"hanzi": "", "pinyin": ""}.')
        return
    c.str_(chinese, "hanzi", "data.translations.zh")
    c.str_(chinese, "pinyin", "data.translations.zh")


def check_profession(c: Check, data: Obj) -> None:
    c.text(data, "name", "data")
    c.one_of(data, "area", "data", AREAS)
    c.str_(data, "oneLiner", "data")
    if "detail" not in data:
        return
    detail = data["detail"]
    if not isinstance(detail, dict):
        c.fail("data.detail", "O perfil completo precisa ser um objeto (ou ficar de fora).")
        return
    c.str_(detail, "description", "data.detail")
    for key in (
        "responsibilities",
        "tools",
        "technologies",
        "skills",
        "prerequisites",
        "projects",
        "competences",
    ):
        c.strings(detail, key, "data.detail")
    modules = c.list_(detail, "modules", "data.detail")
    for i, module in enumerate(modules or []):
        c.one_of(module, "level", f"data.detail.modules.{i}", LEVELS)
        c.text(module, "title", f"data.detail.modules.{i}")
        c.one_of(module, "kind", f"data.detail.modules.{i}", MODULE_KINDS)


def check_quick_challenge(c: Check, data: Obj) -> None:
    c.text(data, "question", "data")
    check_options(c, data, "data")
    c.str_(data, "explanation", "data")
    c.text(data, "conceptId", "data")


def content_problems(kind: str, ref: str, data: object) -> dict[str, str]:
    """
    Problemas no formato de um item: caminho do campo → mensagem para o painel.
    Vazio = o app consegue mostrar.
    """
    if not isinstance(data, dict):
        return {"data": "Os dados precisam ser um objeto JSON: { ... }."}
    c = Check()
    if kind in ("lesson", "assessment"):
        check_id(c, data, ref)
        check_lesson(c, kind, data)
    elif kind == "game_level":
        check_game_level(c, ref, data)
    elif kind == "term":
        check_id(c, data, ref)
        check_term(c, data)
    elif kind == "profession":
        check_id(c, data, ref)
        check_profession(c, data)
    elif kind == "quick_challenge":
        check_id(c, data, ref)
        check_quick_challenge(c, data)
    else:
        return {"kind": "Tipo de conteúdo desconhecido."}
    return c.errors
