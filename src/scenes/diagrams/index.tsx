import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT, MONO } from "../../theme";
import { Caption, DiagramTitle, Enter, FlowDot, HArrow, NodeBox, TypeLine, usePulse } from "../primitives";

export type DiagramProps = { step: number };

/* ---------------------------------------------------------------- helpers */

const Stage: React.FC<{ title: string; children: React.ReactNode; caption?: string }> = ({
  title,
  children,
  caption,
}) => (
  <AbsoluteFill style={{ background: COLORS.bg }}>
    <DiagramTitle>{title}</DiagramTitle>
    <div style={{ position: "absolute", inset: 0 }}>{children}</div>
    {caption ? (
      <div style={{ position: "absolute", bottom: 150, left: 0, right: 0 }}>
        <Caption text={caption} delay={20} />
      </div>
    ) : null}
  </AbsoluteFill>
);

const useGrow = (delay = 0, duration = 30): number => {
  const frame = useCurrentFrame();
  return interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};

/* ---------------------------------------------------------- socket-pipe */

const SocketPipe: React.FC<DiagramProps> = ({ step }) => {
  const grow = useGrow(20, 35);
  return (
    <Stage title="Two programs, two sockets, one pipe" caption="A socket = IP address + port. Bytes flow both ways.">
      <Enter delay={5} from="left" style={{ position: "absolute", left: 200, top: 420 }}>
        <NodeBox label="Client" sub="203.0.113.7 : 51823" color={COLORS.client} width={380} height={180} />
      </Enter>
      <Enter delay={12} from="right" style={{ position: "absolute", right: 200, top: 420 }}>
        <NodeBox label="Server" sub="198.51.100.4 : 443" color={COLORS.server} width={380} height={180} />
      </Enter>
      <div
        style={{
          position: "absolute",
          left: 600,
          top: 498,
          width: 720 * grow,
          height: 24,
          borderRadius: 24,
          background: `linear-gradient(90deg, ${COLORS.client}66, ${COLORS.server}66)`,
          border: `2px solid ${COLORS.line}`,
        }}
      />
      {grow >= 1 ? (
        <>
          <FlowDot x={600} y={510} length={720} color={COLORS.client} periodFrames={70} />
          <FlowDot x={600} y={510} length={720} color={COLORS.server} periodFrames={85} phase={30} reverse />
          <FlowDot x={600} y={510} length={720} color={COLORS.client} periodFrames={95} phase={55} />
        </>
      ) : null}
      {step >= 1 ? (
        <Enter style={{ position: "absolute", left: 0, right: 0, top: 700, textAlign: "center" }}>
          <div style={{ fontFamily: FONT, fontSize: 30, color: COLORS.warn }}>
            IP address → which machine &nbsp;·&nbsp; port → which program on it
          </div>
        </Enter>
      ) : null}
    </Stage>
  );
};

/* -------------------------------------------------------- tcp-handshake */

const TcpHandshake: React.FC<DiagramProps> = ({ step }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p1 = useGrow(15, 25);
  const p2 = useGrow(55, 25);
  const p3 = useGrow(95, 25);
  const done = spring({ frame: frame - 130, fps, config: { damping: 200 } });
  return (
    <Stage title="The TCP three-way handshake">
      {[
        { x: 400, label: "Client", color: COLORS.client },
        { x: 1440, label: "Server", color: COLORS.server },
      ].map((l) => (
        <React.Fragment key={l.label}>
          <div
            style={{
              position: "absolute",
              left: l.x - 90,
              top: 220,
              width: 180,
              textAlign: "center",
              fontFamily: FONT,
              fontSize: 36,
              fontWeight: 800,
              color: l.color,
            }}
          >
            {l.label}
          </div>
          <div style={{ position: "absolute", left: l.x, top: 280, width: 4, height: 560, background: COLORS.line }} />
        </React.Fragment>
      ))}
      <HArrow x={404} y={360} length={1032} progress={p1} color={COLORS.client} label="SYN" labelBelow="“can we talk? here's my sequence number”" />
      <HArrow x={404} y={530} length={1032} progress={p2} color={COLORS.server} label="SYN + ACK" labelBelow="“yes — and here's mine”" reverse />
      <HArrow x={404} y={700} length={1032} progress={p3} color={COLORS.client} label="ACK" labelBelow="“got it — let's go”" />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 800,
          display: "flex",
          justifyContent: "center",
          opacity: done,
          transform: `scale(${0.9 + 0.1 * done})`,
        }}
      >
        <div
          style={{
            padding: "16px 42px",
            borderRadius: 14,
            border: `3px solid ${COLORS.good}`,
            background: `${COLORS.good}22`,
            fontFamily: FONT,
            fontSize: 34,
            fontWeight: 700,
            color: COLORS.good,
          }}
        >
          Connection ESTABLISHED — bytes can flow
        </div>
      </div>
      {step >= 1 ? (
        <Enter style={{ position: "absolute", right: 120, top: 300, width: 360 }}>
          <div
            style={{
              fontFamily: MONO,
              fontSize: 26,
              color: COLORS.warn,
              border: `2px dashed ${COLORS.warn}`,
              borderRadius: 12,
              padding: 20,
            }}
          >
            connect() starts this dance →<br />
            cb_open on success<br />
            cb_connect_err on failure
          </div>
        </Enter>
      ) : null}
    </Stage>
  );
};

