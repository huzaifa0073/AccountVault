/**
 * Browser WebRTC client for a private number.
 *
 * TelnyxRTC runs in the user's browser and talks to Telnyx media servers.
 * Cloudflare Workers never handle audio. Outbound PSTN legs are created by
 * our API (so monthly caps apply); this client only registers, rings, and
 * answers. If @telnyx/webrtc is missing, connect() returns a disabled stub.
 */

/**
 * @param {{
 *   token: string,
 *   callerNumber: string,
 *   onIncoming?: (call: any, meta: { autoAnswer: boolean, from: string }) => void,
 *   onUpdate?: (call: any) => void,
 *   onError?: (message: string) => void,
 *   remoteAudio?: HTMLAudioElement | null
 * }} options
 */
export async function connectPrivateNumberVoice(options) {
  const { token, callerNumber, onIncoming, onUpdate, onError, remoteAudio } = options;
  let Client;
  try {
    const mod = await import('@telnyx/webrtc');
    Client = mod.TelnyxRTC;
  } catch (error) {
    onError?.('Voice calling isn’t available in this browser build.');
    return { ready: false, disconnect() {}, hangup() {}, mute() {}, unmute() {}, answer() {} };
  }

  const client = new Client({ login_token: token });
  /** @type {any} */
  let activeCall = null;

  function remoteNumber(call) {
    return String(
      call?.options?.remoteCallerNumber ||
        call?.options?.callerNumber ||
        call?.remoteCallerNumber ||
        call?.from ||
        ''
    );
  }

  function attachAudio(call) {
    const stream = call?.remoteStream;
    if (remoteAudio && stream) {
      remoteAudio.srcObject = stream;
      remoteAudio.play?.().catch(() => {});
    }
  }

  client.on('telnyx.notification', (notification) => {
    if (notification?.type !== 'callUpdate' || !notification.call) return;
    const call = notification.call;
    activeCall = call.state === 'hangup' || call.state === 'destroy' ? null : call;
    attachAudio(call);
    onUpdate?.(call);
    if (call.state === 'ringing' && call.direction === 'inbound') {
      const from = remoteNumber(call);
      const autoAnswer = normalizeDigits(from) === normalizeDigits(callerNumber);
      onIncoming?.(call, { autoAnswer, from });
      if (autoAnswer) {
        try {
          call.answer();
        } catch {
          onError?.('Couldn’t answer the call.');
        }
      }
    }
  });

  client.on('telnyx.error', (error) => {
    onError?.(error?.message || 'Voice connection error.');
  });

  try {
    await client.connect();
  } catch (error) {
    onError?.(error?.message || 'Couldn’t connect calling.');
    return { ready: false, disconnect() {}, hangup() {}, mute() {}, unmute() {}, answer() {} };
  }

  return {
    ready: true,
    client,
    hangup() {
      try {
        activeCall?.hangup?.();
      } catch {
        /* ignore */
      }
      activeCall = null;
    },
    answer() {
      try {
        activeCall?.answer?.();
      } catch {
        onError?.('Couldn’t answer the call.');
      }
    },
    mute() {
      try {
        activeCall?.muteAudio?.();
      } catch {
        /* ignore */
      }
    },
    unmute() {
      try {
        activeCall?.unmuteAudio?.();
      } catch {
        /* ignore */
      }
    },
    disconnect() {
      try {
        activeCall?.hangup?.();
      } catch {
        /* ignore */
      }
      try {
        client.disconnect?.();
      } catch {
        /* ignore */
      }
      activeCall = null;
    }
  };
}

function normalizeDigits(value) {
  return String(value || '').replace(/\D/g, '').slice(-10);
}
