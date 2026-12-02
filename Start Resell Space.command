#!/bin/bash
cd "$(dirname "$0")"
clear
echo "Starting Resell Space..."
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "Node.js is not installed yet."
  echo "Opening nodejs.org - install it, then double-click this file again."
  open "https://nodejs.org/en/download" 2>/dev/null || true
  echo ""
  echo "Press Enter to close this window."
  read -r
  exit 1
fi
echo "Opening the site in your browser..."
(sleep 2; open "http://localhost:3000" 2>/dev/null || true) &
echo "Leave this window open while you use the site."
echo "To stop it later, press Ctrl+C in this window."
node server.js
