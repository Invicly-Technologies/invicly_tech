import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "voice-agent-foundations/voice-agent-architecture-choice": {
    summary:
      "A voice agent can be built as a chain of three steps: speech-to-text, a language model, then text-to-speech. Or it can use a realtime speech-to-speech model that takes audio in and gives audio out directly. The choice changes latency, how much control you have, what you can log and where tool calls run.",
    analogy: "A chained pipeline is a relay team passing a baton. A realtime model is one runner who hears and speaks in the same breath.",
    visuals: [
      {
        type: "flow",
        title: "Chained pipeline",
        steps: [
          { label: "Caller audio", detail: "Microphone or phone line." },
          { label: "Speech-to-text", detail: "Produces a transcript." },
          { label: "Language model", detail: "Reads text, decides, calls tools." },
          { label: "Text-to-speech", detail: "Turns the reply into audio." },
          { label: "Caller hears it" },
        ],
      },
      {
        type: "compare",
        title: "Pipeline versus realtime",
        columns: [
          {
            title: "Chained pipeline",
            points: ["Text between every step, easy to inspect", "You can swap each part on its own", "Adds delay at each hop", "Strong control over wording"],
          },
          {
            title: "Realtime speech-to-speech",
            points: ["Audio in, audio out in one session", "Usually lower delay and natural turn-taking", "Less visibility unless you save transcripts", "Tools are called by the model mid-conversation"],
          },
        ],
      },
    ],
    keyPoints: [
      "Chained pipelines give you text at every step, which is easy to log, test and filter.",
      "Realtime models cut delay and handle interruptions more naturally.",
      "Audio, transcript and call state are three different things. Decide where each one lives.",
      "Tool calls should run on your server, not in the browser or the model, so you can check identity and arguments.",
    ],
    terms: [
      { term: "Speech-to-text (STT)", meaning: "Turns spoken audio into a written transcript." },
      { term: "Text-to-speech (TTS)", meaning: "Turns text into spoken audio." },
      { term: "Realtime speech-to-speech", meaning: "One model session that listens and speaks directly." },
      { term: "Call state", meaning: "Facts about this call, such as caller, slots collected and consent." },
      { term: "Tool call", meaning: "The model asking your code to do something, like check availability." },
    ],
    pitfalls: [
      "Choosing realtime only because it sounds modern, without checking cost and logging needs.",
      "Letting the browser call business tools directly, which skips server-side checks.",
      "Keeping call state only inside the model conversation, so a dropped link loses it.",
    ],
    check: [
      { q: "Name one advantage of a chained pipeline.", a: "Text sits between each step, so you can inspect, log and test each part and swap components." },
      { q: "Where should a booking tool run?", a: "On your own server, where it can check the caller and validate arguments." },
    ],
  },

  "voice-agent-foundations/voice-conversation-design": {
    summary:
      "People cannot scroll back through a phone call, so a voice conversation needs short turns and clear questions. A good appointment script tells the caller they are speaking with an assistant, asks one thing at a time, reads the booking back and always offers a person.",
    analogy: "Think of a good receptionist: brief, one question at a time, and happy to repeat the details before saying goodbye.",
    visuals: [
      {
        type: "sequence",
        title: "An inbound appointment call",
        actors: ["Caller", "Assistant"],
        messages: [
          { from: 1, to: 0, label: "Hello, I am an automated assistant for Fabrikam Dental. How can I help?" },
          { from: 0, to: 1, label: "I need an appointment next week." },
          { from: 1, to: 0, label: "Which day, and which time zone are you in?" },
          { from: 0, to: 1, label: "Tuesday afternoon, London time." },
          { from: 1, to: 0, label: "I have 3 pm on Tuesday 14 April, London time. Shall I request it?" },
          { from: 0, to: 1, label: "Yes." },
          { from: 1, to: 0, label: "Requested. You will get a confirmation by text. Say person at any time for a human." },
        ],
      },
    ],
    keyPoints: [
      "Say at the start that the caller is talking to an assistant.",
      "Keep each turn to one or two short sentences and one question.",
      "Ask for the time zone out loud when it could be unclear, and repeat it back.",
      "Read back the date, time and zone before you confirm anything.",
      "Let the caller reach a person at any point, and say how.",
    ],
    terms: [
      { term: "Disclosure", meaning: "Telling the caller they are speaking with an automated assistant." },
      { term: "Read-back", meaning: "Repeating the captured details so the caller can correct them." },
      { term: "Turn", meaning: "One stretch of speech by one side before the other replies." },
      { term: "Handoff", meaning: "Passing the call to a human with useful context." },
    ],
    example: {
      lang: "text",
      code: "Assistant: Hi, this is an automated assistant for Fabrikam Dental.\nAssistant: I can book, move or cancel a visit. What would you like?\nCaller: Book me in Friday morning.\nAssistant: Friday 17 April. Which time zone are you in?\nCaller: Eastern.\nAssistant: Eastern time, America/New_York. I have 9:30 am. Should I request that?",
      caption: "Short turns, one question each, time zone confirmed aloud.",
    },
    pitfalls: [
      "Long menus read aloud. Callers forget the first option by the third.",
      "Saying confirmed when the booking is only a request waiting for review.",
      "Hiding the way to reach a person.",
    ],
    check: [
      { q: "Why read the booking back?", a: "Speech is easily misheard, so the caller gets a chance to fix errors before anything is saved." },
      { q: "When should the assistant offer a person?", a: "At any point, and clearly at the start or after repeated misunderstandings." },
    ],
  },

  "voice-agent-foundations/voice-speech-and-turn-taking": {
    summary:
      "Transcription turns audio into text, and synthesis turns text into audio. Both work best when streamed in small chunks so the caller does not wait for a full sentence. Turn detection decides when the caller has finished, and it must cope with silence and interruptions.",
    analogy: "Turn detection is like knowing when a friend has finished a sentence, without cutting in too early or leaving an awkward gap.",
    visuals: [
      {
        type: "cycle",
        title: "One turn of a conversation",
        steps: [
          { label: "Listen", detail: "Audio streams in while the caller speaks." },
          { label: "Detect end of turn", detail: "Pause or meaning signals they are done." },
          { label: "Think", detail: "Transcript goes to the model and tools." },
          { label: "Speak", detail: "Reply audio streams out in chunks." },
          { label: "Watch for barge-in", detail: "If the caller talks, stop speaking." },
        ],
      },
    ],
    keyPoints: [
      "Stream audio in both directions so speech starts before the whole reply is ready.",
      "Voice activity detection (VAD) finds speech and silence. Some systems also use meaning to judge the end of a turn.",
      "A barge-in is the caller interrupting. Stop playback and listen.",
      "Handle long silence with a gentle prompt, then a polite exit.",
      "Practise with push-to-talk or a transcript-first test before using live audio.",
    ],
    terms: [
      { term: "Streaming", meaning: "Sending data in small pieces as it is produced." },
      { term: "VAD", meaning: "Voice activity detection: finding when someone is speaking." },
      { term: "Barge-in", meaning: "The caller speaking over the assistant." },
      { term: "Endpointing", meaning: "Deciding that the caller has finished their turn." },
      { term: "Push-to-talk", meaning: "The speaker holds a key to mark the turn themselves." },
    ],
    pitfalls: [
      "Setting the silence threshold so short that the assistant cuts callers off mid-thought.",
      "Not clearing queued audio on barge-in, so the assistant keeps talking over the caller.",
      "Testing only with clean, quiet recordings.",
    ],
    check: [
      { q: "What is a barge-in?", a: "The caller speaking while the assistant is still talking." },
      { q: "Why try push-to-talk first?", a: "The human marks the turn, so you can test everything else without turn-detection noise." },
      { q: "Why stream audio?", a: "The caller hears the start of the reply sooner, which lowers perceived delay." },
    ],
  },

  "voice-agent-foundations/voice-slot-confirmation": {
    summary:
      "A slot is one piece of information the agent needs, such as a name, a date, a duration or a time zone. Speech is ambiguous, so convert what was heard into a typed value, validate it, and confirm anything unclear. Dates go in RFC 3339 form and time zones use IANA names.",
    visuals: [
      {
        type: "flow",
        title: "From speech to a typed slot",
        steps: [
          { label: "Heard", detail: "Next Tuesday at three, London." },
          { label: "Parse", detail: "Candidate date, time and zone." },
          { label: "Normalise", detail: "2026-12-08T15:00:00Z style, with offset." },
          { label: "Validate", detail: "In the future, inside opening hours." },
          { label: "Confirm", detail: "Read it back if anything is ambiguous." },
        ],
      },
    ],
    keyPoints: [
      "Define each slot with a type: string, date-time, duration in minutes, IANA time zone name.",
      "Store date-times in RFC 3339, for example 2026-12-08T15:00:00+00:00, never as free text.",
      "Resolve the time zone explicitly. An offset like +01:00 is not a zone, because daylight saving changes it.",
      "Confirm when the value is ambiguous, such as two plausible spellings or two possible dates.",
      "Offer a text fallback, for example a link or SMS, for names and emails.",
    ],
    terms: [
      { term: "Slot", meaning: "A named value the agent must collect." },
      { term: "RFC 3339", meaning: "A strict date and time format, like 2026-12-08T15:00:00Z." },
      { term: "IANA time zone", meaning: "A named zone such as Europe/London or America/New_York." },
      { term: "Normalisation", meaning: "Converting varied speech into one standard form." },
      { term: "Fallback", meaning: "Another channel, like text, when voice is not reliable." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"caller_name\": \"Priya Raman\",\n  \"name_confirmed\": true,\n  \"start\": \"2026-12-08T15:00:00+00:00\",\n  \"time_zone\": \"Europe/London\",\n  \"duration_minutes\": 30\n}",
      caption: "A typed slot set, ready to validate.",
    },
    pitfalls: [
      "Guessing the zone from the phone number and never asking.",
      "Treating next Friday as one fixed date without a read-back.",
      "Spelling unusual names from sound alone with no way to correct them.",
    ],
    check: [
      { q: "Why use an IANA zone name instead of an offset?", a: "The name carries daylight-saving rules, while a fixed offset does not." },
      { q: "When must you confirm a slot?", a: "When the heard value is ambiguous or costly if wrong, such as a date or a name." },
    ],
  },
};

export default explainers;
