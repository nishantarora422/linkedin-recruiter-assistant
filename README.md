# ⚡ LinkedIn Recruiter AI Outreach Assistant

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge%20%7C%20Brave%20%7C%20Opera-informational)](https://github.com/nishantarora422/linkedin-recruiter-assistant)
[![Manifest Version](https://img.shields.io/badge/Manifest-v3-orange)](https://developer.chrome.com/docs/extensions/mv3/intro/)

An AI-powered, browser extension that reads a recruiter's LinkedIn profile, compares their hiring domain against your resume, and drafts high-impact, personalized InMail and DM messages in 1 click.

---

## 📌 Why this exists

Sending generic *"Hey, I came across your profile and I am interested in open roles"* messages yields less than a 5% response rate.

This assistant drafts **concise (<75 words), metric-backed notes** tailored specifically to what that recruiter hires for, with zero repetitive copy-pasting.

### Key Highlights:
- **Automatic Recruiter Context Extraction**: Reads the recruiter's name, headline, and current company directly from the active tab.
- **Resume Alignment**: Matches your actual projects and metrics to the recruiter's focus area.
- **Multiple Message Archetypes**:
  - **Direct & Metric-driven (<75 words)**: Skips generic pleasantries; hooks them with 1 specific relevant metric.
  - **Connection Request Note**: Strict 300-character limit compliance for connection invites.
  - **Warm & Conversational**: Low friction, approachable tone.
- **1-Click Insertion / Copy**: Paste directly into the open LinkedIn messaging dialog or copy to clipboard.
- **Safe & Terms-of-Service Friendly**: No bot automation, web scrapers, or headless browsers. Operates purely locally in your browser.
- **AI Models Supported**: **Google Gemini** (Gemini 2.5 Flash / Free tier) or **OpenAI (GPT-4o-mini)**.

---

## 🌐 Installation Instructions (Any Browser)

Because this extension uses **Manifest V3**, it works across all major Chromium browsers (**Google Chrome**, **Microsoft Edge**, **Brave**, **Opera**, and **Arc**).

### Step 1: Download or Clone the Repository
If you have Git installed:
```bash
git clone https://github.com/nishantarora422/linkedin-recruiter-assistant.git
```
*(Or click the green **Code** button on GitHub and choose **Download ZIP**, then extract the folder on your computer).*

---

### Step 2: Install into Your Browser

#### 🔷 Google Chrome / Arc / Brave
1. Open your browser and go to: `chrome://extensions` (or `brave://extensions` in Brave).
2. Look at the top-right corner and switch **Developer mode** to **ON**.
3. In the top-left corner, click the **Load unpacked** button.
4. Select the `linkedin-recruiter-assistant` folder (the folder containing `manifest.json`).
5. The extension is now installed! Pin it to your toolbar by clicking the puzzle icon in the top right.

#### 🔷 Microsoft Edge
1. Open Edge and navigate to: `edge://extensions`
2. In the left sidebar at the bottom, toggle **Developer mode** to **ON**.
3. Click the **Load unpacked** button at the top of the page.
4. Select the `linkedin-recruiter-assistant` folder.

#### 🔷 Opera / Opera GX
1. Open Opera and go to: `opera://extensions`
2. Toggle **Developer Mode** on the top-right.
3. Click **Load unpacked** and choose the `linkedin-recruiter-assistant` folder.

---

## ⚙️ Initial Setup (Takes 60 seconds)

1. Click the **Recruiter AI Outreach** icon in your browser toolbar to open the settings popup.
2. Select your preferred AI Provider:
   - **Google Gemini (Recommended - Free)**: Get an API key in 30 seconds at [Google AI Studio](https://aistudio.google.com/).
   - **OpenAI**: Use your API key from [platform.openai.com](https://platform.openai.com/).
3. Fill in your career background:
   - **Target Job Title / Roles**: (e.g. `Senior Backend Engineer`, `Full-Stack Developer`, `AI/ML Engineer`)
   - **Your Resume & Key Achievements**: Paste 3–5 bullet points summarizing your core tech stack and 1-2 measurable wins (e.g., *"Scaled payment microservices handling 2M+ requests/day in Go; reduced AWS compute cost by 30%"*).
   - **Portfolio / Resume Link** *(Optional)*: Link to your GitHub, portfolio, or public resume Google Drive link.
4. Click **Save Settings**. (Your API key and profile are saved locally in your browser storage only).

---

## 🚀 How to Use on LinkedIn

1. Go to any recruiter or hiring manager's profile on [LinkedIn](https://www.linkedin.com).
2. Look at the bottom-right corner of your screen: you will see a floating blue button called **"Draft Recruiter DM"**.
3. Click it to open the outreach panel:
   - It will automatically display the recruiter's name and company.
   - Choose your tone (*Direct*, *Warm*, or *InMail / Connection Request Note*).
4. Click **✨ Generate Tailored Message**.
5. Once generated:
   - Click **💬 Paste to LinkedIn Chat** to insert the text straight into your open message dialog, or
   - Click **📋 Copy Message** to paste it manually.

---

## 🔒 Privacy & Security

- **No Remote Servers**: This extension does not have an external analytics or tracking server.
- **Local Storage**: Your API key and resume details stay securely inside your browser's `chrome.storage.local`.
- **Direct API Communication**: Prompts are sent directly from your browser to Google Gemini or OpenAI APIs over encrypted HTTPS.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
