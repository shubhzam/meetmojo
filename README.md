# WebRTC Video Streamer

A minimal peer-to-peer video streaming app built with WebRTC. A sender captures their camera and streams it live to a receiver in another browser tab (or machine on the same network).

## What it does

- **Sender** (`/sender`) — captures the local webcam and broadcasts it over a peer-to-peer WebRTC connection.
- **Receiver** (`/receiver`) — receives and displays the live video stream from the sender.

## How it works (high level)

```
Sender Browser                 Backend (WS)              Receiver Browser
     |                             |                            |
     |-- register as "sender" ---->|                            |
     |                             |<-- register as "receiver" -|
     |                             |                            |
     |-- createOffer (SDP) ------->|-- forward offer ---------->|
     |                             |<-- createAnswer (SDP) -----|
     |<-- forward answer ----------|                            |
     |                             |                            |
     |<======= ICE candidates exchanged both ways =============>|
     |                                                          |
     |<=============== P2P video stream (WebRTC) ===============|
```

1. Both tabs connect to a lightweight **WebSocket signaling server** (Node.js) that brokers the initial handshake.
2. The sender creates an **SDP offer** describing its media capabilities; the receiver replies with an **SDP answer**.
3. Both sides exchange **ICE candidates** so they can discover a direct network path to each other.
4. Once ICE negotiation completes, video flows **directly between browsers** — the signaling server is no longer involved.

## Stack

| Layer | Tech |
|---|---|
| Frontend | React + TypeScript (Vite) |
| Signaling | Node.js + `ws` WebSocket server |
| Streaming | Browser WebRTC API (`RTCPeerConnection`) |

## Running locally

```bash
# 1. Start the signaling server
cd backend && npm install && npm run build && node dist/index.js

# 2. Start the frontend
cd frontend && npm install && npm run dev

# 3. Open receiver tab first
open http://localhost:5173/receiver

# 4. Open sender tab and click "Send data"
open http://localhost:5173/sender
```

> **Note:** Open the receiver tab before clicking "Send data" on the sender — the signaling server routes the offer to whoever is registered as the receiver at that moment.
