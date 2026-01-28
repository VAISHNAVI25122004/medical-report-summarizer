document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const inputText = document.getElementById('inputText');
    const summaryOutput = document.getElementById('summaryOutput');
    const btnSummarize = document.getElementById('btnSummarize');
    const btnClear = document.getElementById('btnClear');
    const btnCopy = document.getElementById('btnCopy');
    const btnDownload = document.getElementById('btnDownload');
    const inputWordCount = document.getElementById('inputWordCount');
    const outputWordCount = document.getElementById('outputWordCount');
    const themeToggle = document.getElementById('theme-toggle');
    const summaryLength = document.getElementById('summaryLength');
    const loadingIndicator = document.getElementById('loadingIndicator');

    // --- State ---
    let isDarkMode = localStorage.getItem('theme') === 'dark';

    // --- Initialization ---
    if (isDarkMode) {
        document.body.setAttribute('data-theme', 'dark');
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }

    // --- Event Listeners ---

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        isDarkMode = !isDarkMode;
        if (isDarkMode) {
            document.body.setAttribute('data-theme', 'dark');
            themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
            localStorage.setItem('theme', 'dark');
        } else {
            document.body.removeAttribute('data-theme');
            themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
            localStorage.setItem('theme', 'light');
        }
    });

    // Word Count Update
    inputText.addEventListener('input', () => {
        updateWordCount(inputText.value, inputWordCount);
    });

    // Clear Button
    btnClear.addEventListener('click', () => {
        inputText.value = '';
        summaryOutput.innerHTML = 'Your summary will appear here...';
        summaryOutput.classList.add('placeholder');
        updateWordCount('', inputWordCount);
        updateWordCount('', outputWordCount);
    });

    // Copy Button
    btnCopy.addEventListener('click', () => {
        if (summaryOutput.classList.contains('placeholder') || !summaryOutput.textContent) return;

        navigator.clipboard.writeText(summaryOutput.textContent).then(() => {
            const originalIcon = btnCopy.innerHTML;
            btnCopy.innerHTML = '<i class="fa-solid fa-check"></i>';
            setTimeout(() => {
                btnCopy.innerHTML = originalIcon;
            }, 2000);
        });
    });

    // Download Button
    btnDownload.addEventListener('click', () => {
        if (summaryOutput.classList.contains('placeholder') || !summaryOutput.textContent) return;

        const textToSave = summaryOutput.textContent;
        const blob = new Blob([textToSave], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'medical_summary.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    // Summarize Button
    btnSummarize.addEventListener('click', () => {
        const text = inputText.value.trim();

        if (!text) {
            alert('Please enter a medical report to summarize.');
            return;
        }

        // Show Loading
        btnSummarize.disabled = true;
        loadingIndicator.classList.remove('hidden');
        summaryOutput.innerHTML = '';

        // Simulate processing delay for realistic feel
        setTimeout(() => {
            const summary = generateSummary(text, summaryLength.value);

            // Display Result
            summaryOutput.classList.remove('placeholder');
            summaryOutput.textContent = summary;
            updateWordCount(summary, outputWordCount);

            // Hide Loading
            btnSummarize.disabled = false;
            loadingIndicator.classList.add('hidden');
        }, 1500);
    });


    // --- Helper Functions ---

    function updateWordCount(text, element) {
        const words = text.trim().split(/\s+/).filter(word => word.length > 0).length;
        element.textContent = `${words} word${words !== 1 ? 's' : ''}`;
    }

    function generateSummary(text, lengthMode) {
        // 1. Clean and split into sentences
        // Naive sentence splitting on . ! ?
        const sentences = text.match(/[^\.!\?]+[\.!\?]+/g) || [text];

        if (sentences.length <= 1) return text; // Too short to summarize

        // 2. Calculate Word Frequency (TF)
        const wordFreq = {};
        const stopWords = new Set(['the', 'is', 'in', 'and', 'to', 'of', 'a', 'for', 'on', 'with', 'as', 'by', 'at', 'an', 'be', 'this', 'that', 'it', 'from', 'or', 'are', 'was', 'were', 'but', 'not']);

        sentences.forEach(sentence => {
            const words = sentence.toLowerCase().match(/\b\w+\b/g) || [];
            words.forEach(word => {
                if (!stopWords.has(word) && word.length > 2) {
                    wordFreq[word] = (wordFreq[word] || 0) + 1;
                }
            });
        });

        // 3. Score Sentences
        const sentenceScores = sentences.map((sentence, index) => {
            const words = sentence.toLowerCase().match(/\b\w+\b/g) || [];
            let score = 0;
            words.forEach(word => {
                if (wordFreq[word]) {
                    score += wordFreq[word];
                }
            });

            // Boost first and last sentences as they often contain key info (intro/conclusion)
            if (index === 0) score *= 1.2;
            if (index === sentences.length - 1) score *= 1.2;

            // Normalize by length to avoid favoring only long sentences
            if (words.length > 0) {
                score = score / words.length;
            }

            return { sentence, score, index };
        });

        // 4. Sort and Select Top Sentences
        sentenceScores.sort((a, b) => b.score - a.score);

        let numSentences;
        switch (lengthMode) {
            case 'short':
                numSentences = Math.max(1, Math.ceil(sentences.length * 0.2)); // 20%
                if (numSentences > 3 && sentences.length > 10) numSentences = 3; // Hard cap for short
                break;
            case 'long':
                numSentences = Math.max(1, Math.ceil(sentences.length * 0.6)); // 60%
                break;
            case 'medium':
            default:
                numSentences = Math.max(1, Math.ceil(sentences.length * 0.4)); // 40%
        }

        const topSentences = sentenceScores.slice(0, numSentences);

        // 5. Reorder by original position to maintain flow
        topSentences.sort((a, b) => a.index - b.index);

        return topSentences.map(s => s.sentence.trim()).join(' ');
    }
});
