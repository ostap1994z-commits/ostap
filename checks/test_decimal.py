"""Сверка калькулятора с независимой реализацией decimal.Decimal. Нужен Node.js."""
import json
import random
import subprocess
from decimal import Decimal, ROUND_HALF_UP, localcontext
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OPERATIONS = {
    "sum": lambda a, b: a + b,
    "difference": lambda a, b: a - b,
    "product": lambda a, b: a * b,
    "quotient": lambda a, b: a / b,
}


def expectations():
    rng = random.Random(2027)
    pairs = [("0.1", "0.2"), ("9007199254740993", "1"), ("-1", "8"),
             ("1e-14", "2e-6"), ("0", "12"), ("1.005", "1"), ("-1.005", "1")]
    for _ in range(45):
        a = str(Decimal(rng.randint(-10**19, 10**19)).scaleb(-rng.randint(0, 12)))
        b = str(Decimal(rng.choice([1,-1])*rng.randint(1,10**12)).scaleb(-rng.randint(0,8)))
        pairs.append((a,b))
    vectors=[]
    with localcontext() as ctx:
        ctx.prec=120
        for a,b in pairs:
            for op, fn in OPERATIONS.items():
                for places in ((2,6,12) if op=="quotient" else (12,)):
                    result=fn(Decimal(a),Decimal(b))
                    exact=result
                    if op=="quotient":
                        result=result.quantize(Decimal(1).scaleb(-places),rounding=ROUND_HALF_UP)
                    vectors.append((a,b,op,places,result,exact!=result))
    return vectors


if __name__=="__main__":
    vectors=expectations()
    implementation=(ROOT/"04-calculator/decimal.js").read_text(encoding="utf-8")
    runner=implementation+'\nconst input=JSON.parse(require("fs").readFileSync(0,"utf8")); process.stdout.write(JSON.stringify(input.map(v=>evaluateDecimal(...v))));'
    process=subprocess.run(["node","-e",runner],input=json.dumps([v[:4] for v in vectors]),
                           text=True,capture_output=True,check=True)
    actual=json.loads(process.stdout)
    assert len(actual)==len(vectors)
    for result,(*inputs,expected,rounded) in zip(actual,vectors):
        assert Decimal(result["value"].replace(",","."))==expected,(inputs,result,expected)
        assert result["rounded"]==rounded,(inputs,result,rounded)
    print(f"Совпали все {len(vectors)} результатов и признаков округления.")
