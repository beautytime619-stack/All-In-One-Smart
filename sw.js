async function handleChatSubmit(e) {
      e.preventDefault();
      if (state.isGenerating) return;

      const input = document.getElementById('chat-input');
      const sendBtn = document.getElementById('chat-send-btn');
      if (!input) return;

      const text = input.value.trim();
      if (!text) return;

      const historySnapshot = state.chatHistory.slice(-8);

      state.chatHistory.push({ role: 'user', text });
      input.value = '';
      autoResizeTextarea(input);
      state.isGenerating = true;
      if (sendBtn) sendBtn.disabled = true;
      saveChat();
      renderChat();

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: historySnapshot,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || `Request failed (${response.status})`);
        }

        state.chatHistory.push({
          role: 'assistant',
          text: data.reply || 'I could not generate a response right now.',
        });
      } catch (err) {
        state.chatHistory.push({
          role: 'assistant',
          text: `Could not reach assistant: ${err?.message || 'Network error'}`,
        });
      } finally {
        state.isGenerating = false;
        if (sendBtn) sendBtn.disabled = false;
        saveChat();
        renderChat();
      }
    }
