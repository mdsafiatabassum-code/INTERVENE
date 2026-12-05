# 🛡️ INTERVENE

### Detect Manipulation. Break the Pressure. Protect Yourself.

**INTERVENE** is an AI-powered scam detection and psychological fraud intervention platform. It helps people recognise a scam, understand how the scammer is manipulating their emotions, and take safe action before they lose money, personal information or control.

Built for **PromptWars × Quad Bengaluru** (Hack2Skill · Google for Developers · Quad AI), challenge **Fraud Shield: Fighting AI-Powered Scams**.

| | |
|---|---|
| 💻 **Repository** |[ (https://github.com/mdsafiatabassum-code/INTERVENE)` |
| 💼 **LinkedIn post** | www.linkedin.com/in/mohammed-safia-tabassum-b93537384 |

---

## 📌 Overview

Most scam tools stop at a label: *"suspicious"*. But a person on a call with a fake "CBI officer" does not need a label. They need someone to break the pressure.

INTERVENE follows three stages:

> **DETECT → EXPLAIN → INTERVENE**

1. **Detect:** analyses suspicious messages, conversations, transcripts and supported audio inputs for scam indicators.
2. **Explain:** shows what the scammer wants the victim to believe, feel and do, and which psychological tactic is being used.
3. **Intervene:** gives calm, practical steps so the person can safely disengage.

## ⚠️ The problem

Scams in India no longer look like scams: a call from "the police", a message from "your bank", a voice that sounds like someone you love. Every scam has two stages:

- **The approach:** a call, SMS, WhatsApp message, video call, email, fake website or ad, posing as police, a bank, a courier, an employer or a family member.
- **The hook:** trust and panic through official-sounding names, AI-generated voices and faces, threats, deadlines, and pressure to stay on the line and keep it secret.

The victims are often elderly parents, first-time smartphone users, students and job seekers, who are scared, rushed and alone at the moment it matters.

## 💡 Our solution

INTERVENE targets **the hook**. It works in the moment pressure is applied, and focuses on the *manipulation* rather than only the *content*. By naming fear, urgency, fake authority, isolation and financial pressure as they happen, it helps people regain the calm they need to make a safe decision.

## ⚙️ How INTERVENE works

```mermaid
flowchart LR
  A[Suspicious message, transcript or audio] --> B[AI scam analysis]
  B --> C[Manipulation tactics identified]
  C --> D[Trust Gap Analysis]
  D --> E{High risk?}
  E -->|Yes| F[Panic Break + 30-Second Escape Plan]
  E -->|No| G[Explanation + safer next steps]
  F --> H[Safe Response Generator]
  G --> H
  H --> I[Incident History + Safety Center]
```

## ✨ Key features

| # | Feature | What it does |
|---|---|---|
| 1 | **AI Scam Analysis** | Analyses suspicious messages, conversation transcripts and supported audio inputs |
| 2 | **Psychological Manipulation Intelligence** | Identifies fear, urgency, authority impersonation, emotional coercion, isolation and financial pressure |
| 3 | **Panic Break** | A focused, distraction-free intervention screen when a high-risk interaction is detected |
| 4 | **30-Second Escape Plan** | Immediate, actionable safety instructions the user can follow right away |
| 5 | **Safe Response Generator** | Generates calm, assertive replies to suspicious communications |
| 6 | **Trust Gap Analysis** | Highlights suspicious claims, missing verification and safer actions |
| 7 | **Family Verification Mode** | Encourages independent verification of emergency claims through trusted contacts |
| 8 | **Scam Conversation Replay** | Shows how manipulation tactics develop across a conversation |
| 9 | **Interactive Scam Simulator** | Teaches scam techniques through fictional, interactive scenarios |
| 10 | **Incident History** | Lets users review earlier analyses |
| 11 | **Safety Center** | Fraud-prevention guidance and relevant cybercrime reporting resources |

> 📝 *Maintainer note: delete any row above for a feature that is not in the deployed build, or move it to [Future enhancements](#-future-enhancements).*

## 🆚 What makes INTERVENE different

| Typical scam checker | INTERVENE |
|---|---|
| Labels content as safe or unsafe | Explains **how** the person is being manipulated |
| Focuses on the message | Focuses on the **person under pressure** |
| Ends at a warning | Continues with an escape plan and a safe reply |
| Static advice | Interactive simulator and conversation replay for learning |
| Treats each scan alone | Trust gap analysis plus family verification, so the user is not alone |

## 🧰 Technology stack

> ⚠️ This list must match the real code. Fill each row from `package.json` and the source tree, and remove anything that is not used. Nothing here is assumed.

| Layer | Technology |
|---|---|
| Front end | `[CONFIRM: framework / language / build tool / styling]` |
| AI model | `[CONFIRM: e.g. Google Gemini API, and which model]` |
| Audio input | `[CONFIRM: browser speech recognition, an API, or file upload; remove if not implemented]` |
| Back end / API layer | `[CONFIRM: serverless function, server, or none (client-side calls)]` |
| Data storage | `[CONFIRM: e.g. browser storage for Incident History, or none]` |
| Hosting | `[CONFIRM]` |

## 🏗️ System architecture

```mermaid
flowchart TB
  subgraph Client
    UI[User interface]
    HIST[Incident History]
  end
  subgraph AI
    LLM[AI model: scam and manipulation analysis]
  end
  UI -->|input text / transcript / audio| LLM
  LLM -->|structured analysis| UI
  UI --> HIST
```

*Update this diagram if your build adds a back end, database or other services.*

## 🧭 Step-by-step user journey

1. **Input:** the user pastes a message or transcript, or provides supported audio.
2. **Detect:** INTERVENE analyses it for scam indicators.
3. **Explain:** it shows the manipulation tactics in use and what the scammer wants the user to believe, feel and do.
4. **Trust gap:** it lists the unverified claims and what should be checked independently.
5. **Intervene:** if risk is high, **Panic Break** opens with the **30-Second Escape Plan**.
6. **Respond safely:** the user can generate a calm reply, or verify through a trusted contact with **Family Verification Mode**.
7. **Learn and report:** the user can replay the conversation, try the simulator, review Incident History and use the Safety Center to report to the cybercrime helpline.

## 🌍 Use cases

- A parent receives a call from a "police officer" threatening a "digital arrest".
- A student gets a job offer asking for a registration fee.
- A family member gets a "relative in trouble" message demanding urgent money.
- A user gets a KYC or courier message with a deadline and a link.
- Families and community groups use the simulator to practise before a real scam happens.

## 🔒 Privacy and security

- API keys are never committed to the repository. Use environment variables only (see below).
- Inputs may contain sensitive information. Avoid sharing OTPs, PINs, passwords or card numbers with any tool, including this one.
- Incident History storage: `[CONFIRM: stored only in the user's browser / not stored / other]`.
- Data sent to the AI provider: `[CONFIRM and state clearly what is sent]`.
- The Simulator uses fictional scenarios only.

## 🚀 Installation and setup

> The commands below are the common defaults. **Check the `scripts` section of your `package.json` and correct them if they differ.**

**Prerequisites**

- Node.js `[CONFIRM version]` and npm
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) `[CONFIRM if Gemini is used]`

**Clone and install**

```bash
git clone [ADD GITHUB URL]
cd intervene
npm install
```

**Environment variables**

Create a `.env` file in the project root (never commit it):

| Variable | Purpose |
|---|---|
| `[CONFIRM: e.g. GEMINI_API_KEY]` | API key for the AI model |

**Run locally**

```bash
npm run dev
```

**Build and deploy**

```bash
npm run build
```

Deploy to `[CONFIRM host]` and add the same environment variables in the host's settings.

## 🏆 Hackathon information

| | |
|---|---|
| **Event** | PromptWars × Quad Bengaluru |
| **Organisers** | Hack2Skill · Google for Developers · Quad AI |
| **Challenge** | Fraud Shield: Fighting AI-Powered Scams |
| **Date** | 5 December 2026 |
| **Format** | Solo, 3 hours, AI tools allowed |
| **Built by** | `[ADD YOUR NAME]` |

## 🔮 Future enhancements

*Anything not implemented in the current build belongs here.*

- Real-time call audio analysis
- Support for Hindi, Kannada and other Indian languages
- WhatsApp forwarding so families can check messages instantly
- Detection of fake websites, ads and payment links
- Voice-clone awareness checks
- Optional trusted-contact alerts
- Evaluation against real scam datasets to measure accuracy

## ⚖️ Disclaimer

INTERVENE provides educational guidance, not legal, financial or law-enforcement advice. AI analysis can be wrong. It does not guarantee detection of every scam or protection from fraud. If you believe you are being scammed, stop engaging, contact your bank using the number on your card, and report it to the **National Cyber Crime Helpline 1930** or at [cybercrime.gov.in](https://cybercrime.gov.in).

## 🌟 Project vision

Scammers succeed by taking away a person's time, calm and trust in the people around them. INTERVENE aims to give those back: to make the manipulation visible, the next safe step obvious, and the people who care about you easy to reach.

**INTERVENE is not just another scam detector. It helps people regain control before scammers succeed.**

*Detect Manipulation. Break the Pressure. Protect Yourself.*
