import type { SimulatorScenario } from '../types.ts';

export interface SampleConversation {
  id: string;
  label: string;
  channel: string;
  isFictionalDemo: boolean;
  transcript: string;
}

export const DEMO_CONVERSATIONS: SampleConversation[] = [
  {
    id: 'demo-digital-arrest',
    label: 'Fictional Demo: Digital Arrest Call',
    channel: 'Voice Call Transcript',
    isFictionalDemo: true,
    transcript:
      'Hello, this is an officer from the cybercrime department. Your Aadhaar has been linked to illegal activity. Your account will be frozen today. You must transfer your funds to a secure verification account immediately. Do not disconnect this call or tell anyone.',
  },
  {
    id: 'demo-bank-kyc',
    label: 'Fictional Sample: Bank KYC SMS',
    channel: 'SMS / WhatsApp',
    isFictionalDemo: true,
    transcript:
      'URGENT NOTICE: Your bank KYC has expired and your debit card will be blocked within 2 hours. Update immediately via http://verify-kyc-desk-example.invalid or share the 6-digit OTP sent to your phone with our verification officer.',
  },
  {
    id: 'demo-family-emergency',
    label: 'Fictional Sample: Family Impersonation',
    channel: 'Unknown Number Chat',
    isFictionalDemo: true,
    transcript:
      'Mom please help, my phone broke and I am calling from my friend’s number. I got into a small accident and the clinic needs Rs. 28,000 right now before they treat me. Please send it to this UPI ID immediately and do not call dad or anyone else, I don’t want them to worry.',
  },
  {
    id: 'demo-benign-urgent',
    label: 'Fictional Sample: Normal Urgent Message',
    channel: 'Workplace Chat',
    isFictionalDemo: true,
    transcript:
      'Hi, sorry for the rush — the client moved our review meeting up to 3:30 PM today. Could you please send me the updated quarterly slides on our shared Drive folder when you get a free 5 minutes? Let me know if you need a hand.',
  },
];

