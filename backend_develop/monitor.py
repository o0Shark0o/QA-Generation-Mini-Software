from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from typing import List, Dict, Any
from loguru import logger
from openai import OpenAI
import psutil
import time
import json
import re
import threading
import http.client

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------------------
#   共享存储（POST → GET SSE）
# ----------------------------
GLOBAL_TASK = {
    "chunks": None,
    "params": None,
    "ready": False,
}

# ======================================================
# 监控接口
# ======================================================

@app.get("/api/cpu")
def get_cpu():
    psutil.cpu_percent(interval=None)
    time.sleep(0.1)
    return {"cpu": psutil.cpu_percent(interval=None)}

@app.get("/api/memory")
def get_memory():
    return {"memory": psutil.virtual_memory().percent}


# ===========================
# API Key 使用量查询（ChatAnywhere）
# ===========================
TOTAL_BALANCE = 30.0
RECENT_BALANCE = 28.48


@app.post("/api/key-usage")
def key_usage(api_key: str = Form(...), hours: int = Form(10000)):
    """
    查询 ChatAnywhere API Key 的使用成本与剩余额度
    """
    conn = http.client.HTTPSConnection("api.chatanywhere.tech")

    payload = json.dumps({
        "model": "gpt-5-nano%",
        "hours": hours
    })

    headers = {
        'Authorization': api_key,
        'Content-Type': 'application/json'
    }

    conn.request("POST", "/v1/query/usage_details", payload, headers)
    res = conn.getresponse()
    data = res.read().decode("utf-8")

    try:
        records = json.loads(data)
    except:
        return {"error": "解析失败", "raw": data}

    # 计算总 cost
    used_cost = sum(float(item.get("cost", 0)) for item in records)

    remaining_cost = round(RECENT_BALANCE - used_cost, 4)
    percentage = max(0, min(100, remaining_cost / TOTAL_BALANCE * 100))

    return {
        "total_balance": TOTAL_BALANCE,
        "used_cost": round(used_cost, 4),
        "remaining_cost": round(remaining_cost, 4),
        "percentage": round(percentage, 2),
        "records": records
    }



# ======================================================
# 文本工具（保留你的原实现）
# ======================================================

class TextSplitter:
    COMMON_PUNCTUATIONS = ["，", "。", "？", "！", "；", ",", "?", "!", ";"]
    PUNC_PATTERN = f"[{''.join(COMMON_PUNCTUATIONS)}]"

    def __init__(self, max_characters: int, chunk_size: int, chunk_overlap: int):
        self.max_characters = max_characters
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.separators = ["\n\n", "\n"]

    @staticmethod
    def split_text_by_separator(text: str, separator: str):
        if text.startswith("\n\n") and separator == "\n":
            chunks = re.split(f"({separator})", text.strip())
            chunks[0] = f"\n\n{chunks[0]}"
        else:
            chunks = re.split(f"({separator})", text)
        new_chunks = [chunks[idx] + chunks[idx + 1] for idx in range(1, len(chunks), 2)]
        new_chunks = [chunks[0]] + new_chunks
        return [c for c in new_chunks if c.strip()]

    @staticmethod
    def split_sentences(chunk: str):
        sentences = re.split(TextSplitter.PUNC_PATTERN, chunk)
        delims = [s for s in chunk if s in TextSplitter.COMMON_PUNCTUATIONS]
        restored = []
        for c, d in zip(sentences[:-1], delims):
            restored.append(c + d)
        return restored + [sentences[-1]]

    def split_text(self, input_data: str):
        input_data = input_data[: self.max_characters]
        chunks = self.split_text_recursive(input_data, self.separators)
        merged = self.merge_chunks(chunks)
        merged = self.split_text_by_chunk_size(merged)
        return [c.strip() for c in merged if c.strip()]

    def split_text_recursive(self, text: str, seps):
        chunks = []
        sep = ""
        rest = []

        for i, s in enumerate(seps):
            s = re.escape(s)
            if re.search(s, text.strip()):
                sep = s
                rest = seps[i + 1 :]
                break

        if not sep:
            return [text]

        splitted = TextSplitter.split_text_by_separator(text, sep)
        for c in splitted:
            if len(c) <= self.chunk_size:
                chunks.append(c)
            else:
                if not rest:
                    chunks.append(c)
                else:
                    chunks.extend(self.split_text_recursive(c, rest))
        return chunks

    def merge_chunks(self, chunks):
        final = []
        i = 0
        while i < len(chunks):
            if len(chunks[i]) >= self.chunk_size:
                final.append(chunks[i])
                i += 1
                continue
            idxes = self.get_merge_idxes(i, chunks)
            merged = "".join(chunks[j] for j in idxes)
            final.append(merged)
            i = idxes[-1] + 1
        return final

    def get_merge_idxes(self, ci, chunks):
        from collections import deque

        idxes = deque([ci])
        left = ci - 1
        cur_len = len(chunks[ci])
        left_len = 0

        while left >= 0:
            left_len += len(chunks[left])
            if left_len > self.chunk_overlap or cur_len + left_len > self.chunk_size:
                left_len -= len(chunks[left])
                break
            idxes.appendleft(left)
            left -= 1

        cur_len += left_len
        right = ci + 1
        while right < len(chunks):
            cur_len += len(chunks[right])
            if cur_len > self.chunk_size:
                break
            idxes.append(right)
            right += 1

        return idxes

    def split_chunks(self, chunks):
        out = []
        for ck in chunks:
            if len(ck) <= self.chunk_size:
                out.append(ck)
            else:
                s = 0
                e = self.chunk_size
                while e < len(ck):
                    out.append(ck[s:e])
                    s += self.chunk_size - self.chunk_overlap
                    e = s + self.chunk_size
                out.append(ck[s:])
        return out

    def split_text_by_chunk_size(self, cs):
        out = []
        for chunk in cs:
            if len(chunk) <= self.chunk_size:
                out.append(chunk)
                continue
            sents = TextSplitter.split_sentences(chunk)
            merged = self.merge_chunks(sents)
            out.extend(self.split_chunks(merged))
        return out