/* ---------------------------------------------------------- byte-stream */

const ByteStream: React.FC<DiagramProps> = () => {
  const frame = useCurrentFrame();
  const sent = ["HELLO", "WORLD"];
  const recv = ["HEL", "LOWORLD"];
  const pulse = usePulse(60);
  return (
    <Stage
      title="TCP gives you bytes — not messages"
      caption="Every byte arrives, in order. But the grouping is gone: boundaries are YOUR problem."
    >
      <Enter delay={5} style={{ position: "absolute", left: 170, top: 330 }}>
        <div style={{ fontFamily: FONT, fontSize: 30, color: COLORS.textDim, marginBottom: 16 }}>sender writes</div>
        {sent.map((s, i) => (
          <div
            key={s}
            style={{
              fontFamily: MONO,
              fontSize: 40,
              fontWeight: 700,
              color: COLORS.client,
              border: `3px solid ${COLORS.client}`,
              borderRadius: 12,
              padding: "12px 26px",
              marginBottom: 14,
              opacity: frame > 20 + i * 25 ? 1 : 0.15,
            }}
          >
            send("{s}")
          </div>
        ))}
      </Enter>
      <div style={{ position: "absolute", left: 640, top: 470, width: 640, height: 20, borderRadius: 20, background: COLORS.surfaceLight, border: `2px solid ${COLORS.line}` }} />
      <div style={{ position: "absolute", left: 640, top: 452, width: 640, overflow: "hidden", height: 40 }}>
        <div
          style={{
            position: "absolute",
            left: ((frame * 4) % 900) - 260,
            fontFamily: MONO,
            fontSize: 30,
            fontWeight: 700,
            letterSpacing: 14,
            color: COLORS.accent,
            whiteSpace: "pre",
            opacity: frame > 60 ? 1 : 0,
          }}
        >
          HELLOWORLD
        </div>
      </div>
      <Enter delay={80} style={{ position: "absolute", right: 170, top: 330 }}>
        <div style={{ fontFamily: FONT, fontSize: 30, color: COLORS.textDim, marginBottom: 16 }}>receiver might read</div>
        {recv.map((s, i) => (
          <div
            key={s}
            style={{
              fontFamily: MONO,
              fontSize: 40,
              fontWeight: 700,
              color: COLORS.warn,
              border: `3px dashed ${COLORS.warn}`,
              borderRadius: 12,
              padding: "12px 26px",
              marginBottom: 14,
              opacity: frame > 95 + i * 25 ? 1 : 0.15,
            }}
          >
            "{s}"
          </div>
        ))}
      </Enter>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 740,
          textAlign: "center",
          fontFamily: FONT,
          fontSize: 40,
          fontWeight: 800,
          color: COLORS.bad,
          opacity: frame > 140 ? 0.7 + 0.3 * pulse : 0,
        }}
      >
        Where does one message end and the next begin?
      </div>
    </Stage>
  );
};

/* -------------------------------------------------------- http-exchange */

const HttpExchange: React.FC<DiagramProps> = ({ step }) => {
  return (
    <Stage title="HTTP: ask once, answer once">
      <div style={{ position: "absolute", left: 240, top: 300, width: 640 }}>
        <Enter>
          <div style={{ fontFamily: FONT, fontSize: 28, color: COLORS.client, fontWeight: 700, marginBottom: 14 }}>
            REQUEST →
          </div>
        </Enter>
        <div style={{ background: COLORS.surface, border: `2px solid ${COLORS.client}`, borderRadius: 14, padding: 28 }}>
          <TypeLine text="GET /index.html HTTP/1.1" delay={10} color={COLORS.accent} bold />
          <TypeLine text="Host: example.com" delay={40} color={COLORS.text} />
          <TypeLine text="Accept: text/html" delay={60} color={COLORS.text} />
          <TypeLine text="" delay={80} color={COLORS.warn} />
          <TypeLine text="← blank line = end of headers" delay={85} color={COLORS.warn} size={24} />
        </div>
      </div>
      <div style={{ position: "absolute", right: 240, top: 470, width: 640 }}>
        <Enter delay={100}>
          <div style={{ fontFamily: FONT, fontSize: 28, color: COLORS.server, fontWeight: 700, marginBottom: 14 }}>
            ← RESPONSE
          </div>
        </Enter>
        <div style={{ background: COLORS.surface, border: `2px solid ${COLORS.server}`, borderRadius: 14, padding: 28 }}>
          <TypeLine text="HTTP/1.1 200 OK" delay={110} color={COLORS.good} bold />
          <TypeLine text="Content-Type: text/html" delay={140} color={COLORS.text} />
          <TypeLine text="" delay={160} />
          <TypeLine text="<html> …the page… </html>" delay={165} color={COLORS.textDim} />
        </div>
      </div>
      {step >= 1 ? (
        <Enter style={{ position: "absolute", left: 0, right: 0, bottom: 150, textAlign: "center" }}>
          <div style={{ fontFamily: FONT, fontSize: 30, color: COLORS.textDim }}>
            The client always speaks first. The server can only answer.
          </div>
        </Enter>
      ) : null}
    </Stage>
  );
};

