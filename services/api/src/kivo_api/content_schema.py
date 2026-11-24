"""
O formato que cada item do catálogo precisa ter para o app conseguir mostrar.

Porte de apps/mobile/src/content/schema.ts, função por função: o app confere o item antes
de usar (e ignora o que estiver fora do formato); a API confere ao salvar, para o painel
avisar quem está editando. Os dois lados passam pelos mesmos casos de teste
(tests/content_cases.json). Mudou uma regra aqui? Mude lá também.

As regras garantem o formato (o app nunca quebra); se o texto está bom, quem diz é a revisão.
"""

import re
from collections.abc import Callable
from typing import Any, TypeGuard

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


GAME_CHECKS: dict[str, Callable[[Check, Obj], None]] = {
    "algorithm": check_algorithm,
    "bug-hunt": check_bug_hunt,
    "complete-code": check_complete_code,
    "memory": check_memory,
    LIGHTNING_GAME_ID: check_lightning,
    "database": check_database,
    "binary": check_binary,
    "trace": check_trace,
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
