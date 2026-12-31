"""Local Docker integration checks. Only the generated fixture is changed and removed."""
import json
import secrets
import subprocess
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from concurrent.futures import ThreadPoolExecutor


def compose(*args):
    return subprocess.check_output(["docker", "compose", *args], text=True).strip()


def sql(query):
    return compose("exec", "-T", "db", "psql", "-U", "career", "-d", "career", "-Atqc", query)


base = "http://" + compose("port", "backend", "8080") + "/api/v1/"
email = secrets.token_hex(16) + "@example.invalid"
credentials = dict(email=email, password=secrets.token_urlsafe(24))
fixture = f"email='{email}'"


def api(path, body=None, token=None, expected=200):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    request = Request(base + path, json.dumps(body).encode() if body else None, headers)
    try:
        with urlopen(request, timeout=10) as response:
            status, data = response.status, json.load(response)
    except HTTPError as error:
        status, data = error.code, None
    if status != expected:
        raise AssertionError(f"{path} expected {expected}, got {status}")
    return data


def check(condition, message):
    if not condition:
        raise AssertionError(message)


api("skills", expected=401)
api("auth/register", dict(credentials, name="Test", password="short"), expected=400)
user = api("auth/register", dict(credentials, name="Test", role="ADMIN"), expected=201)
try:
    check(user["role"] == "STUDENT", "Public signup granted privileges")
    api("auth/register", dict(credentials, name="Test"), expected=409)
    api("auth/login", dict(credentials, password="incorrect"), expected=401)
    pair = api("auth/login", credentials)
    access, refresh = pair["accessToken"], pair["refreshToken"]
    check(api("auth/me", token=access) == user, "Unexpected profile")
    api("auth/me", token=refresh, expected=401)
    api("auth/refresh", {"refreshToken": access}, expected=401)
    api("auth/me", token=access + "xx", expected=401)
    check(sql(f"select length(token_hash) from refresh_token join users u on u.id=user_id where {fixture}") == "64",
          "Unexpected stored token format")

    def rotate(_):
        try:
            return api("auth/refresh", {"refreshToken": refresh})
        except AssertionError as error:
            if str(error).endswith("got 401"):
                return None
            raise

    with ThreadPoolExecutor(2) as pool:
        results = [r for r in pool.map(rotate, range(2)) if r]
    check(len(results) == 1, "Refresh must succeed exactly once")
    api("auth/refresh", {"refreshToken": refresh}, expected=401)
    api("auth/refresh", {"refreshToken": results[0]["refreshToken"]})
    print("Signup, login, JWT validation and concurrent refresh rotation passed")

    rows = sql("select name from skills order by name").splitlines()
    first = api("skills?size=2", token=access)
    second = api("skills?page=1&size=2", token=access)
    check(len(rows) >= 3 and first["totalElements"] == len(rows)
          and [s["name"] for s in first["items"] + second["items"]] == rows[:4], "Pagination mismatch")
    api("skills?size=0", token=access, expected=400)
    print("Authenticated skills pagination matches SQL")

    admin_path = "admin/users/" + str(user["id"])
    api(admin_path, token=access, expected=403)
    for role in ["RECRUITER", "COLLEGE", "ADMIN"]:
        sql(f"update users set role='{role}' where {fixture}")
        api("auth/me", token=access, expected=401)
        access = api("auth/login", credentials)["accessToken"]
        check(api("auth/me", token=access)["role"] == role, "Wrong role")
        api(admin_path, token=access, expected=200 if role == "ADMIN" else 403)
    sql(f"update users set active=false where {fixture}")
    api("auth/me", token=access, expected=401)
    api("auth/login", credentials, expected=401)
    print("All four roles, stale token rejection and deactivation passed")
finally:
    sql(f"delete from users where {fixture}")