/* ------------------------------------------------------ polling-vs-push */

const PollingVsPush: React.FC<DiagramProps> = () => {
  const frame = useCurrentFrame();
  const asks = [0, 70, 140, 210];
  return (
    <Stage title="Polling vs a live connection">
      <div style={{ position: "absolute", left: 120, top: 260, width: 780, height: 620, borderRadius: 18, border: `3px solid ${COLORS.bad}55`, background: `${COLORS.bad}0A` }}>
        <div style={{ textAlign: "center", fontFamily: FONT, fontSize: 32, fontWeight: 800, color: COLORS.bad, marginTop: 20 }}>
          HTTP polling
        </div>
        {asks.map((t, i) => (
          <div key={i} style={{ opacity: frame > t + 20 ? 1 : 0.1, margin: "26px 60px 0", fontFamily: MONO, fontSize: 28 }}>
            <span style={{ color: COLORS.client }}>“anything new?”</span>
            <span style={{ color: COLORS.textDim }}> → </span>
            <span style={{ color: i === asks.length - 1 ? COLORS.good : COLORS.textDim }}>
              {i === asks.length - 1 ? "“yes!”" : "“nope.”"}
            </span>
          </div>
        ))}
        <div style={{ margin: "30px 60px 0", fontFamily: FONT, fontSize: 26, color: COLORS.bad, opacity: frame > 250 ? 1 : 0 }}>
          wasteful · always a step behind
        </div>
      </div>
      <div style={{ position: "absolute", right: 120, top: 260, width: 780, height: 620, borderRadius: 18, border: `3px solid ${COLORS.good}55`, background: `${COLORS.good}0A` }}>
        <div style={{ textAlign: "center", fontFamily: FONT, fontSize: 32, fontWeight: 800, color: COLORS.good, marginTop: 20 }}>
          WebSocket
        </div>
        <div style={{ position: "relative", height: 120 }}>
          <div style={{ position: "absolute", left: 80, right: 80, top: 55, height: 16, borderRadius: 16, background: `${COLORS.good}33`, border: `2px solid ${COLORS.good}` }} />
          <FlowDot x={90} y={63} length={600} color={COLORS.good} periodFrames={55} />
          <FlowDot x={90} y={63} length={600} color={COLORS.client} periodFrames={75} phase={30} reverse />
        </div>
        <div style={{ margin: "10px 60px", fontFamily: FONT, fontSize: 28, color: COLORS.text, lineHeight: 1.6 }}>
          {["connection stays open", "server pushes the instant something happens", "either side can speak at any time"].map(
            (t, i) => (
              <div key={i} style={{ opacity: frame > 40 + i * 40 ? 1 : 0.1, marginBottom: 12 }}>
                ✓ {t}
              </div>
            ),
          )}
        </div>
      </div>
    </Stage>
  );
};

/* -------------------------------------------------------------- upgrade */

