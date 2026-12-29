const chat = document.getElementById("chat");
const form = document.getElementById("form");
const input = document.getElementById("input");
const fileInput = document.getElementById("file-input");
const uploadBtn = document.getElementById("upload-btn");
const previewBar = document.getElementById("preview-bar");
const previewImg = document.getElementById("preview-img");
const removeImgBtn = document.getElementById("remove-img");
const sidebar = document.getElementById("sidebar");
const toggleSidebarBtn = document.getElementById("toggle-sidebar");
const newChatBtn = document.getElementById("new-chat-btn");
const historyList = document.getElementById("history-list");
const micBtn = document.getElementById("mic-btn");

const CODE_FENCE = String.fromCharCode(96, 96, 96);

let selectedImage = null;
let sessions = JSON.parse(localStorage.getItem("kural_scrolls") || "[]");
let currentSessionId = null;

toggleSidebarBtn.onclick = () => sidebar.classList.toggle("collapsed");
const closeSidebarBtn = document.getElementById("close-sidebar-btn");
if (closeSidebarBtn) {
    closeSidebarBtn.onclick = () => sidebar.classList.add("collapsed");
}

// Also close sidebar on mobile when tapping anywhere on the chat area
chat.onclick = () => {
    if (window.innerWidth <= 768 && !sidebar.classList.contains("collapsed")) {
        sidebar.classList.add("collapsed");
    }
};


// Voice Input (Speech-to-Text)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;

    micBtn.onclick = () => {
        if (micBtn.classList.contains("recording")) {
            recognition.stop();
        } else {
            window.speechSynthesis.cancel();
            recognition.start();
        }
    };

    recognition.onstart = () => {
        micBtn.classList.add("recording");
        input.placeholder = "Listening... Speak now 🎙️";
    };

    recognition.onresult = (event) => {
        const transcript = event.results.item(0).item(0).transcript;
        input.value = transcript;
    };

    recognition.onend = () => {
        micBtn.classList.remove("recording");
        input.placeholder = "எழுதுக... (Inscribe or speak your message...)";
    };

    recognition.onerror = () => {
        micBtn.classList.remove("recording");
        input.placeholder = "Mic unavailable—please type your message.";
    };
} else {
    micBtn.style.display = "none";
}

// Voice Output (Text-to-Speech)
function addSpeakButton(bubble, rawText) {
    if (!("speechSynthesis" in window)) return;
    const oldBtn = bubble.querySelector(".speak-btn");
    if (oldBtn) oldBtn.remove();

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "speak-btn";
    btn.textContent = "🔊 Listen";

    btn.onclick = () => {
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            btn.textContent = "🔊 Listen";
            return;
        }
        const cleanText = rawText.replace(/[*#`]/g, "");
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = "en-IN";
        utterance.rate = 1.0;
        utterance.onend = () => (btn.textContent = "🔊 Listen");
        btn.textContent = "⏹️ Stop";
        window.speechSynthesis.speak(utterance);
    };

    bubble.appendChild(btn);
}

function saveSessions() {
    localStorage.setItem("kural_scrolls", JSON.stringify(sessions));
    renderSidebar();
}

function renderWelcomeMessage() {
    chat.innerHTML = `
    <div class="msg bot">
      <p><strong>வணக்கம்! (Vanakkam!) 📜</strong></p>
      <p>I am <strong>KuraL</strong>, inscribed upon this digital Olaichuvadi. Etch your question below with the Ezhuthaani, speak via the mic, or attach an image from your gallery.</p>
    </div>
  `;
}

function createNewSession() {
    const newSession = {
        id: Date.now().toString(),
        title: "New Scroll",
        messages: []

    };
    sessions.unshift(newSession);
    currentSessionId = newSession.id;
    saveSessions();
    renderWelcomeMessage();
    if (window.innerWidth <= 768) {
        sidebar.classList.add("collapsed");
    }

}

function loadSession(id) {
    const session = sessions.find((s) => s.id === id);
    if (!session) return;
    currentSessionId = id;
    renderWelcomeMessage();

    session.messages.forEach((m) => {
        const div = document.createElement("div");
        div.className = "msg " + (m.role === "user" ? "user" : "bot");
        if (m.imagePreview) {
            const img = document.createElement("img");
            img.src = m.imagePreview;
            div.appendChild(img);
        }
        if (m.role === "user") {
            const p = document.createElement("div");
            p.textContent = m.text;
            div.appendChild(p);
        } else {
            formatReply(div, m.text);
            addSpeakButton(div, m.text);
        }
        chat.appendChild(div);
    });
    if (window.innerWidth <= 768) {
        sidebar.classList.add("collapsed");
    }

    chat.scrollTop = chat.scrollHeight;
    renderSidebar();
}

function deleteSession(id, event) {
    event.stopPropagation();
    sessions = sessions.filter((s) => s.id !== id);
    if (currentSessionId === id) {
        if (sessions.length > 0) {
            loadSession(sessions.at(0).id);
        } else {
            createNewSession();
        }
    }
    saveSessions();
}

function renderSidebar() {
    historyList.innerHTML = "";
    sessions.forEach((s) => {
        const item = document.createElement("div");
        item.className = "history-item" + (s.id === currentSessionId ? " active" : "");
        item.onclick = () => loadSession(s.id);

        const titleSpan = document.createElement("span");
        titleSpan.className = "history-item-title";
        titleSpan.textContent = "📜 " + s.title;

        const delBtn = document.createElement("button");
        delBtn.className = "delete-chat-btn";
        delBtn.textContent = "✕";
        delBtn.title = "Delete scroll";
        delBtn.onclick = (e) => deleteSession(s.id, e);

        item.appendChild(titleSpan);
        item.appendChild(delBtn);
        historyList.appendChild(item);
    });
}

newChatBtn.onclick = createNewSession;

uploadBtn.onclick = () => fileInput.click();

fileInput.onchange = () => {
    const file = fileInput.files.item(0);
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
        const dataUrl = reader.result;
        const commaIndex = dataUrl.indexOf(",");
        previewImg.src = dataUrl;
        previewBar.style.display = "flex";
        selectedImage = {
            data: dataUrl.slice(commaIndex + 1),
            mimeType: file.type,
            preview: dataUrl
        };
    };
    reader.readAsDataURL(file);
};

