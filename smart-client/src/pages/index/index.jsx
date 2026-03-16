import { useEffect, useState, useRef } from "react";
import { View, Text, Button, Input } from "@tarojs/components";

const API_BASE = "http://localhost:3000";
const WS_BASE = "ws://localhost:3000";

export default function Index() {
  const [token, setToken] = useState("");
  const [wsMessage, setWsMessage] = useState("暂时无消息");
  const [prompt, setPrompt] = useState("hi");
  const [aiResponse, setAiResponse] = useState("");

  const wsRef = useRef(null);

  const handleLogin = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "admin", password: "123456" }),
      });
      const data = await res.json();

      if (data.code === 0) {
        setToken(data.data.token);
        console.log("", data.data.token);
      }
    } catch (error) {
      console.error("登录失败", error);
    }
  };

  const connectWebSocket = () => {
    if (wsRef.current) return;

    const ws = new WebSocket(WS_BASE);

    ws.onopen = () => {
      console.log("成功连接到后端的 WebSocket 服务");
      ws.send("HelloServer");
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "system_alert") {
        setWsMessage(data.content);
      }
    };

    ws.onclose = () => console.log("websocket 连接已断开");
    ws.onerror = (err) => console.error("websocket 发生错误", err);

    wsRef.current = ws;
  };

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const askAI = async () => {
    setAiResponse("");
    try {
      const response = await fetch(`${API_BASE}/api/chat/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n\n").filter((line) => line.trim() !== "");

        for (const line of lines) {
          const text = line.replace(/^data: /, "");
          if (text === "[DONE]") {
            console.log("AI 回答完毕");
            return;
          }

          setAiResponse((prev) => prev + text);
        }
      }
    } catch (error) {
      console.error("AI 请求失败", error);
    }
  };

  return (
    <View>
      <Text>Taro 多端架构演示</Text>

      <View style={{}}>
        <Text>【模块 1: JWT 鉴权】</Text>
        <Button onClick={handleLogin}>点我模拟登录拿 Token</Button>
        <View
          style={{ marginTop: "5px", wordBreak: "break-all", color: "green" }}
        >
          {token ? `已获取 Token: ${token.substring(0, 30)}...` : "未登录"}
        </View>
      </View>

      <View>
        <Text></Text>
        <Button onClick={connectWebSocket}>建立长连接</Button>
        <View>后端实时推送: {wsMessage}</View>
      </View>

      <View>
        <Text></Text>
        <Input value={prompt} onInput={(e) => setPrompt(e.detail.value)} />
        <Button onClick={askAI}>发送</Button>
        <View>{aiResponse || "回答将在这里显示..."}</View>
      </View>
    </View>
  );
}
