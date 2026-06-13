import { useEffect, useRef } from "react"


export const Receiver = () => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        const socket = new WebSocket('ws://localhost:8080');
        socket.onopen = () => {
            socket.send(JSON.stringify({
                type: 'receiver'
            }));
        }
        const pc = startReceiving(socket);
        return () => {
            pc.close();
            socket.close();
        };
    }, []);

    function startReceiving(socket: WebSocket): RTCPeerConnection {
        const pc = new RTCPeerConnection();
        // ICE candidates that arrive before the remote description is set
        // must be buffered, otherwise addIceCandidate() rejects and ICE breaks.
        const pendingCandidates: RTCIceCandidateInit[] = [];

        pc.oniceconnectionstatechange = () => console.log('[receiver] iceConnectionState:', pc.iceConnectionState);
        pc.onconnectionstatechange = () => console.log('[receiver] connectionState:', pc.connectionState);

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket.send(JSON.stringify({
                    type: 'iceCandidate',
                    candidate: event.candidate
                }));
            }
        }
        pc.ontrack = (event) => {
            console.log('[receiver] ontrack fired', event.track.kind);
            if (videoRef.current) {
                videoRef.current.srcObject = new MediaStream([event.track]);
                videoRef.current.play().catch((e) => console.error('[receiver] play() failed', e));
            }
        }

        socket.onmessage = async (event) => {
            const message = JSON.parse(event.data);
            if (message.type === 'createOffer') {
                console.log('[receiver] got offer');
                await pc.setRemoteDescription(message.sdp);
                // flush any candidates that arrived before the offer
                for (const c of pendingCandidates) await pc.addIceCandidate(c);
                pendingCandidates.length = 0;
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                socket.send(JSON.stringify({
                    type: 'createAnswer',
                    sdp: answer
                }));
            } else if (message.type === 'iceCandidate') {
                if (pc.remoteDescription) {
                    await pc.addIceCandidate(message.candidate);
                } else {
                    pendingCandidates.push(message.candidate);
                }
            }
        }

        return pc;
    }

    return <div>
        <video ref={videoRef} autoPlay playsInline style={{ width: '100%', maxWidth: 640 }} />
    </div>
}