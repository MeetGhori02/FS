"""Start a fresh temporary student URL and the local dashboard together."""
import hashlib
import os
from pathlib import Path
import re
import socket
import subprocess
import sys
import threading

root = Path(__file__).resolve().parent
client = root / "data" / "cloudflared.exe"
expected = "6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264"
if not client.exists() or hashlib.sha256(client.read_bytes()).hexdigest() != expected:
    sys.exit("Verified Cloudflare executable missing. Check data/cloudflared.exe.")
for port in (8765, 8766):
    with socket.socket() as probe:
        if not probe.connect_ex(("127.0.0.1", port)):
            sys.exit("Rollcall is already running. Close its server before starting a new link.")
if input("Create a temporary public student login through Cloudflare? Type YES to continue: ") != "YES":
    sys.exit("Cancelled.")
connector = subprocess.Popen([str(client), "tunnel", "--no-autoupdate", "--protocol", "auto",
                              "--url", "http://127.0.0.1:8766"],
                             stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
server = None
try:
    for line in connector.stdout:
        match = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com\b", line)
        if match:
            env = dict(os.environ, ATTENDANCE_QUICK="1", ATTENDANCE_URL=match.group())
            server = subprocess.Popen([sys.executable, "-u", str(root/"server.py")], cwd=root, env=env)
            print("Keep this window open. Press Ctrl+C to stop both services.")
            break
    if server is None:
        sys.exit("Unable to create a Cloudflare link.")
    def show_logs():
        for message in connector.stdout:
            print(message.rstrip())

    threading.Thread(target=show_logs, daemon=True).start()
    while connector.poll() is None and server.poll() is None:
        try:
            server.wait(timeout=1)
        except subprocess.TimeoutExpired:
            pass
except KeyboardInterrupt:
    pass
finally:
    for process in (connector, server):
        if process and process.poll() is None:
            process.terminate()
            process.wait()