def normalize_newlines(text):
    return re.sub(r"\n{2,}", "\n", text)

# ======================================================
# LLM 封装
# ======================================================

class QA_LLM:
    def __init__(self, key, url, model, max_questions):
        self.client = OpenAI(api_key=key, base_url=url)
        self.model = model
        self.max_questions = max_questions

    def generate_qa(self, chunk: str):
        PROMPT = f"""
你是一个高级阅读理解专家，请根据文本生成 1~{self.max_questions} 组问题与答案。

文本：
{chunk}

输出严格 JSON 格式，例如：
{{
  "问题1": "...",
  "答案1": "..."
}}
"""
        resp = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": PROMPT}],
            temperature=0.3,
        )

        content = resp.choices[0].message.content.strip()
        content = content.replace("```json", "").replace("```", "").strip()

        try:
            return json.loads(content)
        except:
            return {"error": "解析失败", "raw": content}

# ======================================================
# POST: 接受文件 + 切片 → 存入缓冲区
# ======================================================

@app.post("/api/qa-generate-sse")
def prepare_task(
    file: UploadFile = File(...),
    api_key: str = Form(...),
    base_url: str = Form(...),
    model: str = Form(...),
    max_chars: int = Form(50000),
    chunk_size: int = Form(800),
    chunk_overlap: int = Form(200),
    max_questions: int = Form(3),
):
    raw = file.file.read()
    try:
        text = raw.decode("utf-8")
    except:
        text = raw.decode("gbk", errors="ignore")

    splitter = TextSplitter(max_chars, chunk_size, chunk_overlap)
    chunks = splitter.split_text(text)
    chunks = [normalize_newlines(c) for c in chunks]

    GLOBAL_TASK["chunks"] = chunks
    GLOBAL_TASK["params"] = {
        "api_key": api_key,
        "base_url": base_url,
        "model": model,
        "max_questions": max_questions,
    }
    GLOBAL_TASK["ready"] = True

    return {"status": "ok", "total": len(chunks)}

# ======================================================
# GET: SSE 流式返回
# ======================================================

@app.get("/api/qa-generate-sse")
def stream_sse():
    def event_stream():
        while not GLOBAL_TASK["ready"]:
            time.sleep(0.1)

        chunks = GLOBAL_TASK["chunks"]
        params = GLOBAL_TASK["params"]
        total = len(chunks)

        yield f"data: {json.dumps({'type':'init','total':total})}\n\n"

        llm = QA_LLM(
            key=params["api_key"],
            url=params["base_url"],
            model=params["model"],
            max_questions=params["max_questions"],
        )

        start_time = time.time()

        for idx, ck in enumerate(chunks, start=1):
            t0 = time.time()
            qa = llm.generate_qa(ck)
            cost = round(time.time() - t0, 3)

            payload = {
                "type": "progress",
                "current": idx,
                "total": total,
                "qa": {"chunk": ck, **qa},
                "cost": cost,
            }
            yield f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"

        total_cost = round(time.time() - start_time, 3)
        yield f"data: {json.dumps({'type':'finished','total_cost':total_cost})}\n\n"

        GLOBAL_TASK["ready"] = False

    return StreamingResponse(event_stream(), media_type="text/event-stream")
