// Modal functions to replace alert()
const modal = document.getElementById('modal');
const modalText = document.getElementById('modal-text');
const modalCloseBtn = document.getElementById('modal-close-btn');

function showAlert(message) {
    modalText.textContent = message;
    modal.classList.remove('hidden');
}

modalCloseBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
});

// Chatbot logic
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const messagesDiv = document.getElementById('messages');
const creativeBtn = document.getElementById('creativeBtn');
const imageUpload = document.getElementById('imageUpload');

// Paste your new API key here.
const apiKey = "add your key here ";
const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
const visionUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

async function fetchWithRetry(url, options, retries = 3) {
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            if (response.status === 401) {
                showAlert("Authentication failed. Please check your API key.");
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        if (retries > 0) {
            console.warn(`Fetch failed, retrying... (${retries} retries left)`);
            await new Promise(res => setTimeout(res, 2000));
            return fetchWithRetry(url, options, retries - 1);
        } else {
            console.error("Fetch failed after multiple retries:", error);
            showAlert("Failed to get a response. Please check your network and try again.");
            throw error;
        }
    }
}

function addMessage(content, isUser = false) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('p-3', 'rounded-xl', 'max-w-[75%]', 'mb-2', 'break-words', 'chat-bubble');

    if (typeof content === 'string') {
        messageDiv.textContent = content;
    } else if (content instanceof Blob) {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(content);
        img.classList.add('rounded-lg', 'max-w-full');
        messageDiv.appendChild(img);
    }

    if (isUser) {
        messageDiv.classList.add('bg-cyan-600', 'text-white', 'self-end');
    } else {
        messageDiv.classList.add('bg-gray-700', 'text-gray-200', 'self-start');
    }
    messagesDiv.prepend(messageDiv);
}

async function sendMessage() {
    const prompt = userInput.value.trim();
    if (prompt === "") return;

    addMessage(prompt, true);
    userInput.value = "";
    
    const payload = {
        contents: [{
            parts: [{
                text: prompt
            }]
        }]
    };

    const options = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    };

    try {
        const result = await fetchWithRetry(apiUrl, options);
        const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
            addMessage(text, false);
        } else {
            showAlert("An error occurred with the AI response. Please try again.");
        }
    } catch (e) {
        // The showAlert is already handled by fetchWithRetry
    }
}

async function analyzeImage(file) {
    if (!file) {
        showAlert("Please select an image to analyze.");
        return;
    }

    addMessage(file, true);

    const reader = new FileReader();
    reader.onload = async (event) => {
        const base64Image = event.target.result.split(',')[1];
        
        const payload = {
            contents: [{
                parts: [{
                    text: "What's in this image?"
                }, {
                    inlineData: {
                        mimeType: file.type,
                        data: base64Image
                    }
                }]
            }]
        };

        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        };

        try {
            const result = await fetchWithRetry(visionUrl, options);
            const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) {
                addMessage(text, false);
            } else {
                showAlert("An error occurred with the AI response. Please try again.");
            }
        } catch (e) {
            // The showAlert is already handled by fetchWithRetry
        }
    };
    reader.readAsDataURL(file);
}

async function createStory() {
    const messages = Array.from(messagesDiv.children).map(child => child.textContent).reverse();
    
    const conversationHistory = messages.map(msg => ({
        role: "user",
        parts: [{
            text: msg
        }]
    }));
    
    const creativePrompt = {
        role: "user",
        parts: [{
            text: "Based on the conversation, write a short, imaginative story. Be creative and surprising."
        }]
    };

    const payload = {
        contents: [creativePrompt, ...conversationHistory]
    };
    
    const options = {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    };

    addMessage("Generating a creative story...", false);

    try {
        const result = await fetchWithRetry(apiUrl, options);
        const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
            addMessage(text, false);
        } else {
            showAlert("An error occurred with the AI response. Please try again.");
        }
    } catch (e) {
        // The showAlert is already handled by fetchWithRetry
    }
}

sendBtn.addEventListener('click', sendMessage);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

creativeBtn.addEventListener('click', createStory);
imageUpload.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) {
        analyzeImage(file);
    }
});
