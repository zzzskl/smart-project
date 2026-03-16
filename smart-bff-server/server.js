import express from "express";
import cors from "cors";
import jwt from 'jsonwebtoken';
import { WebSocketServer } from "ws";
import http from 'http'
import { resolve } from "path";

const app = express();
app.use(cors());
app.use(express.json());

const SECRET_KEY = 'abcd';

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (username === 'admin' && password === '123456') {
        const token = jwt.sign({ userId: 1, role: "admin" }, SECRET_KEY, { expiresIn: "2h" });
        res.json({ code: 0, msg: "登录成功", data: { token } });
    }
    else {
        res.status(401).json({ code: 1, msg: "账号密码错误" });
    }
});

app.post("/api/chat/stream", (req, res) => {
    const { prompt } = req.body;

    res.setHeader("Content-Type", "text/event-stream: charset-utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const mockAnswer = `您好！针对您的问题“${prompt}”，这是一个由 Node.js 流式转发的 AI 回答。我们正在逐字输出... `;
    let index = 0;

    const timer = setInterval(() => {
        if (index < mockAnswer.length) {
            res.write(`data: ${mockAnswer[index]}\n\n`);
            index++
        } else {
            res.write('data: [DONE]\n\n');
            res.end();
            clearInterval(timer);
        }
    }, 100);
})

const server = http.createServer(app);
const wss = new WebSocketServer({ server });
wss.on('connection', (ws) => {
    console.log(`前端已成功建立 WebSocket 连接`);
    ws.on('message', (message) => {
        console.log('收到前端消息:', message.toString());
    });

    const interval = setInterval(() => {
        ws.send(JSON.stringify({
            type: "system_alert",
            content: `当前系统负载正常，时间：${new Date().toLocaleTimeString()}`
        }));
    }, 1000);

    ws.on('close', () => {
        console.log(`前端断开连接`);
        clearInterval(interval);
    })
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`已启动 ws://localhost:${PORT}`);
});