#!/usr/bin/env python3
"""Minimal pyttsx3 TTS server — returns MP3 audio for given text."""

import io
import tempfile
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import pyttsx3

PORT = 5050


class TTSHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass  # silence access logs

    def do_POST(self):
        if self.path != "/tts":
            self.send_response(404)
            self.end_headers()
            return

        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length))
        text = (body.get("text") or "").strip()

        if not text:
            self.send_response(400)
            self.end_headers()
            self.wfile.write(b"missing text")
            return

        # Save speech to a temp wav file then stream it back
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
            tmp_path = f.name

        audio = None
        try:
            engine = pyttsx3.init()
            try:
                engine.setProperty("rate", 165)
            except Exception:
                pass
            engine.save_to_file(text, tmp_path)
            engine.runAndWait()
            engine.stop()

            if os.path.exists(tmp_path):
                with open(tmp_path, "rb") as f:
                    audio = f.read()
        except Exception as e:
            print(f"TTS generation error: {e}", flush=True)
            self.send_response(500)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(str(e).encode())
            return
        finally:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)

        if not audio:
            self.send_response(500)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(b"TTS failed to produce audio")
            return

        self.send_response(200)
        self.send_header("Content-Type", "audio/wav")
        self.send_header("Content-Length", str(len(audio)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(audio)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()


if __name__ == "__main__":
    server = HTTPServer(("localhost", PORT), TTSHandler)
    print(f"TTS server running on http://localhost:{PORT}")
    server.serve_forever()