const Upgrade: React.FC<DiagramProps> = ({ step }) => {
  const frame = useCurrentFrame();
  const flip = useGrow(150, 30);
  return (
    <Stage title="One connection, a costume change: the Upgrade">
      <div style={{ position: "absolute", left: 200, top: 280, width: 700 }}>
        <div style={{ background: COLORS.surface, border: `2px solid ${COLORS.client}`, borderRadius: 14, padding: 26 }}>
          <TypeLine text="GET /chat HTTP/1.1" delay={5} color={COLORS.accent} bold />
          <TypeLine text="Host: example.com" delay={30} color={COLORS.text} />
          <TypeLine text="Upgrade: websocket" delay={50} color={COLORS.warn} bold />
          <TypeLine text="Connection: Upgrade" delay={75} color={COLORS.warn} bold />
          <TypeLine text="Sec-WebSocket-Key: dGhlIHNhbXBsZQ==" delay={100} color={COLORS.textDim} size={26} />
        </div>
      </div>
      <Enter delay={125} style={{ position: "absolute", right: 220, top: 330, width: 620 }}>
        <div style={{ background: COLORS.surface, border: `3px solid ${COLORS.good}`, borderRadius: 14, padding: 26 }}>
          <div style={{ fontFamily: MONO, fontSize: 34, fontWeight: 800, color: COLORS.good }}>
            HTTP/1.1 101 Switching Protocols
          </div>
          <div style={{ fontFamily: MONO, fontSize: 26, color: COLORS.textDim, marginTop: 10 }}>
            Upgrade: websocket
          </div>
        </div>
      </Enter>
      <div style={{ position: "absolute", left: 300, right: 300, top: 720 }}>
        <div
          style={{
            height: 26,
            borderRadius: 26,
            border: `2px solid ${COLORS.line}`,
            background: `linear-gradient(90deg, ${COLORS.accentDeep}${flip > 0.5 ? "AA" : "33"}, ${COLORS.good}${flip > 0.5 ? "AA" : "33"})`,
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16, fontFamily: FONT, fontSize: 28 }}>
          <span style={{ color: COLORS.textDim, opacity: 1 - flip }}>speaking HTTP…</span>
          <span style={{ color: COLORS.good, fontWeight: 800, opacity: flip, fontSize: 32 }}>
            …now a full-duplex WebSocket — same TCP pipe, new rules
          </span>
        </div>
        {flip > 0.9 ? <FlowDot x={0} y={13} length={1320} color={COLORS.good} periodFrames={60} /> : null}
      </div>
      {step >= 1 && frame > 40 ? (
        <Enter style={{ position: "absolute", left: 0, right: 0, bottom: 120, textAlign: "center" }}>
          <div style={{ fontFamily: MONO, fontSize: 28, color: COLORS.warn }}>
            upgrade_request() builds it · check_101() looks for “101” + the blank line
          </div>
        </Enter>
      ) : null}
    </Stage>
  );
};

/* --------------------------------------------------------------- base64 */

const Base64: React.FC<DiagramProps> = () => {
  const frame = useCurrentFrame();
  const bytes = ["9F", "3B", "C4", "07", "5A", "E1", "22", "B8", "6D", "F0", "18", "9C", "41", "77", "AB", "0E"];
  const out = "nzvEB1rhIrhtjxgYnEF3qw==";
  return (
    <Stage
      title="Base64: any bytes → safe text"
      caption="3 raw bytes → 4 characters from a 64-letter alphabet: A–Z a–z 0–9 + /"
    >
      <div style={{ position: "absolute", left: 170, top: 330, width: 560 }}>
        <div style={{ fontFamily: FONT, fontSize: 28, color: COLORS.textDim, marginBottom: 18 }}>
          16 random bytes (the Sec-WebSocket-Key)
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {bytes.map((b, i) => (
            <div
              key={i}
              style={{
                width: 62,
                height: 62,
                borderRadius: 10,
                border: `2px solid ${COLORS.bad}`,
                background: `${COLORS.bad}18`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: MONO,
                fontSize: 26,
                color: COLORS.text,
                opacity: frame > 8 + i * 4 ? 1 : 0.1,
              }}
            >
              {b}
            </div>
          ))}
        </div>
      </div>
      <HArrow x={800} y={480} length={280} progress={useGrow(80, 30)} color={COLORS.accent} label="encode" />
      <Enter delay={110} style={{ position: "absolute", right: 150, top: 420, width: 620 }}>
        <div
          style={{
            fontFamily: MONO,
            fontSize: 38,
            fontWeight: 700,
            color: COLORS.good,
            border: `3px solid ${COLORS.good}`,
            borderRadius: 14,
            padding: "22px 30px",
            background: `${COLORS.good}11`,
            textAlign: "center",
          }}
        >
          {out.slice(0, Math.max(0, Math.floor((frame - 110) / 2)))}
        </div>
        <div style={{ fontFamily: FONT, fontSize: 26, color: COLORS.textDim, marginTop: 16, textAlign: "center" }}>
          header-safe · printable · reversible
        </div>
      </Enter>
    </Stage>
  );
};

/* ------------------------------------------------------------ event-loop */