export const SIMULATOR_SCENARIOS: SimulatorScenario[] = [
  {
    id: 'sim-digital-arrest',
    category: 'Digital Arrest Scam',
    title: 'The "Cybercrime Warrant" Video Call',
    difficulty: 'Beginner',
    channel: 'Unknown Video Call',
    fictionalCaller: 'Fictional Character: "Inspector R. Sharma, Central Cyber Unit"',
    setup:
      'You receive an unexpected video call from someone wearing a uniform-style shirt in front of an official-looking banner. They say a parcel in your name contained illegal items and a "digital arrest" case has been opened.',
    messages: [
      {
        id: 'm1',
        speaker: 'Caller (Fictional)',
        text: 'We have your Aadhaar details on an international narcotics parcel. A warrant is already issued.',
        isSuspicious: true,
        tactic: 'Authority & Fear',
        explanation:
          'Creates sudden shock using government identity numbers and criminal threats.',
      },
      {
        id: 'm2',
        speaker: 'Caller (Fictional)',
        text: 'You must stay on this video call with your door locked and not speak to family, or police will arrive in 30 minutes.',
        isSuspicious: true,
        tactic: 'Isolation & Artificial Urgency',
        explanation:
          'Stops you from checking with family or calling an official helpline.',
      },
      {
        id: 'm3',
        speaker: 'Caller (Fictional)',
        text: 'To prove your money is clean, transfer your savings to this RBI audit account for 2 hours. It will be refunded after clearance.',
        isSuspicious: true,
        tactic: 'Financial Coercion',
        explanation:
          'No real police agency or RBI asks citizens to transfer savings to "prove innocence".',
      },
    ],
    question: 'What is the biggest warning sign exposing this call as manipulation?',
    options: [
      {
        id: 'a',
        label: 'Legitimate police conduct "digital arrests" and verify innocence via bank transfers.',
        isCorrect: false,
      },
      {
        id: 'b',
        label: 'They isolate you from family, threaten instant arrest, and demand a money transfer.',
        isCorrect: true,
      },
      {
        id: 'c',
        label: 'Video calls from unknown numbers are always harmless if they show an ID card.',
        isCorrect: false,
      },
    ],
    correctInterpretation:
      'This is a classic "Digital Arrest" impersonation script. Indian law enforcement never conducts arrests over video calls or demands money transfers for verification.',
    psychologicalTactic: 'Authority Impersonation + Fear + Isolation',
    redFlags: [
      'Demanding secrecy ("do not tell family or disconnect")',
      'Threatening immediate arrest unless money is moved',
      'Asking for funds to be transferred to a "safe / audit account"',
    ],
    safeResponse:
      'I am disconnecting this call now and will verify directly at my local police station or by dialing 1930.',
    explanation:
      'Scammers keep victims on live video so panic prevents them from calling a trusted relative or checking official channels. Hanging up breaks the spell immediately.',
  },
  {
    id: 'sim-bank-kyc',
    category: 'Fake Bank KYC',
    title: 'Two-Hour Account Freeze Alert',
    difficulty: 'Beginner',
    channel: 'SMS & Follow-up Call',
    fictionalCaller: 'Fictional Sender: "Apex Bank KYC Desk"',
    setup:
      'A text message warns your savings account will be frozen tonight due to incomplete KYC. When you call the number in the SMS, a polite agent offers to help you finish it in 2 minutes.',
    messages: [
      {
        id: 'm1',
        speaker: 'Message (Fictional)',
        text: 'Dear Customer, your KYC is pending. Account will be suspended today at 6 PM.',
        isSuspicious: true,
        tactic: 'Artificial Urgency',
        explanation:
          'Banks give advance formal notice and never force same-hour account suspension over a random SMS link.',
      },
      {
        id: 'm2',
        speaker: 'Agent (Fictional)',
        text: 'I have sent a 6-digit verification code to confirm it is you. Please read it aloud and install QuickSupport so I can update your profile.',
        isSuspicious: true,
        tactic: 'Credential & Remote-Access Coercion',
        explanation:
          'OTPs authorize transactions or logins, and screen-sharing apps let scammers control your phone.',
      },
    ],
    question: 'What should you do when an "agent" asks for an OTP or screen-sharing app to update KYC?',
    options: [
      {
        id: 'a',
        label: 'Read only the first 3 digits of the OTP to be cautious.',
        isCorrect: false,
      },
      {
        id: 'b',
        label: 'Refuse immediately, never install remote-access apps, and check your official bank app or card number.',
        isCorrect: true,
      },
      {
        id: 'c',
        label: 'Follow their instructions quickly so your salary is not frozen.',
        isCorrect: false,
      },
    ],
    correctInterpretation:
      'Never share an OTP or install screen-sharing software for KYC. Use only your bank’s official app, branch, or the customer care number printed on your physical card.',
    psychologicalTactic: 'Urgency + Helpful Authority',
    redFlags: [
      'Short deadline ("suspended today at 6 PM")',
      'Requesting a 6-digit OTP to "verify" you',
      'Asking to install remote-access software (AnyDesk / QuickSupport)',
    ],
    safeResponse:
      'I never share OTPs or install screen-sharing apps. I will check my KYC status in my official bank branch or app.',
    explanation:
      'Even a polite, calm agent is dangerous if they ask for an OTP or remote screen control. Always verify independently.',
  },
  {
    id: 'sim-courier',
    category: 'Courier Scam',
    title: 'Unclaimed Customs Parcel Fee',
    difficulty: 'Intermediate',
    channel: 'Automated Call → Agent',
    fictionalCaller: 'Fictional Caller: "SwiftPort Express Customs Desk"',
    setup:
      'An automated voice message says a high-value international parcel in your name is held at customs and tells you to press 1 to speak to an officer.',
    messages: [
      {
        id: 'm1',
        speaker: 'Agent (Fictional)',
        text: 'A package sent using your phone number contains five passports and expired medicine. If you did not send it, your identity is compromised.',
        isSuspicious: true,
        tactic: 'Fear & Shock Framing',
        explanation:
          'Blames you for illegal items you never sent so you feel desperate to clear your name.',
      },
      {
        id: 'm2',
        speaker: 'Agent (Fictional)',
        text: 'Press 9 now and I will transfer your call directly to the Mumbai Narcotics officer so you can file an instant clearance deposit.',
        isSuspicious: true,
        tactic: 'Fake Escalation Chain',
        explanation:
          'Passing a victim from a "courier agent" to a "police officer" on the same call is a staged script.',
      },
    ],
    question: 'Why does the courier caller offer to transfer you directly to a police officer?',
    options: [
      {
        id: 'a',
        label: 'Courier companies have direct internal hotlines to narcotics officers.',
        isCorrect: false,
      },
      {
        id: 'b',
        label: 'It is a staged handoff to keep you inside their controlled story instead of letting you hang up.',
        isCorrect: true,
      },
      {
        id: 'c',
        label: 'You must pay a clearance fee first before asking questions.',
        isCorrect: false,
      },
    ],
    correctInterpretation:
      'Real courier companies cannot transfer you to police departments, and they never ask for "clearance deposits" to prove you did not send a parcel.',
    psychologicalTactic: 'Shock + Staged Authority Handoff',
    redFlags: [
      'Unsolicited parcel with dramatic illegal contents',
      'Same-call transfer from courier staff to "police"',
      'Demand for a refundable "clearance deposit"',
    ],
    safeResponse:
      'I did not send any parcel. I am hanging up and will contact the courier company directly using their official website if needed.',
    explanation:
      'When a caller creates an emergency and hands you off to a second "official", end the call and verify from outside the call.',
  },
  {
    id: 'sim-job-offer',
    category: 'Job Offer Scam',
    title: 'Prepaid "Training Deposit" Remote Role',
    difficulty: 'Intermediate',
    channel: 'Messaging App',
    fictionalCaller: 'Fictional Recruiter: "K. Mehta, Global Media Talent"',
    setup:
      'You are actively job hunting and receive a message offering Rs. 2,500 per day for simple 20-minute product rating tasks from home.',
    messages: [
      {
        id: 'm1',
        speaker: 'Recruiter (Fictional)',
        text: 'Congratulations, your profile was shortlisted for our daily remote rating role. Earn Rs. 2,500–4,000 daily with zero interview.',
        isSuspicious: true,
        tactic: 'Too-Good-To-Be-True Lure',
        explanation:
          'High guaranteed daily pay for simple clicks with no real interview targets people seeking income.',
      },
      {
        id: 'm2',
        speaker: 'Recruiter (Fictional)',
        text: 'To unlock Tier-2 high-paying tasks and withdraw your Rs. 3,200 bonus, deposit Rs. 5,000 into the merchant wallet within 15 minutes.',
        isSuspicious: true,
        tactic: 'Sunk-Cost & Financial Pressure',
        explanation:
          'Real employers pay employees; they never require you to deposit money to unlock your salary.',
      },
    ],
    question: 'What reveals this "remote job" as a task-fraud trap?',
    options: [
      {
        id: 'a',
        label: 'They require you to deposit your own money to unlock tasks or withdraw earnings.',
        isCorrect: true,
      },
      {
        id: 'b',
        label: 'Remote jobs are always fake.',
        isCorrect: false,
      },
      {
        id: 'c',
        label: 'They send messages during weekday mornings.',
        isCorrect: false,
      },
    ],
    correctInterpretation:
      'Task scams often pay a tiny initial amount to build trust, then trap victims into depositing larger sums to "unlock" stuck withdrawals.',
    psychologicalTactic: 'Financial Lure + Sunk-Cost Urgency',
    redFlags: [
      'No real interview for unusually high daily pay',
      'Asking you to send money to "unlock" your earned payout',
      '15-minute countdown timers on deposits',
    ],
    safeResponse:
      'Legitimate employers do not require upfront deposits to receive wages. I am stopping here and will not send any funds.',
    explanation:
      'Never send money to receive a salary, bonus, or job offer. Walk away immediately even if you already received a small initial payout.',
  },
  {
    id: 'sim-investment',
    category: 'Investment Scam',
    title: 'VIP "Guaranteed Return" Trading Group',
    difficulty: 'Intermediate',
    channel: 'Group Chat & Private DM',
    fictionalCaller: 'Fictional Advisor: "WealthBridge VIP Mentor"',
    setup:
      'You are added to a busy chat group where dozens of members post screenshots of 40% weekly profits following an advisor’s stock and crypto picks.',
    messages: [
      {
        id: 'm1',
        speaker: 'Mentor (Fictional)',
        text: 'Our institutional algorithm guarantees 25% return in 7 days with zero risk. Only 4 VIP seats remain before tonight’s block trade.',
        isSuspicious: true,
        tactic: 'False Scarcity & Guaranteed Return Claim',
        explanation:
          'No regulated financial advisor can guarantee high short-term returns with zero risk.',
      },
      {
        id: 'm2',
        speaker: 'Mentor (Fictional)',
        text: 'Do not use your regular brokerage app. Download our private APK link and transfer funds directly to our agent’s personal UPI.',
        isSuspicious: true,
        tactic: 'Unregulated Channel & Payment Diversion',
        explanation:
          'Directing you away from regulated exchanges to personal accounts or unverified apps removes all investor protection.',
      },
    ],
    question: 'Which combination of signals exposes this investment group?',
    options: [
      {
        id: 'a',
        label: 'Other group members posted happy screenshots, so it must be safe.',
        isCorrect: false,
      },
      {
        id: 'b',
        label: '"Guaranteed 25% weekly return" plus transferring money via an unverified app to a personal account.',
        isCorrect: true,
      },
      {
        id: 'c',
        label: 'Group chats are regulated by SEBI automatically.',
        isCorrect: false,
      },
    ],
    correctInterpretation:
      'Scam investment groups use fake cheerleader accounts and fabricated profit dashboards. Guaranteed risk-free returns and personal payment accounts are major red flags.',
    psychologicalTactic: 'Social Proof Illusion + Scarcity + Greed/Urgency',
    redFlags: [
      'Guaranteed high returns with "zero risk"',
      'Sideloaded private apps instead of verified stores/brokers',
      'Transfers to personal or unrelated third-party accounts',
    ],
    safeResponse:
      'I only invest through SEBI-registered institutions and official brokerage platforms. I am leaving this group.',
    explanation:
      'Screenshots inside messaging groups are trivially fabricated. Always verify registration on official regulator websites.',
  },
  {
    id: 'sim-family-emergency',
    category: 'Family Emergency Impersonation',
    title: 'Late-Night "New Number" Relative Crisis',
    difficulty: 'Advanced',
    channel: 'Unknown Phone / Voice Note',
    fictionalCaller: 'Fictional Sender: "Claiming to be Nephew Aarav"',
    setup:
      'Late at night, you get a frantic message and a brief muffled voice note from an unknown number claiming to be your nephew.',
    messages: [
      {
        id: 'm1',
        speaker: 'Unknown Number (Fictional)',
        text: 'Uncle please, my phone fell in water and I am borrowing someone’s phone. I crashed near the highway and need Rs. 35,000 immediately for hospital admission.',
        isSuspicious: true,
        tactic: 'Emotional Coercion & Identity Excuse',
        explanation:
          'Explains away the unknown number and poor audio while triggering protective panic for a loved one.',
      },
      {
        id: 'm2',
        speaker: 'Unknown Number (Fictional)',
        text: 'Please send it to the ambulance driver’s account right now. Don’t call my parents yet, Mom has high blood pressure and will panic!',
        isSuspicious: true,
        tactic: 'Guilt-Based Isolation',
        explanation:
          'Uses care for your sister/brother as an emotional reason not to double-check with family.',
      },
    ],
    question: 'What is the safest immediate action when a relative contacts you from an unknown number asking for urgent money?',
    options: [
      {
        id: 'a',
        label: 'Send half the money right away just in case it is true.',
        isCorrect: false,
      },
      {
        id: 'b',
        label: 'Pause, call your nephew’s regular saved number AND call another family member, or ask for your family safe-word.',
        isCorrect: true,
      },
      {
        id: 'c',
        label: 'Trust the short voice note because it sounded emotional.',
        isCorrect: false,
      },
    ],
    correctInterpretation:
      'Urgency, an unknown number, a payment to a third party, and a request NOT to call parents are textbook family-impersonation signals. Always verify on the previously saved number.',
    psychologicalTactic: 'Emotional Panic + Guilt + Secrecy',
    redFlags: [
      'Excuses for using an unfamiliar number or muffled voice',
      'Money requested to a stranger’s UPI or account',
      'Discouraging you from checking with close family',
    ],
    safeResponse:
      'I care about your safety, so I am calling your regular number and your parents right now to confirm before sending any money.',
    explanation:
      'A real relative in trouble wants family verified and coordinated—only an impersonator tries to stop you from calling your relative’s real number.',
  },
];
