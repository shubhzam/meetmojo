import { useEffect, useRef, useState } from "react"

export const Sender = () => {
    const [socket, setSocket] = useState<WebSocket | null>(null);
    const [pc, setPC] = useState<RTCPeerConnection | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const socket = new WebSocket('ws://localhost:8080');
        setSocket(socket);
        socket.onopen = () => {
            socket.send(JSON.stringify({
                type: 'sender'
            }));
        }
        return () => socket.close();
    }, []);

    const initiateConn = async () => {

        if (!socket) {
            alert("Socket not found");
            return;
        }

        const pendingCandidates: RTCIceCandidateInit[] = [];

        socket.onmessage = async (event) => {
            const message = JSON.parse(event.data);
            if (message.type === 'createAnswer') {
                console.log('[sender] got answer');
                await pc.setRemoteDescription(message.sdp);
                for (const c of pendingCandidates) await pc.addIceCandidate(c);
                pendingCandidates.length = 0;
            } else if (message.type === 'iceCandidate') {
                if (pc.remoteDescription) {
                    await pc.addIceCandidate(message.candidate);
                } else {
                    pendingCandidates.push(message.candidate);
                }
            }
        }

        const pc = new RTCPeerConnection();
        setPC(pc);
        pc.oniceconnectionstatechange = () => console.log('[sender] iceConnectionState:', pc.iceConnectionState);
        pc.onconnectionstatechange = () => console.log('[sender] connectionState:', pc.connectionState);
        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket?.send(JSON.stringify({
                    type: 'iceCandidate',
                    candidate: event.candidate
                }));
            }
        }

        pc.onnegotiationneeded = async () => {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket?.send(JSON.stringify({
                type: 'createOffer',
                sdp: pc.localDescription
            }));
        }

        getCameraStreamAndSend(pc);
    }

    const getCameraStreamAndSend = (pc: RTCPeerConnection) => {
        navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.play();
            }
            stream.getTracks().forEach((track) => {
                pc?.addTrack(track);
            });
        });
    }

    return <div>
        Sender
        <button onClick={initiateConn}> Send data </button>
        <video ref={videoRef} autoPlay playsInline style={{ width: '100%', maxWidth: 640 }} />
    </div>
}