removeImgBtn.onclick = () => {
    selectedImage = null;
    fileInput.value = "";
    previewBar.style.display = "none";
};

function formatReply(bubble, rawText) {
    bubble.innerHTML = "";
    const parts = rawText.split(CODE_FENCE);

    parts.forEach((part, index) => {
        if (index % 2 === 1) {
            const lines = part.split("\n");
            if (lines.length > 1 && lines.at(0).trim().length < 15) {
                lines.shift();
            }
            const cleanCode = lines.join("\n").trim();

            const codeBox = document.createElement("div");
            codeBox.className = "code-box";
            codeBox.textContent = cleanCode;

            const copyBtn = document.createElement("button");
            copyBtn.className = "copy-code-btn";
            copyBtn.textContent = "Copy";
            copyBtn.onclick = () => {
                navigator.clipboard.writeText(cleanCode);
                copyBtn.textContent = "Copied! ✓";
                setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
            };

            codeBox.appendChild(copyBtn);
            bubble.appendChild(codeBox);
        } else if (part.trim()) {
            const textDiv = document.createElement("div");
            textDiv.style.whiteSpace = "pre-wrap";
            const segments = part.split("**");
            segments.forEach((seg, i) => {
                if (i % 2 === 1) {
                    const strong = document.createElement("strong");
                    strong.textContent = seg;
                    textDiv.appendChild(strong);
                } else {
                    textDiv.appendChild(document.createTextNode(seg));
                }
            });
            bubble.appendChild(textDiv);
        }
    });
}

form.onsubmit = async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text && !selectedImage) return;

    const currentSession = sessions.find((s) => s.id === currentSessionId);

    if (currentSession.messages.length === 0) {
        currentSession.title = text ? text.slice(0, 26) : "Image Scroll";
    }

    const userDiv = document.createElement("div");
    userDiv.className = "msg user";
    if (selectedImage) {
        const img = document.createElement("img");
        img.src = selectedImage.preview;
        userDiv.appendChild(img);
    }
    if (text) {
        const p = document.createElement("div");
        p.textContent = text;
        userDiv.appendChild(p);
    }
    chat.appendChild(userDiv);

    const apiHistory = currentSession.messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }]
    }));

    const userPromptText = text || "What is in this picture?";
    const payload = {
        message: userPromptText,
        image: selectedImage ? { data: selectedImage.data, mimeType: selectedImage.mimeType } : null,
        history: apiHistory
    };

    currentSession.messages.push({
        role: "user",
        text: userPromptText,
        imagePreview: selectedImage ? selectedImage.preview : null
    });
    saveSessions();

    input.value = "";
    selectedImage = null;
    fileInput.value = "";
    previewBar.style.display = "none";

    const typingDiv = document.createElement("div");
    typingDiv.className = "msg bot";
    typingDiv.textContent = "எழுதுகிறேன்... (Inscribing counsel...) ✒️";
    chat.appendChild(typingDiv);
    chat.scrollTop = chat.scrollHeight;

    try {
        const res = await fetch("/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error("Server error");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let fullReply = "";

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            fullReply += decoder.decode(value, { stream: true });
            formatReply(typingDiv, fullReply);
            chat.scrollTop = chat.scrollHeight;
        }

        addSpeakButton(typingDiv, fullReply);

        currentSession.messages.push({
            role: "model",
            text: fullReply
        });
        saveSessions();
    } catch (err) {
        typingDiv.textContent = "Connection error—please make sure server.mjs is running in the terminal!";
    }
    chat.scrollTop = chat.scrollHeight;
};

if (sessions.length > 0) {
    loadSession(sessions.at(0).id);
} else {
    createNewSession();
}
