import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "voice-agent-foundations/voice-agent-architecture-choice": {
    plain: [
      "A voice agent is a program that talks with people. There are two common ways to build one. The first is a chain: one tool turns speech into text, a language model reads the text and writes a reply, and a third tool turns that reply back into speech.",
      "The second way is called realtime speech-to-speech. You open one session with a model that hears audio and speaks audio. There is no visible text step in the middle, although most providers can also give you a transcript.",
      "Neither is always better. The chain is easy to inspect because you can read the text at every step. The realtime model usually feels faster and handles interruptions more smoothly, but you have less to look at when something goes wrong.",
      "Whichever you pick, think about three things separately: the audio, the transcript and the call state. Call state means facts about this call, like who is calling and what has been agreed. Keep that state on your server, not only inside the model.",
    ],
    deepDive: [
      {
        heading: "Where the delay comes from",
        body: "In a chained pipeline the caller waits for each step in turn: the speech-to-text step must finish a turn, the model must produce text, and the text-to-speech step must make audio. Streaming each step shortens the wait but does not remove it. A realtime model skips the hand-offs, so time to first audio is often lower. The cost is that you give up some control: you cannot easily edit the text between listening and speaking.",
        bullets: ["Chained: delay is added at each hop", "Realtime: fewer hops, less to inspect", "Tool calls add their own delay in both designs", "Measure time to first audio, not only total time"],
      },
      {
        heading: "Who owns what",
        body: "Treat the architecture as three stores. Audio is large and sensitive, so decide if you keep it at all. The transcript is text you can search and redact. Call state is a small record: session ID, verified caller, collected slots and consent. Put call state in your own service so a dropped connection or a model restart does not lose it.",
        visual: {
          type: "layers",
          title: "Three stores in a voice call",
          layers: [
            { label: "Call state", detail: "Small record on your server: session, caller, slots, consent." },
            { label: "Transcript", detail: "Searchable text, redacted before storage." },
            { label: "Audio", detail: "Largest and most sensitive; often not kept." },
          ],
        },
      },
      {
        heading: "Where tool calls run",
        body: "The model decides when it needs a tool, such as checking availability. The tool itself should run on your server. That lets you check who the caller is, validate every argument and apply a short timeout. If the browser or the model ran business logic directly, anyone able to change the session could ask for anything. In both architectures the shape is the same: model asks, server checks, server answers.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A tool call during a realtime session",
        actors: ["Caller", "Voice model", "Your server"],
        messages: [
          { from: 0, to: 1, label: "Do you have a slot on Tuesday?" },
          { from: 1, to: 2, label: "Call check_availability with a date" },
          { from: 2, to: 2, label: "Check caller, validate, query calendar" },
          { from: 2, to: 1, label: "Return two free times" },
          { from: 1, to: 0, label: "Speak the options aloud" },
        ],
      },
    ],
    examples: [
      {
        title: "Pick an architecture for a small clinic",
        explanation: "Fabrikam Dental wants an inbound booking assistant. They must keep a text record of each call for staff review and want to filter wording. They choose a chained pipeline first. Because the transcript sits between each step, staff can read it, and the team can swap the speech-to-text part later. They plan to compare it with a realtime session once the script is stable.",
      },
      {
        title: "Record the decision",
        explanation: "Write the choice down so the team can revisit it. Include what is stored and where tools run.",
        code: {
          lang: "yaml",
          code: "architecture: chained\nstt: provider-a\nllm: provider-b\ntts: provider-c\nstored:\n  audio: no\n  transcript: yes, redacted, 30 days\n  call_state: yes, our database\ntools_run_on: our server\nrevisit: after pilot",
        },
      },
    ],
    cheatSheet: [
      "Chained: speech-to-text, then model, then text-to-speech.",
      "Realtime: one session, audio in, audio out.",
      "Chained is easier to inspect and filter.",
      "Realtime usually has lower delay and smoother interruptions.",
      "Keep call state on your server, not only in the model.",
      "Run tools on your server so you can check identity and arguments.",
    ],
    quiz: [
      {
        q: "Which design gives you plain text between every step?",
        options: ["A chained pipeline", "A realtime model with no transcript", "A phone line", "A text-to-speech engine alone"],
        answer: 0,
        why: "A chained pipeline passes text from speech-to-text to the model to text-to-speech, so every step is inspectable.",
      },
      {
        q: "Why keep call state on your own server?",
        options: ["The model cannot store anything", "A dropped connection must not lose the booking details", "Audio files require it", "Servers make voices sound better"],
        answer: 1,
        why: "If the session drops or restarts, your server still holds the caller, slots and consent.",
      },
      {
        q: "Where should a booking tool run?",
        options: ["In the caller's browser", "Inside the model", "On your server", "In the text-to-speech engine"],
        answer: 2,
        why: "On your server you can check identity, validate arguments and apply timeouts.",
      },
      {
        q: "What is the main reason realtime speech-to-speech often feels faster?",
        options: ["It uses less electricity", "It never calls tools", "It always uses shorter replies", "It removes the hand-offs between separate steps"],
        answer: 3,
        why: "Fewer hops means less waiting between the caller finishing and the first audio.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the three stores in a voice call and say how sensitive each one is.",
        hint: "One is large audio, one is text, one is a small record.",
        solution: "Audio: largest, most sensitive, often not kept.\nTranscript: text, medium sensitivity, redact before storing.\nCall state: small record, holds session, caller, slots, consent; keep on your server.",
      },
      {
        level: "medium",
        task: "Draw a chained pipeline for a booking call and mark where delay can be added.",
        hint: "Each arrow is a hand-off.",
        solution: "Caller audio -> STT (delay: waits for end of turn)\nSTT -> model (delay: generation)\nModel -> tool (delay: calendar lookup)\nModel -> TTS (delay: first audio chunk)\nTTS -> caller\nMeasure time from end of caller speech to first audio.",
      },
      {
        level: "hard",
        task: "Write a one-page decision for chained versus realtime for your own use case, including what you store and where tools run.",
        hint: "Use the YAML decision record as a template and add two risks.",
        solution: "Choice: chained (first pilot).\nWhy: need readable transcript, want to filter replies.\nStore: transcript only, redacted, 30 days.\nTools: on our server, short timeout.\nRisks: higher delay; mitigate with streaming.\nRisk: STT errors on names; mitigate with read-back.\nRevisit: compare with realtime after pilot.",
      },
    ],
    faq: [
      { q: "Is realtime speech-to-speech always better?", a: "No. It is often faster and smoother, but a chained pipeline gives more control and is easier to inspect. Choose by your needs." },
      { q: "Can a realtime model still give me a transcript?", a: "Usually yes. Providers can send transcripts alongside audio. Check the provider documentation for the exact options." },
      { q: "Do I need to keep the audio?", a: "Often no. A redacted transcript and a call state record are enough, and storing less audio reduces privacy risk." },
    ],
  },

  "voice-agent-foundations/voice-conversation-design": {
    plain: [
      "Voice is different from text. A caller cannot scroll up, skim or copy a link. They hear a sentence once and then it is gone. So a voice script needs short turns, one question at a time and simple words.",
      "Start by saying who is speaking. Tell the caller they are talking to an automated assistant. This is honest and also sets expectations about what it can do.",
      "Dates and time zones cause the most errors. Ask for the time zone out loud if it is not certain, and read the whole booking back: day, date, time and zone. Only then ask if it is right.",
      "Always give the caller a way out. At any time, they should be able to say person and reach a human. A good fallback beats a clever answer that is wrong.",
    ],
    deepDive: [
      {
        heading: "Short turns",
        body: "Spoken replies work best at one or two sentences. Long answers are hard to remember and make interruptions more likely. Put the most important word last in the sentence, because that is what people remember. Ask one question per turn. If you must offer options, give at most three and name them clearly. For anything longer, such as an address, offer to send a text.",
        bullets: ["One question per turn", "At most three options", "Important word at the end", "Offer text for long details"],
      },
      {
        heading: "Time zones and dates",
        body: "Say the date in full: Tuesday 14 April, not 14/4. Include the zone: London time. If the caller and the clinic may be in different zones, ask which one they mean and read it back with both if needed. Store the result with an IANA zone name so daylight saving is handled by software, not by guesswork.",
      },
      {
        heading: "Confirm, then act",
        body: "A read-back has three parts: say the details, ask a yes or no question and wait. Treat only a clear yes as confirmation. If the caller corrects you, repeat the whole read-back again. When your system only requests the booking and a human or workflow approves it later, say requested, not confirmed.",
        visual: {
          type: "flow",
          title: "Read-back loop",
          steps: [
            { label: "Say details", detail: "Day, date, time, zone." },
            { label: "Ask yes or no" },
            { label: "Clear yes", detail: "Submit the request." },
            { label: "Correction", detail: "Update the slot and read back again." },
          ],
        },
      },
      {
        heading: "Handoff",
        body: "Offer a person early and repeat the offer after two failed turns. Say what will happen: Connecting you now, or Someone will call you back. Pass an approved short summary to the person so the caller does not repeat everything. Never pass raw private details that the summary was not approved to include.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Weak versus strong turns",
        columns: [
          { title: "Weak", points: ["Long paragraph of options", "Date as 14/4", "Says confirmed too soon", "No way to reach a person"] },
          { title: "Strong", points: ["One short question", "Tuesday 14 April, London time", "Says requested until approved", "Say person at any time"] },
        ],
      },
    ],
    examples: [
      {
        title: "Opening lines",
        explanation: "A short opening that discloses the assistant, states what it can do and offers a person. It takes about ten seconds to say.",
        code: {
          lang: "text",
          code: "Hello, this is an automated assistant for Fabrikam Dental.\nI can book, move or cancel an appointment.\nYou can say person at any time to speak to someone.\nWhat would you like to do?",
        },
      },
      {
        title: "Fixing a misheard time",
        explanation: "The caller wanted a 3 pm slot but the assistant heard 5 pm. The read-back catches it before anything is saved. The assistant repeats the corrected details and asks again.",
        code: {
          lang: "text",
          code: "Assistant: I have Tuesday 14 April at 5 pm London time. Is that right?\nCaller: No, three.\nAssistant: Sorry. Tuesday 14 April at 3 pm London time. Is that right?\nCaller: Yes.",
        },
      },
    ],
    cheatSheet: [
      "Disclose the assistant in the first sentence.",
      "One question per turn; one or two short sentences.",
      "Say dates in full and always add the time zone.",
      "Read back day, date, time and zone before submitting.",
      "Say requested when approval is still pending.",
      "Offer a person at the start and after repeated failures.",
    ],
    quiz: [
      {
        q: "What should the assistant say first?",
        options: ["The caller's account details", "A long list of services", "A joke", "That it is an automated assistant"],
        answer: 3,
        why: "Disclosure is honest and sets expectations.",
      },
      {
        q: "Why avoid saying 14/4 aloud?",
        options: ["It is too long", "It can be misheard or read as a different format", "It is impolite", "Speech engines cannot say numbers"],
        answer: 1,
        why: "Day and month order differ between places, and numbers are easily misheard. Say the weekday, day and month name.",
      },
      {
        q: "When should the assistant say confirmed?",
        options: ["After the caller says yes", "As soon as it hears a time", "Only when the booking is truly final", "When the caller hangs up"],
        answer: 2,
        why: "If a workflow still has to approve it, the honest word is requested.",
      },
      {
        q: "How many options should you read aloud at once?",
        options: ["As many as are available", "Ten", "Five", "About three at most"],
        answer: 3,
        why: "Callers cannot hold long lists in memory.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Rewrite a 40-word reply into two short sentences with one question.",
        hint: "Keep only what the caller needs next.",
        solution: "Before: We have many openings next week on several days at different times, and also some on the weekend if that suits you better.\nAfter: I have openings on Tuesday and Thursday. Which day suits you?",
      },
      {
        level: "medium",
        task: "Write the read-back sentence for a booking on Friday 17 April at 9:30 am in New York.",
        hint: "Day, date, time, zone, then a yes or no question.",
        solution: "I have Friday 17 April at 9:30 am, New York time. Is that right?",
      },
      {
        level: "hard",
        task: "Write a short appointment script with disclosure, time-zone question, read-back and a handoff rule after two failed turns.",
        hint: "Label each part and write what the assistant says.",
        solution: "Open: This is an automated assistant. Say person any time.\nAsk: What day would you like?\nZone: Which time zone are you in?\nRead-back: I have <day> <date> at <time>, <zone> time. Is that right?\nSubmit: I have requested it. You will get a text.\nHandoff: after two misunderstandings say: Let me connect you to a person.",
      },
    ],
    faq: [
      { q: "Do I have to say it is an assistant?", a: "It is good practice and in many places a legal or policy expectation. Say it early and plainly, and check the rules that apply to you." },
      { q: "How long should a reply be?", a: "One or two short sentences. If you need more, split it across turns or offer to send a text." },
      { q: "What if the caller keeps correcting me?", a: "After two failed attempts, stop guessing and offer a person or a text link." },
    ],
  },

  "voice-agent-foundations/voice-speech-and-turn-taking": {
    plain: [
      "Transcription means turning speech into text. Synthesis means turning text into speech. A voice agent uses one or both, depending on how it is built.",
      "Streaming means sending small pieces as soon as they exist. If the agent waited to finish a whole sentence before speaking, the caller would sit in silence. By streaming audio out in chunks, the first words come quickly.",
      "The hard part is knowing when someone has finished talking. Software looks for a pause, and some systems also look at meaning. Too eager, and it cuts people off. Too slow, and there is an awkward gap.",
      "Callers also interrupt. When they do, the agent should stop talking and listen. And when the line goes quiet, the agent should check in once, gently, rather than talk forever.",
    ],
    deepDive: [
      {
        heading: "Streaming in both directions",
        body: "Audio flows in as the caller speaks, so the transcript can start forming before the turn ends. Audio also flows out as the reply is made, so playback can begin early. The important idea is that nothing waits for the whole message. The cost is more moving parts: chunks arrive out of step, and a late chunk can be useless if the caller already interrupted.",
        bullets: ["Inbound audio chunks feed transcription", "Outbound audio chunks feed playback", "Late chunks after an interruption should be dropped"],
      },
      {
        heading: "Detecting the end of a turn",
        body: "Voice activity detection checks whether sound is speech. A simple rule says the turn ended after a set number of milliseconds of silence. Better systems also judge whether the sentence sounds complete, so a pause in the middle of an address does not end the turn. You normally tune a threshold: shorter feels quick but risks cutting in, longer feels polite but slow. Test with real pauses, such as reading out a phone number.",
        visual: {
          type: "compare",
          title: "Turn detection tuning",
          columns: [
            { title: "Short silence threshold", points: ["Fast replies", "Cuts off slow speakers", "More false turn ends"] },
            { title: "Long silence threshold", points: ["Patient with pauses", "Feels slow", "Callers may repeat themselves"] },
          ],
        },
      },
      {
        heading: "Silence and interruptions",
        body: "For silence, set a first prompt after a few seconds, a second shorter prompt, then end politely or offer a person. For interruptions, stop playback at once, discard queued audio and treat the new speech as the next turn. Also remember what was already said, because the caller only heard part of the reply. If your system tracks that, it can avoid repeating or skipping facts.",
      },
      {
        heading: "Practising without live audio",
        body: "You can test the logic without a microphone. In a transcript-first exercise you feed typed turns, including empty ones for silence and overlapping ones for interruptions, and check the agent's replies. In a push-to-talk exercise, a person holds a key while speaking, which removes turn detection as a variable.",
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Handling an interruption",
        actors: ["Caller", "Voice gateway", "Agent"],
        messages: [
          { from: 2, to: 1, label: "Start streaming reply audio" },
          { from: 1, to: 0, label: "Play first words" },
          { from: 0, to: 1, label: "Caller starts speaking" },
          { from: 1, to: 2, label: "Barge-in: cancel reply" },
          { from: 1, to: 1, label: "Clear queued audio" },
          { from: 0, to: 2, label: "New caller turn arrives" },
        ],
      },
    ],
    examples: [
      {
        title: "A push-to-talk exercise",
        explanation: "Prerequisites: a laptop, a microphone and a speech-to-text provider or a free local tool. Steps: hold a key, speak a booking request, release, and print the transcript. Evidence: the transcript matches what you said. Cleanup: delete any recorded audio files from the test folder.",
      },
      {
        title: "A transcript-first silence test",
        explanation: "Feed the agent typed turns where one is empty. The agent should prompt once, then offer a person on the second empty turn.",
        code: {
          lang: "python",
          code: "turns = [\"I need an appointment\", \"\", \"\"]\nfor i, t in enumerate(turns):\n    if t.strip():\n        reply = agent(t)\n    elif i == 1:\n        reply = \"Are you still there?\"\n    else:\n        reply = \"I will connect you to a person.\"\n    print(reply)",
        },
      },
    ],
    cheatSheet: [
      "Transcription: speech to text. Synthesis: text to speech.",
      "Stream audio in chunks so replies start early.",
      "VAD detects speech versus silence.",
      "Shorter silence threshold is quicker but cuts people off.",
      "On barge-in, stop playback and clear queued audio.",
      "Prompt once on silence, then offer a person.",
    ],
    quiz: [
      {
        q: "Why stream outbound audio?",
        options: ["To make the voice louder", "To save disk space", "So the caller hears the first words sooner", "To avoid using a model"],
        answer: 2,
        why: "Playback can begin before the full reply is produced.",
      },
      {
        q: "What does VAD do?",
        options: ["Detects when speech starts and stops", "Chooses the voice accent", "Encrypts audio", "Books the appointment"],
        answer: 0,
        why: "Voice activity detection separates speech from silence.",
      },
      {
        q: "What happens if the silence threshold is too short?",
        options: ["Nothing", "The agent never speaks", "The call drops", "The agent cuts callers off mid-thought"],
        answer: 3,
        why: "A short threshold ends the turn at normal pauses.",
      },
      {
        q: "What should you do with queued reply audio on a barge-in?",
        options: ["Play it faster", "Clear it", "Save it for later", "Send it to the caller as text"],
        answer: 1,
        why: "Leftover audio would talk over the caller.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write down the five steps of one conversation turn.",
        hint: "Listen first.",
        solution: "1 Listen\n2 Detect end of turn\n3 Think (model and tools)\n4 Speak (streamed)\n5 Watch for barge-in",
      },
      {
        level: "medium",
        task: "Write transcript-first test cases for silence and interruption.",
        hint: "Use a list of typed turns, with an empty string for silence.",
        solution: "case silence_once: [\"book me in\", \"\"] expect: prompt\ncase silence_twice: [\"book me in\", \"\", \"\"] expect: offer person\ncase interrupt: reply playing, new turn arrives expect: reply cancelled",
      },
      {
        level: "hard",
        task: "Design a policy table for end-of-turn thresholds for names, dates and phone numbers.",
        hint: "Digits are read slowly with pauses.",
        solution: "Name: 700 ms silence.\nDate: 600 ms.\nPhone number: 1500 ms and wait for ten digits.\nFree question: 500 ms.\nTune with recorded pauses from test callers and compare cut-off rate.",
      },
    ],
    faq: [
      { q: "What is barge-in?", a: "It is when the caller speaks over the assistant. The assistant should stop and listen." },
      { q: "Is a longer silence threshold always safer?", a: "No. It avoids cutting people off but makes the agent feel slow. Tune it with real calls." },
      { q: "Can I test without a microphone?", a: "Yes. Use typed turns, including empty ones for silence, then try push-to-talk before live audio." },
    ],
  },

  "voice-agent-foundations/voice-slot-confirmation": {
    plain: [
      "A slot is one thing the agent needs to know, like a name, a date or a time zone. A slot has a type. A date is a date, not a sentence.",
      "People say dates in many ways: next Tuesday, the fourteenth, tomorrow afternoon. The agent should turn what it heard into one standard form. For date and time, the standard is RFC 3339, which looks like 2026-12-08T15:00:00+00:00.",
      "Time zones need care. A zone like Europe/London changes its offset with daylight saving. A plain offset like +01:00 does not. Always ask, then store the named zone.",
      "Speech is ambiguous, so confirm anything doubtful. If the value cannot be settled by voice, such as a spelled email, offer a text fallback.",
    ],
    deepDive: [
      {
        heading: "Typed slots",
        body: "Decide the type of each slot before you write any dialogue. A name is a string you confirm. A start is an RFC 3339 date-time. A duration is a whole number of minutes. A time zone is an IANA name from a known list. A typed slot can be validated: reject a date in the past or a duration of zero. Anything failing validation turns into a short clarifying question.",
        bullets: ["name: string, confirmed", "start: RFC 3339 date-time", "duration_minutes: integer", "time_zone: IANA name"],
      },
      {
        heading: "Dates and zones",
        body: "Resolve relative phrases such as next Tuesday against the current date in the caller's zone, not the server zone. Then write the result in RFC 3339 with an offset. The offset is correct for that date, but you should keep the IANA name too, because rules can change. When the caller says Eastern, map it to America/New_York and read it back as Eastern time.",
        visual: {
          type: "tree",
          title: "A normalised start time",
          root: "Slot: start",
          children: [
            { label: "Raw speech", children: ["next Tuesday at three"] },
            { label: "Context", children: ["today: 2026-12-02", "zone: Europe/London"] },
            { label: "Typed value", children: ["2026-12-08T15:00:00+00:00"] },
          ],
        },
      },
      {
        heading: "When to confirm",
        body: "Confirm when the cost of an error is high or the heard value could have two meanings. Names, dates and times always qualify. For a name, ask the caller to spell it, then read the spelling back. For ambiguity, offer the two choices: Do you mean the fourteenth or the fourth? Do not confirm every low-risk slot, or the call becomes tiresome.",
      },
      {
        heading: "Text fallback",
        body: "Some values are hard by voice: long emails, unusual names, postcodes. Offer to send a text message or a link where the caller can type the value. Tell them what to expect. Treat the typed value as the source of truth, and keep the voice call's summary consistent with it.",
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Deciding whether to confirm",
        steps: [
          { label: "Value heard" },
          { label: "Valid type?", detail: "If not, ask again." },
          { label: "Ambiguous or costly?", detail: "Names, dates and times: yes." },
          { label: "Read back", detail: "Wait for a clear yes." },
          { label: "Store typed value" },
        ],
      },
    ],
    examples: [
      {
        title: "Slot schema in Python",
        explanation: "A small typed model that rejects bad values before they reach the calendar.",
        code: {
          lang: "python",
          code: "from datetime import datetime\nfrom zoneinfo import ZoneInfo\nfrom pydantic import BaseModel, field_validator\n\nclass Slots(BaseModel):\n    start: datetime\n    time_zone: str\n    duration_minutes: int\n\n    @field_validator(\"time_zone\")\n    @classmethod\n    def known_zone(cls, v):\n        ZoneInfo(v)  # raises if unknown\n        return v",
        },
      },
      {
        title: "Resolving next Tuesday",
        explanation: "Today is Wednesday 2 December 2026 in London. The caller says next Tuesday at three. The agent picks Tuesday 8 December, writes 2026-12-08T15:00:00+00:00 with zone Europe/London, and reads back: Tuesday 8 December at 3 pm, London time.",
      },
    ],
    cheatSheet: [
      "Every slot has a type, not free text.",
      "Date-times use RFC 3339, for example 2026-12-08T15:00:00+00:00.",
      "Time zones use IANA names such as Europe/London.",
      "An offset alone does not carry daylight saving rules.",
      "Confirm names, dates and times by reading them back.",
      "Offer a text fallback for emails and spelled values.",
    ],
    quiz: [
      {
        q: "Which is an IANA time zone name?",
        options: ["GMT plus one", "UK time", "+01:00", "Europe/London"],
        answer: 3,
        why: "IANA names such as Europe/London carry the zone's daylight-saving rules.",
      },
      {
        q: "Why store an RFC 3339 date-time instead of the heard words?",
        options: ["It is shorter", "It is one strict form software can validate", "It sounds better", "Calendars cannot read words"],
        answer: 1,
        why: "A strict format removes ambiguity and can be validated.",
      },
      {
        q: "What should you resolve next Tuesday against?",
        options: ["The server's date in UTC", "The date the app was built", "The caller's current date and zone", "A fixed holiday calendar"],
        answer: 2,
        why: "Relative phrases mean different days depending on the caller's date and zone.",
      },
      {
        q: "A caller says an unusual surname that is easily misspelled. What is the best step?",
        options: ["Ask them to spell it and read the spelling back", "Guess from the sound", "Skip the name", "Use a random name"],
        answer: 0,
        why: "Spelling plus read-back catches speech-to-text errors.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a typed slot list for an appointment: names and types.",
        hint: "Four slots are enough.",
        solution: "caller_name: string\nstart: RFC 3339 date-time\nduration_minutes: integer\ntime_zone: IANA name",
      },
      {
        level: "medium",
        task: "Convert: Friday at 9:30 in the morning, caller in New York, today is Thursday 16 April 2026. Give the RFC 3339 value.",
        hint: "New York is on daylight time in April, offset -04:00.",
        solution: "2026-04-17T09:30:00-04:00\ntime_zone: America/New_York",
      },
      {
        level: "hard",
        task: "Write validation rules for start and a clarifying question for each failure.",
        hint: "Think past dates, outside hours and unknown zones.",
        solution: "start in the past -> Which upcoming day did you mean?\nstart outside 09:00-17:00 local -> We are open nine to five. What time in that range?\ntime_zone not in IANA list -> Which city are you in?\nduration <= 0 -> How long should the visit be, in minutes?",
      },
    ],
    faq: [
      { q: "What is RFC 3339?", a: "It is a strict text format for dates and times, such as 2026-12-08T15:00:00Z. It is a profile of ISO 8601 meant for software." },
      { q: "Why not just store the offset?", a: "Offsets change when daylight saving starts or ends. A named zone like Europe/London keeps the rules." },
      { q: "Do I confirm every slot?", a: "No. Confirm the ones that are ambiguous or costly if wrong, such as names, dates and times." },
    ],
  },
};

export default extra;
