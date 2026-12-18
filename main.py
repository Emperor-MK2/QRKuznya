import hashlib, hmac, json, os, secrets, sqlite3, time
import psycopg
from psycopg.rows import dict_row
from pathlib import Path
from fastapi import FastAPI, Request, HTTPException, Response, Depends
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, Field, HttpUrl

ROOT = Path(__file__).parent
DATABASE_URL = os.environ["DATABASE_URL"]   # postgresql://...  (Neon, Supabase и т.п.)
PUBLIC_URL = os.getenv("PUBLIC_URL", "https://qrforge.zenro.ru").rstrip("/")   # https://ваш-домен
SECURE = PUBLIC_URL.startswith("https")
app = FastAPI(title="QRForge")
app.mount("/static", StaticFiles(directory=ROOT / "static"), name="static")
tpl = Jinja2Templates(directory=ROOT / "templates")

def sql(q, *a):
    with psycopg.connect(DATABASE_URL, row_factory=dict_row) as c:
        cur = c.execute(q.replace("?", "%s"), a)
        return cur.fetchall() if cur.description else []

for q in ("CREATE TABLE IF NOT EXISTS users(sub TEXT PRIMARY KEY, email TEXT, label TEXT)",
          "CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, name TEXT)",
          "CREATE TABLE IF NOT EXISTS qr(code TEXT PRIMARY KEY, name TEXT, title TEXT, url TEXT, style TEXT, hits INTEGER DEFAULT 0, created TIMESTAMPTZ DEFAULT now())"):
    sql(q)

class Style(BaseModel):
    shape: int = Field(ge=0, le=2)
    w: int = Field(ge=70, le=100)
    f: int = Field(ge=0, le=11)
    t: int = Field(ge=0, le=3)
    own: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")
    fill: int = Field(ge=0, le=2)
    bg: int = Field(ge=0, le=1)
    seal: int = Field(ge=0, le=1)
    cap: str = Field("", max_length=24)

class Item(BaseModel):
    title: str = Field(min_length=1, max_length=60)
    url: HttpUrl
    style: Style

class Edit(BaseModel):
    title: str = Field(min_length=1, max_length=60)
    url: HttpUrl

def current(request: Request):
    r = sql("SELECT name FROM sessions WHERE token=?", request.cookies.get("sid", ""))
    return r[0]["name"] if r else None

def need(user=Depends(current)):
    if not user: raise HTTPException(401, "Сначала войдите")
    return user

def login_as(res, name):
    token = secrets.token_urlsafe(32)
    sql("INSERT INTO sessions VALUES(?,?)", token, name)
    res.set_cookie("sid", token, httponly=True, samesite="lax", secure=SECURE, max_age=2592000)
    return {"ok": True}

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "191888879419-ecnek3vlm4s6p9f5mak59hpqk4c146ib.apps.googleusercontent.com")

class Google(BaseModel):
    credential: str

@app.post("/api/google")
def google(g: Google, res: Response):
    if not GOOGLE_CLIENT_ID: raise HTTPException(503, "На сервере не задан GOOGLE_CLIENT_ID")
    from google.oauth2 import id_token
    from google.auth.transport import requests as grq
    try: info = id_token.verify_oauth2_token(g.credential, grq.Request(), GOOGLE_CLIENT_ID)
    except ValueError: raise HTTPException(401, "Google не подтвердил вход")
    if not info.get("email_verified"): raise HTTPException(401, "Почта не подтверждена")
    label = info.get("given_name") or info["email"].split("@")[0]
    sql("INSERT INTO users(sub,email,label) VALUES(?,?,?) ON CONFLICT(sub) DO UPDATE SET email=excluded.email,label=excluded.label", info["sub"], info["email"], label)
    return login_as(res, info["sub"])

@app.post("/api/logout")
def logout(request: Request, res: Response):
    sql("DELETE FROM sessions WHERE token=?", request.cookies.get("sid", ""))
    res.delete_cookie("sid")
    return {"ok": True}

def short(request, code): return f"{PUBLIC_URL or str(request.base_url).rstrip('/')}/r/{code}"

@app.get("/api/qr")
def items(request: Request, user=Depends(need)):
    return [r | {"style": json.loads(r["style"]), "short": short(request, r["code"])}
            for r in sql("SELECT * FROM qr WHERE name=? ORDER BY created DESC", user)]

@app.post("/api/qr")
def create(i: Item, request: Request, user=Depends(need)):
    code = secrets.token_urlsafe(6)
    sql("INSERT INTO qr(code,name,title,url,style) VALUES(?,?,?,?,?)", code, user, i.title, str(i.url), i.style.model_dump_json())
    return {"short": short(request, code)}

@app.patch("/api/qr/{code}")
def edit(code: str, e: Edit, user=Depends(need)):
    sql("UPDATE qr SET title=?, url=? WHERE code=? AND name=?", e.title, str(e.url), code, user)
    return {"ok": True}

@app.delete("/api/qr/{code}")
def remove(code: str, user=Depends(need)):
    sql("DELETE FROM qr WHERE code=? AND name=?", code, user)
    return {"ok": True}

@app.get("/r/{code}")
def go(code: str):
    r = sql("UPDATE qr SET hits=hits+1 WHERE code=? RETURNING url", code)
    if not r: raise HTTPException(404, "Такого кода нет")
    return RedirectResponse(r[0]["url"], 302)

TG_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")      # секрет, только из переменной окружения
TG_BOT = os.getenv("TELEGRAM_BOT_USERNAME", "").lstrip("@")

class Tg(BaseModel):
    id: int
    auth_date: int
    hash: str
    first_name: str = ""
    last_name: str = ""
    username: str = ""
    photo_url: str = ""

@app.post("/api/telegram")
def telegram(t: Tg, res: Response):
    if not TG_TOKEN: raise HTTPException(503, "На сервере не задан TELEGRAM_BOT_TOKEN")
    d = {k: v for k, v in t.model_dump().items() if k != "hash" and v != ""}
    check = "\n".join(f"{k}={d[k]}" for k in sorted(d))
    mac = hmac.new(hashlib.sha256(TG_TOKEN.encode()).digest(), check.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(mac, t.hash) or time.time() - t.auth_date > 86400:
        raise HTTPException(401, "Telegram не подтвердил вход")
    label = ("@" + t.username) if t.username else (t.first_name or "Кузнец")
    sql("INSERT INTO users(sub,label) VALUES(?,?) ON CONFLICT(sub) DO UPDATE SET label=excluded.label", f"tg:{t.id}", label)
    return login_as(res, f"tg:{t.id}")

PAGES = {"/": "forge", "/arsenal": "arsenal", "/guide": "guide", "/login": "login"}
def page(name):
    def view(request: Request):
        sub = current(request)
        u = sql("SELECT label FROM users WHERE sub=?", sub) if sub else []
        return tpl.TemplateResponse(request, f"{name}.html", {"user": u[0]["label"] if u else None, "page": name, "gid": GOOGLE_CLIENT_ID, "tg": TG_BOT})
    return view
for path, name in PAGES.items():
    app.get(path, include_in_schema=False)(page(name))