const EventLoop: React.FC<DiagramProps> = ({ step }) => {
  const frame = useCurrentFrame();
  const angle = (frame / 90) * Math.PI * 2;
  const cx = 960;
  const cy = 560;
  const r = 210;
  const events = [
    { label: "socket A: data", cb: "cb_data", a: -Math.PI / 2, color: COLORS.client },
    { label: "socket B: writable", cb: "cb_writable", a: Math.PI / 6, color: COLORS.good },
    { label: "timer fired", cb: "cb_timer", a: (5 * Math.PI) / 6, color: COLORS.warn },
  ];
  return (
    <Stage title="The event loop: one thread, never waiting">
      <div
        style={{
          position: "absolute",
          left: cx - r,
          top: cy - r,
          width: r * 2,
          height: r * 2,
          borderRadius: r * 2,
          border: `6px dashed ${COLORS.line}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: cx + Math.cos(angle) * r - 17,
          top: cy + Math.sin(angle) * r - 17,
          width: 34,
          height: 34,
          borderRadius: 34,
          background: COLORS.accent,
          boxShadow: `0 0 26px ${COLORS.accent}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: cx - 150,
          top: cy - 40,
          width: 300,
          textAlign: "center",
          fontFamily: FONT,
          fontSize: 30,
          fontWeight: 700,
          color: COLORS.text,
        }}
      >
        “who's ready
        <br />
        right now?”
      </div>
      {events.map((e, i) => {
        const ex = cx + Math.cos(e.a) * (r + 220);
        const ey = cy + Math.sin(e.a) * (r + 190);
        const active = Math.abs(((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - ((e.a + Math.PI * 2) % (Math.PI * 2))) < 0.5;
        return (
          <Enter key={i} delay={10 + i * 12} style={{ position: "absolute", left: ex - 170, top: ey - 55 }}>
            <div
              style={{
                width: 340,
                borderRadius: 14,
                border: `3px solid ${e.color}`,
                background: active ? `${e.color}33` : `${e.color}10`,
                padding: "14px 20px",
                fontFamily: FONT,
                fontSize: 27,
                color: COLORS.text,
                textAlign: "center",
                transform: active ? "scale(1.07)" : "scale(1)",
              }}
            >
              {e.label}
              <div style={{ fontFamily: MONO, fontSize: 24, color: e.color, marginTop: 6 }}>→ {e.cb}()</div>
            </div>
          </Enter>
        );
      })}
      {step >= 1 ? (
        <Enter style={{ position: "absolute", left: 0, right: 0, bottom: 110, textAlign: "center" }}>
          <div style={{ fontFamily: FONT, fontSize: 29, color: COLORS.textDim }}>
            No blocking, no frozen threads — callbacks run only when their event is ready.
          </div>
        </Enter>
      ) : null}
    </Stage>
  );
};

/* --------------------------------------------------------- frame-anatomy */

const FrameAnatomy: React.FC<DiagramProps> = ({ step }) => {
  const fields = [
    { label: "FIN + RSV", bits: "1 bit + 3", color: COLORS.client, note: "last fragment?" },
    { label: "opcode", bits: "4 bits", color: COLORS.accent, note: "0x1 text · 0x2 binary · 0x8 close · 0x9 ping · 0xA pong" },
    { label: "MASK", bits: "1 bit", color: COLORS.warn, note: "client→server MUST be 1" },
    { label: "payload len", bits: "7 / 7+16 / 7+64", color: COLORS.good, note: "how many bytes follow" },
    { label: "masking key", bits: "4 bytes", color: COLORS.warn, note: "XOR scramble key" },
    { label: "payload", bits: "len bytes", color: COLORS.textDim, note: "your actual message" },
  ];
  const active = Math.min(step, fields.length - 1);
  return (
    <Stage title="Anatomy of a WebSocket frame" caption="The frame is the envelope that restores message boundaries on a byte stream.">
      <div style={{ position: "absolute", left: 140, right: 140, top: 340, display: "flex", gap: 10 }}>
        {fields.map((f, i) => (
          <Enter key={f.label} delay={8 + i * 10} style={{ flex: i === fields.length - 1 ? 2.2 : 1 }}>
            <div
              style={{
                border: `3px solid ${f.color}`,
                background: i === active ? `${f.color}33` : `${f.color}0E`,
                borderRadius: 12,
                padding: "20px 12px",
                textAlign: "center",
                fontFamily: MONO,
                transform: i === active ? "translateY(-12px)" : "none",
              }}
            >
              <div style={{ fontSize: 30, fontWeight: 800, color: COLORS.text }}>{f.label}</div>
              <div style={{ fontSize: 22, color: f.color, marginTop: 8 }}>{f.bits}</div>
            </div>
          </Enter>
        ))}
      </div>
      <Enter delay={20} style={{ position: "absolute", left: 0, right: 0, top: 580, textAlign: "center" }}>
        <div
          style={{
            display: "inline-block",
            fontFamily: FONT,
            fontSize: 32,
            color: fields[active].color,
            border: `2px solid ${fields[active].color}`,
            borderRadius: 12,
            padding: "16px 36px",
            background: COLORS.surface,
          }}
        >
          {fields[active].label}: {fields[active].note}
        </div>
      </Enter>
    </Stage>
  );
};

/* ------------------------------------------------------------- heartbeat */

const Heartbeat: React.FC<DiagramProps> = ({ step }) => {
  const frame = useCurrentFrame();
  const beat = Math.floor(frame / 75);
  const dead = step >= 2;
  return (
    <Stage title={dead ? "…and when the pongs stop coming" : "Heartbeat: ping ↔ pong"}>
      {[
        { x: 380, label: "Client", color: COLORS.client },
        { x: 1460, label: "Server", color: dead ? COLORS.bad : COLORS.server },
      ].map((l) => (
        <React.Fragment key={l.label}>
          <div style={{ position: "absolute", left: l.x - 90, top: 250, width: 180, textAlign: "center", fontFamily: FONT, fontSize: 34, fontWeight: 800, color: l.color }}>
            {l.label}
          </div>
          <div style={{ position: "absolute", left: l.x, top: 310, width: 4, height: 500, background: COLORS.line }} />
        </React.Fragment>
      ))}
      {[0, 1, 2].map((i) => {
        const base = i * 75;
        const pingP = interpolate(frame - base, [0, 25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const failed = dead && i >= 1;
        const pongP = failed ? 0 : interpolate(frame - base - 30, [0, 25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const y = 380 + i * 140;
        return (
          <React.Fragment key={i}>
            <HArrow x={384} y={y} length={1072} progress={pingP} color={COLORS.warn} label={pingP > 0.3 ? "PING 0x9" : ""} />
            {failed ? (
              <div style={{ position: "absolute", left: 900, top: y + 40, fontFamily: MONO, fontSize: 30, color: COLORS.bad, opacity: frame > base + 40 ? 1 : 0 }}>
                ✕ no pong…
              </div>
            ) : (
              <HArrow x={384} y={y + 62} length={1072} progress={pongP} color={COLORS.good} label={pongP > 0.3 ? "PONG 0xA" : ""} reverse />
            )}
          </React.Fragment>
        );
      })}
      {dead && frame > 200 ? (
        <Enter style={{ position: "absolute", left: 0, right: 0, bottom: 130, textAlign: "center" }}>
          <div style={{ display: "inline-block", fontFamily: FONT, fontSize: 32, fontWeight: 700, color: COLORS.bad, border: `3px solid ${COLORS.bad}`, borderRadius: 14, padding: "14px 36px", background: `${COLORS.bad}15` }}>
            missed heartbeats → declare the peer dead → tear down & surface an error
          </div>
        </Enter>
      ) : (
        <Enter delay={40} style={{ position: "absolute", left: 0, right: 0, bottom: 130, textAlign: "center" }}>
          <div style={{ fontFamily: FONT, fontSize: 28, color: COLORS.textDim }}>
            {`a timer fires every interval → send ping → expect pong ${beat > 1 ? "· silence is information" : ""}`}
          </div>
        </Enter>
      )}
    </Stage>
  );
};

/* ---------------------------------------------------------- backpressure */

const Backpressure: React.FC<DiagramProps> = ({ step }) => {
  const frame = useCurrentFrame();
  const fill = Math.min(1, 0.15 + (frame / 240) * (step >= 1 ? 1.15 : 0.55));
  const over = fill > 0.85;
  return (
    <Stage title="Backpressure: when the pipe can't keep up">
      <Enter style={{ position: "absolute", left: 170, top: 430 }}>
        <NodeBox label="Your app" sub='send("…")' color={COLORS.client} width={330} height={170} />
      </Enter>
      <div style={{ position: "absolute", left: 560, top: 400, width: 480 }}>
        <div style={{ fontFamily: FONT, fontSize: 26, color: COLORS.textDim, textAlign: "center", marginBottom: 12 }}>
          send buffer
        </div>
        <div style={{ height: 90, borderRadius: 14, border: `3px solid ${over ? COLORS.bad : COLORS.line}`, overflow: "hidden", background: COLORS.surface }}>
          <div
            style={{
              height: "100%",
              width: `${fill * 100}%`,
              background: `linear-gradient(90deg, ${COLORS.good}, ${fill > 0.6 ? COLORS.warn : COLORS.good} ${over ? "70%" : "100%"}, ${over ? COLORS.bad : COLORS.warn})`,
              transition: "width 0.2s",
            }}
          />
        </div>
        <div style={{ position: "absolute", left: `${85 * 0.96}%`, top: 34, width: 3, height: 110, background: COLORS.bad, opacity: 0.8 }} />
        <div style={{ fontFamily: MONO, fontSize: 22, color: COLORS.bad, textAlign: "right", marginTop: 8 }}>
          high-water mark
        </div>
      </div>
      <Enter delay={10} style={{ position: "absolute", right: 170, top: 430 }}>
        <NodeBox label="Socket" sub="slow network →" color={COLORS.server} width={330} height={170} />
      </Enter>
      <FlowDot x={1090} y={490} length={280} color={COLORS.server} periodFrames={110} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 700, textAlign: "center" }}>
        {over ? (
          <Enter>
            <div style={{ display: "inline-block", fontFamily: MONO, fontSize: 30, color: COLORS.bad, border: `3px solid ${COLORS.bad}`, borderRadius: 12, padding: "14px 34px", background: `${COLORS.bad}12` }}>
              stop writing → wait for cb_writable / drain → resume
            </div>
          </Enter>
        ) : (
          <div style={{ fontFamily: FONT, fontSize: 28, color: COLORS.textDim }}>
            the kernel takes what it can; the rest queues in YOUR buffer
          </div>
        )}
      </div>
    </Stage>
  );
};

/* -------------------------------------------------------- close-handshake */

const CloseHandshake: React.FC<DiagramProps> = ({ step }) => {
  const p1 = useGrow(15, 25);
  const p2 = useGrow(60, 25);
  const p3 = useGrow(110, 20);
  return (
    <Stage title="Closing well: the close handshake">
      {[
        { x: 400, label: "Initiator", color: COLORS.client },
        { x: 1440, label: "Peer", color: COLORS.server },
      ].map((l) => (
        <React.Fragment key={l.label}>
          <div style={{ position: "absolute", left: l.x - 110, top: 250, width: 220, textAlign: "center", fontFamily: FONT, fontSize: 34, fontWeight: 800, color: l.color }}>
            {l.label}
          </div>
          <div style={{ position: "absolute", left: l.x, top: 310, width: 4, height: 480, background: COLORS.line }} />
        </React.Fragment>
      ))}
      <HArrow x={404} y={400} length={1032} progress={p1} color={COLORS.warn} label="CLOSE 0x8 (code 1000: normal)" />
      <HArrow x={404} y={540} length={1032} progress={p2} color={COLORS.warn} label="CLOSE 0x8 (echoed)" reverse />
      <HArrow x={404} y={680} length={1032} progress={p3} color={COLORS.textDim} label="TCP FIN — pipe torn down" />
      {step >= 1 ? (
        <Enter style={{ position: "absolute", left: 0, right: 0, bottom: 120, textAlign: "center" }}>
          <div style={{ fontFamily: MONO, fontSize: 27, color: COLORS.textDim }}>
            close() = polite, waits for the echo · force_close() = rip the pipe out now ·
            1006 = it died with no close frame at all
          </div>
        </Enter>
      ) : null}
    </Stage>
  );
};

/* ---------------------------------------------------------- packet-trace */

const PacketTrace: React.FC<DiagramProps> = ({ step }) => {
  const frame = useCurrentFrame();
  const rows = [
    { t: "0.000", src: "client", flags: "SYN", info: "seq=1000", color: COLORS.client },
    { t: "0.021", src: "server", flags: "SYN,ACK", info: "seq=8800 ack=1001", color: COLORS.server },
    { t: "0.022", src: "client", flags: "ACK", info: "ack=8801", color: COLORS.client },
    { t: "0.024", src: "client", flags: "PSH,ACK", info: "GET /chat  Upgrade: websocket", color: COLORS.accent },
    { t: "0.051", src: "server", flags: "PSH,ACK", info: "101 Switching Protocols", color: COLORS.good },
    { t: "0.380", src: "client", flags: "PSH,ACK", info: "WS text frame (masked)", color: COLORS.accent },
    { t: "9.114", src: "server", flags: "FIN,ACK", info: "server starts teardown", color: COLORS.warn },
    { t: "9.140", src: "client", flags: "RST", info: "connection reset", color: COLORS.bad },
  ];
  const visible = step >= 1 ? rows.length : 6;
  return (
    <Stage title="Reading the wire: a packet trace">
      <div style={{ position: "absolute", left: 220, right: 220, top: 300, borderRadius: 14, overflow: "hidden", border: `2px solid ${COLORS.line}` }}>
        <div style={{ display: "flex", background: COLORS.surfaceLight, fontFamily: MONO, fontSize: 25, color: COLORS.textDim, padding: "12px 24px", gap: 30 }}>
          <span style={{ width: 120 }}>time</span>
          <span style={{ width: 130 }}>from</span>
          <span style={{ width: 190 }}>flags</span>
          <span>info</span>
        </div>
        {rows.slice(0, visible).map((r, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 30,
              padding: "12px 24px",
              fontFamily: MONO,
              fontSize: 26,
              color: COLORS.text,
              background: i % 2 ? "transparent" : `${COLORS.surface}`,
              opacity: frame > 15 + i * 18 ? 1 : 0.06,
              borderLeft: `6px solid ${r.color}`,
            }}
          >
            <span style={{ width: 120, color: COLORS.textDim }}>{r.t}</span>
            <span style={{ width: 130, color: r.color }}>{r.src}</span>
            <span style={{ width: 190, fontWeight: 700, color: r.color }}>{r.flags}</span>
            <span>{r.info}</span>
          </div>
        ))}
      </div>
      <Enter delay={160} style={{ position: "absolute", left: 0, right: 0, bottom: 120, textAlign: "center" }}>
        <div style={{ fontFamily: FONT, fontSize: 28, color: COLORS.textDim }}>
          Every claim about a connection can be checked against the packets.
        </div>
      </Enter>
    </Stage>
  );
};

/* ---------------------------------------------------------------- bridge */

const Bridge: React.FC<DiagramProps> = ({ step }) => {
  const grow1 = useGrow(20, 30);
  const grow2 = useGrow(50, 30);
  return (
    <Stage title="Two WebSockets, paired by code: the bridge">
      <Enter from="left" style={{ position: "absolute", left: 110, top: 430 }}>
        <NodeBox label="Client" sub="browser / app" color={COLORS.client} width={330} height={175} />
      </Enter>
      <Enter delay={8} style={{ position: "absolute", left: 720, top: 390 }}>
        <div
          style={{
            width: 480,
            height: 260,
            borderRadius: 22,
            border: `3px solid ${COLORS.accent}`,
            background: `${COLORS.accent}12`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONT,
          }}
        >
          <div style={{ fontSize: 38, fontWeight: 800, color: COLORS.text }}>Bridge</div>
          <div style={{ fontFamily: MONO, fontSize: 24, color: COLORS.accent, marginTop: 10, textAlign: "center" }}>
            uWS::App (accepts)
            <br />
            DownstreamClient (dials)
          </div>
        </div>
      </Enter>
      <Enter from="right" delay={16} style={{ position: "absolute", right: 110, top: 430 }}>
        <NodeBox label="Pod" sub="backend service" color={COLORS.server} width={330} height={175} />
      </Enter>
      <HArrow x={450} y={480} length={260} progress={grow1} color={COLORS.client} label="WS ①" />
      <HArrow x={450} y={560} length={260} progress={grow1} color={COLORS.client} reverse />
      <HArrow x={1210} y={480} length={260} progress={grow2} color={COLORS.server} label="WS ②" />
      <HArrow x={1210} y={560} length={260} progress={grow2} color={COLORS.server} reverse />
      {grow2 >= 1 ? (
        <>
          <FlowDot x={450} y={520} length={1020} color={COLORS.accent} periodFrames={90} />
          <FlowDot x={450} y={520} length={1020} color={COLORS.good} periodFrames={110} phase={45} reverse />
        </>
      ) : null}
      <Enter delay={90} style={{ position: "absolute", left: 0, right: 0, bottom: 140, textAlign: "center" }}>
        <div style={{ fontFamily: FONT, fontSize: 29, color: COLORS.textDim, maxWidth: 1400, margin: "0 auto" }}>
          {step < 2
            ? "Not one connection passing through a box — two independent WebSockets whose lifecycles the bridge must coordinate: accept · dial · relay · coordinate."
            : "Readiness, errors, backpressure and close must each cross the boundary deliberately — timing luck is not a contract."}
        </div>
      </Enter>
    </Stage>
  );
};

/* -------------------------------------------------------------- code-map */

const CodeMap: React.FC<DiagramProps> = ({ step }) => {
  const groups = [
    { title: "hooks (std::function)", items: ["on_open", "on_message", "on_close", "on_error"], color: COLORS.accent },
    { title: "verbs", items: ["connect()", "send()", "close()", "force_close()"], color: COLORS.good },
    { title: "handshake — Day 2", items: ["upgrade_request()", "check_101()"], color: COLORS.warn },
    { title: "framing — Day 2", items: ["make_ws_frame()", "dispatch_frames()"], color: COLORS.warn },
    { title: "robustness — Day 3", items: ["heartbeat timer", "send buffer / backpressure"], color: COLORS.bad },
  ];
  const active = Math.min(step, groups.length - 1);
  return (
    <Stage title="The map of the client file">
      <div style={{ position: "absolute", left: 320, right: 320, top: 280, display: "flex", flexDirection: "column", gap: 18 }}>
        {groups.map((g, i) => (
          <Enter key={g.title} delay={8 + i * 12}>
            <div
              style={{
                border: `3px solid ${g.color}${i === active ? "" : "55"}`,
                background: i === active ? `${g.color}1A` : COLORS.surface,
                borderRadius: 14,
                padding: "16px 30px",
                display: "flex",
                alignItems: "center",
                gap: 30,
                transform: i === active ? "scale(1.03)" : "scale(1)",
              }}
            >
              <div style={{ fontFamily: FONT, fontSize: 27, fontWeight: 700, color: g.color, width: 360 }}>{g.title}</div>
              <div style={{ fontFamily: MONO, fontSize: 26, color: COLORS.text }}>{g.items.join("   ")}</div>
            </div>
          </Enter>
        ))}
      </div>
    </Stage>
  );
};

/* -------------------------------------------------------------- registry */

export const DIAGRAMS: Record<string, React.FC<DiagramProps>> = {
  "socket-pipe": SocketPipe,
  "tcp-handshake": TcpHandshake,
  "byte-stream": ByteStream,
  "http-exchange": HttpExchange,
  "polling-vs-push": PollingVsPush,
  upgrade: Upgrade,
  base64: Base64,
  "event-loop": EventLoop,
  "frame-anatomy": FrameAnatomy,
  heartbeat: Heartbeat,
  backpressure: Backpressure,
  "close-handshake": CloseHandshake,
  "packet-trace": PacketTrace,
  bridge: Bridge,
  "code-map": CodeMap,
};
